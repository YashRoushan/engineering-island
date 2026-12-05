import { createGame, type Game } from './game/Game';
import { initialTelemetry, type Telemetry } from './game/types';
import type { Action } from './game/Input';
import { lapTime } from './game/Race';
import { IslandAudio } from './audio/IslandAudio';
import { badges, islandStore, onBadge, setSetting } from './core/storage';
import { LOCATIONS, RACE_GATES, locationFor } from './data/world';
import { billboards, compassPoints, exitDirection, type Billboard } from './data/billboards';
import { projects } from './data/portfolio';
import { drawAtlas, type BillboardMarker } from './ui/atlas';
import { renderPortfolioPanel } from './ui/portfolioPanels';
import { renderExperimentPanel } from './ui/experimentPanel';
import { settingsPanel } from './ui/settings';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => {
  const node = document.createElement(tag);
  node.className = cls;
  node.textContent = text;
  return node;
};
function button(label: string, fn: () => void, cls = 'secondary') {
  const b = el('button', cls, label);
  b.type = 'button';
  b.addEventListener('click', fn);
  return b;
}
const node = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const names: Record<string, string> = {
  projects: 'Projects',
  experiments: 'Experiments',
  about: 'About Yash',
  map: 'Island map',
  menu: 'Field menu',
  controls: 'Driving controls',
  settings: 'Settings',
  awards: 'Field log',
  ...Object.fromEntries(LOCATIONS.map((d) => [d.id, d.name])),
  ...Object.fromEntries(projects.map((p) => [p.id, p.title])),
};
const experimentIds = ['experiments', 'ai', 'field-guide', 'network', 'tidepool', 'pathfinder'];
export async function start(audio: IslandAudio, loading: (n: number, s: string) => void) {
  const stage = node('game'),
    canvas = node<HTMLCanvasElement>('world'),
    dialog = node<HTMLDialogElement>('panel'),
    body = node('panel-body'),
    mini = node<HTMLCanvasElement>('minimap'),
    interact = node<HTMLButtonElement>('interact'),
    miniButton = mini.parentElement!,
    notice = node('notice');
  let tele: Telemetry = { ...initialTelemetry },
    active = '',
    disposePanel: (() => void) | undefined,
    noticeTimer = 0,
    zoom = 1;
  const keyboardHelp = node('drive-keys'),
    hudSpeed = node('speed'),
    hudUnits = node('units'),
    hudBoost = node<HTMLProgressElement>('boost'),
    hudPercent = node('boost-pct'),
    district = node('district'),
    raceLive = node('race-live');
  const diag = new URLSearchParams(location.search).has('diagnostics');
  const diagnostic = el('output', 'diagnostics');
  if (diag) stage.append(diagnostic);
  stage.classList.toggle(
    'touch-device',
    matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0,
  );
  function speak(message: string) {
    notice.textContent = message;
    notice.classList.add('visible');
    clearTimeout(noticeTimer);
    noticeTimer = window.setTimeout(() => notice.classList.remove('visible'), 3300);
  }
  onBadge((name) => {
    speak('Field log · ' + name);
    audio.cue('discover');
  });
  function update(s: Telemetry) {
    tele = s;
    const options = islandStore.getState().settings,
      record = islandStore.getState().progress;
    const soundButton = node<HTMLButtonElement>('hud-sound');
    const playing = options.sound && audio.ready;
    soundButton.setAttribute('aria-pressed', String(playing));
    soundButton.setAttribute('aria-label', playing ? 'Mute sound' : 'Enable sound');
    const unit = options.units === 'mph' ? 'mph' : 'km/h';
    hudSpeed.textContent = String(Math.round(Math.abs(s.speed) * (unit === 'mph' ? 2.23694 : 3.6)));
    hudUnits.textContent = unit;
    hudBoost.value = s.boost;
    hudPercent.textContent = Math.round(s.boost * 100) + '%';
    district.textContent = locationFor(s.district).name;
    const racing = s.race === 'racing' || s.race === 'countdown';
    raceLive.hidden = !racing;
    if (racing)
      raceLive.textContent =
        s.race === 'countdown'
          ? 'Start in ' + Math.max(1, Math.ceil(s.countdown))
          : 'Gate ' + (s.next || RACE_GATES.length) + ' / ' + RACE_GATES.length + '  ·  ' + lapTime(s.time);
    const id = s.zone;
    interact.hidden = !id || racing;
    if (id) {
      const label = names[id] || id;
      if (interact.dataset.zone !== id || interact.dataset.input !== s.method) {
        interact.replaceChildren('Explore ' + label);
        if (s.method !== 'touch') interact.append(el('kbd', '', s.method === 'gamepad' ? 'A' : 'E'));
        interact.dataset.zone = id;
        interact.dataset.input = s.method;
      }
    }
    keyboardHelp.hidden = s.method === 'touch';
    if (s.method === 'gamepad' && keyboardHelp.dataset.mode !== 'gamepad') {
      keyboardHelp.textContent = 'RT  Accelerate   ·   LT  Brake   ·   X  Drift';
      keyboardHelp.dataset.mode = 'gamepad';
    }
    if (s.method === 'keyboard' && keyboardHelp.dataset.mode === 'gamepad') {
      keyboardHelp.innerHTML =
        '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> Drive <i></i><kbd>Space</kbd> Drift';
      keyboardHelp.dataset.mode = 'keyboard';
    }
    miniButton.hidden = !options.minimap;
    if (options.minimap && !dialog.open) drawAtlas(mini, s.x, s.z, s.yaw, record.discovered);
    if (diag) {
      diagnostic.textContent = s.fps.toFixed(0) + ' fps · ' + s.draws + ' draw calls';
      diagnostic.dataset.x = s.x.toFixed(3);
      diagnostic.dataset.z = s.z.toFixed(3);
      diagnostic.dataset.yaw = s.yaw.toFixed(3);
      diagnostic.dataset.grounded = String(s.grounded);
    }
  }
  function close() {
    if (!dialog.open) return;
    disposePanel?.();
    disposePanel = undefined;
    active = '';
    dialog.close();
    game?.setPaused(false);
    canvas.focus({ preventScroll: true });
    update(tele);
  }
  function heading(kicker: string, title: string, intro = '') {
    body.append(el('p', 'dialog-kicker', kicker), el('h2', '', title));
    if (intro) body.append(el('p', 'panel-intro', intro));
  }
  function atlasPanel() {
    heading(
      'Navigation',
      'Island map',
      'Select a gold billboard to read its directions. Choose a district below to fast travel.',
    );
    const map = el('canvas', 'atlas-large');
    map.setAttribute('aria-label', 'Map with roadside billboards, the rover and eight district entrances');
    const sheet = el('div', 'map-sheet');
    sheet.append(map);
    body.append(sheet);
    const distance = (board: Billboard) => Math.hypot(tele.x - board.junction.x, tele.z - board.junction.z);
    let selected = billboards.reduce((nearest, board) =>
      distance(board) < distance(nearest) ? board : nearest,
    );
    let markers: BillboardMarker[] = [];
    const draw = () => {
      markers = drawAtlas(
        map,
        tele.x,
        tele.z,
        tele.yaw,
        islandStore.getState().progress.discovered,
        zoom,
        selected,
      );
    };
    const observer = new ResizeObserver(draw);
    observer.observe(map);
    disposePanel = () => observer.disconnect();
    const actions = el('div', 'map-tools');
    actions.append(
      button('−', () => {
        zoom = Math.max(0.7, zoom - 0.25);
        draw();
      }),
      button('+', () => {
        zoom = Math.min(3, zoom + 0.25);
        draw();
      }),
    );
    actions.children[0].setAttribute('aria-label', 'Zoom out');
    actions.children[1].setAttribute('aria-label', 'Zoom in');
    sheet.append(actions);
    const guide = el('section', 'billboard-guide'),
      label = el('label', '', 'Roadside billboards');
    const picker = el('select'),
      exits = el('ul', 'billboard-exits');
    picker.id = 'map-billboard';
    label.htmlFor = picker.id;
    for (const board of billboards) picker.add(new Option(board.name, board.name));
    exits.setAttribute('aria-live', 'polite');
    function readBoard(board: Billboard) {
      selected = board;
      picker.value = board.name;
      exits.replaceChildren();
      for (const route of board.exits) {
        const place = locationFor(route.district),
          direction = exitDirection(board, route);
        const row = el('li'),
          arrow = el('b', '', ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'][direction]);
        arrow.setAttribute('aria-hidden', 'true');
        arrow.style.setProperty('--route-color', place.color);
        row.append(arrow, el('span', '', place.name), el('small', '', compassPoints[direction]));
        exits.append(row);
      }
      draw();
    }
    picker.onchange = () => readBoard(billboards[picker.selectedIndex]);
    map.onclick = (event) => {
      const rect = map.getBoundingClientRect(),
        x = event.clientX - rect.left,
        y = event.clientY - rect.top;
      let closest: Billboard | undefined,
        radius = 17;
      for (const marker of markers) {
        const delta = Math.hypot(x - marker.x, y - marker.y);
        if (delta < radius) {
          closest = marker.board;
          radius = delta;
        }
      }
      if (closest) readBoard(closest);
    };
    guide.append(label, picker, exits);
    body.append(guide);
    readBoard(selected);
    const list = el('div', 'map-places');
    for (const place of LOCATIONS) {
      const item = button(
        '',
        () => {
          game?.travel(place.id);
          close();
          speak(place.name);
        },
        '',
      );
      item.setAttribute('aria-label', 'Travel to ' + place.name);
      const label = el('span');
      const dot = el('i');
      dot.style.setProperty('--place-color', place.color);
      label.append(dot, place.name);
      item.append(
        label,
        el(
          'small',
          '',
          islandStore.getState().progress.discovered.includes(place.id) ? 'Visited ↗' : 'Travel ↗',
        ),
      );
      list.append(item);
    }
    body.append(list);
    requestAnimationFrame(draw);
  }
  function menu() {
    heading('Field guide', 'Island menu');
    const list = el('div', 'menu-grid');
    for (const [id, label, key] of [
      ['map', 'Island map', 'M'],
      ['projects', 'Project exhibitions', '↗'],
      ['experiments', 'Interactive experiments', '↗'],
      ['career', 'Career timeline', '↗'],
      ['education', 'Education', '↗'],
      ['harbour', 'Contact harbour', '↗'],
      ['about', 'About Yash', '↗'],
      ['race', 'Beacon Circuit', '↗'],
      ['awards', 'Field log', '↗'],
      ['controls', 'Driving controls', '↗'],
      ['settings', 'Settings', '↗'],
    ]) {
      const b = button(label, () => open(id), '');
      b.append(el('span', '', key));
      list.append(b);
    }
    body.append(list);
    const row = el('div', 'row-actions');
    row.append(
      button('Resume driving', close, 'panel-primary'),
      button('Recover rover', () => {
        game?.recover();
        close();
      }),
    );
    const a = el('a', 'text-link', 'Open text portfolio ↗');
    a.href = import.meta.env.BASE_URL + 'portfolio.html';
    row.append(a);
    body.append(row);
  }
  function controls() {
    heading(
      'Rover manual',
      'Driving controls',
      'Drag across the scene to look around. The chase camera recentres when you release it.',
    );
    const dl = el('dl', 'controls-list');
    for (const [label, keys] of [
      ['Accelerate / reverse', 'W / S or ↑ / ↓ · RT / LT'],
      ['Steer', 'A / D or ← / → · Left stick'],
      ['Drift / boost', 'Space / Shift · X / B'],
      ['Inspect a district', 'E or Enter · A'],
      ['Map / menu', 'M / P or Esc · View / Menu'],
      ['Recover the rover', 'R · Y'],
      ['Recentre camera', 'C · Right stick click'],
      ['Look around', 'Pointer drag · Right stick'],
      ['Headlights / horn / fullscreen', 'L / H / F'],
      ['Touch driving', 'Hold Drive or Brake and a steering arrow together'],
    ]) {
      const line = el('div');
      line.append(el('dt', '', label), el('dd', '', keys));
      dl.append(line);
    }
    body.append(dl);
    const row = el('div', 'row-actions');
    row.append(
      button('Recentre camera', () => action('camera')),
      button('Toggle headlights', () => action('lights')),
      button('Sound horn', () => action('horn')),
      button('Toggle fullscreen', () => action('fullscreen')),
    );
    body.append(row);
  }
  function awards() {
    const p = islandStore.getState().progress;
    heading(
      'Progress',
      'Field log',
      p.discovered.length +
        ' / 8 districts visited · ' +
        p.collected.length +
        ' / 5 survey markers · ' +
        (p.distance / 1000).toFixed(2) +
        ' km driven',
    );
    const ul = el('ul', 'badge-grid');
    for (const [id, title, description] of badges) {
      const earned = p.earned.includes(id),
        li = el('li', earned ? 'earned' : '');
      li.append(el('strong', '', (earned ? '✓ ' : '') + title), el('span', '', description));
      ul.append(li);
    }
    body.append(ul);
  }
  function circuit() {
    const p = islandStore.getState().progress;
    heading(
      'Time trial',
      'Beacon Circuit',
      'Drive the headland loop through six gates in order. A gold marker shows your next gate. Leaving the circuit cancels the lap.',
    );
    const dl = el('dl', 'controls-list');
    for (const [label, value] of [
      ['Last lap', lapTime(p.last)],
      ['Personal best', lapTime(p.best)],
    ]) {
      const line = el('div');
      line.append(el('dt', '', label), el('dd', '', value));
      dl.append(line);
    }
    body.append(dl);
    const row = el('div', 'row-actions');
    row.append(
      button(
        'Start time trial',
        () => {
          close();
          game?.startRace();
        },
        'panel-primary',
      ),
    );
    if (['countdown', 'racing'].includes(tele.race))
      row.append(
        button('Abandon lap', () => {
          game?.cancelRace();
          close();
        }),
      );
    body.append(row);
  }
  function open(id: string) {
    if (!game) return;
    if (!dialog.open) {
      game.setPaused(true);
      dialog.showModal();
      if (!islandStore.getState().settings.reduced)
        dialog.animate(
          [
            { opacity: 0.75, transform: 'translateY(7px)' },
            { opacity: 1, transform: 'translateY(0)' },
          ],
          { duration: 160, easing: 'ease-out' },
        );
    }
    disposePanel?.();
    disposePanel = undefined;
    active = id;
    game.cue();
    body.replaceChildren();
    dialog.scrollTop = 0;
    if (id === 'map') atlasPanel();
    else if (id === 'menu') menu();
    else if (id === 'controls') controls();
    else if (id === 'awards') awards();
    else if (id === 'race') circuit();
    else if (id === 'settings') {
      heading('Preferences', 'Settings');
      settingsPanel(body, audio, () => open('settings'));
    } else if (experimentIds.includes(id)) disposePanel = renderExperimentPanel(body, id, open);
    else renderPortfolioPanel(body, id, open);
    if (id !== 'menu') {
      const row = el('div', 'small-nav');
      row.append(
        button('← Field menu', () => open('menu')),
        button('Resume driving', close),
      );
      body.append(row);
    }
    const h = body.querySelector<HTMLElement>('h2,h3');
    if (h) {
      h.tabIndex = -1;
      h.focus({ preventScroll: true });
    }
  }
  function action(a: Action) {
    if (!game) return;
    if (dialog.open && ['back', 'previous', 'next', 'interact', 'map', 'menu'].includes(a)) {
      if (a === 'back' || a === 'menu' || (a === 'map' && active === 'map')) {
        close();
        return;
      }
      if (a === 'map') {
        open('map');
        return;
      }
      const buttons = Array.from(
        dialog.querySelectorAll<HTMLElement>('button:not([disabled]),a[href],input,select'),
      );
      const ix = buttons.indexOf(document.activeElement as HTMLElement);
      if (a === 'interact') {
        if (ix >= 0) buttons[ix].click();
      } else if (buttons.length)
        buttons[(ix + (a === 'previous' ? -1 : 1) + buttons.length) % buttons.length].focus();
      return;
    }
    switch (a) {
      case 'map':
        open('map');
        break;
      case 'menu':
        open('menu');
        break;
      case 'interact':
        if (tele.zone && !['racing', 'countdown'].includes(tele.race)) open(tele.zone);
        break;
      case 'recover':
        game.recover();
        break;
      case 'horn':
        game.horn();
        break;
      case 'camera':
        game.recentre();
        speak('Camera centred');
        break;
      case 'lights':
        speak(game.toggleLights() ? 'Headlights on' : 'Headlights off');
        break;
      case 'fullscreen':
        if (document.fullscreenElement)
          void document.exitFullscreen().catch(() => speak('Fullscreen unavailable'));
        else if (stage.requestFullscreen)
          void stage.requestFullscreen().catch(() => speak('Fullscreen unavailable'));
        else speak('Fullscreen unavailable in this browser');
        break;
    }
  }
  const hooks = {
    action,
    change: update,
    notice: speak,
    finish: () => {
      update(game!.getTelemetry());
      open('race');
    },
    lost: () => {
      open('menu');
      body.prepend(
        el('p', 'panel-help', 'Graphics paused. Reload to restart the renderer or open the text portfolio.'),
      );
    },
  };
  const game: Game = await createGame(canvas, hooks, audio, loading);
  update(game.getTelemetry());
  stage
    .querySelectorAll<HTMLButtonElement>('[data-panel]')
    .forEach((b) => (b.onclick = () => open(b.dataset.panel!)));
  interact.onclick = () => action('interact');
  const soundButton = node<HTMLButtonElement>('hud-sound');
  soundButton.onclick = async () => {
    const playing = islandStore.getState().settings.sound && audio.ready;
    setSetting('sound', await audio.setEnabled(!playing));
    update(tele);
  };
  const full = node<HTMLButtonElement>('hud-full');
  full.hidden = !document.fullscreenEnabled;
  full.onclick = () => action('fullscreen');
  node('close-panel').onclick = close;
  dialog.addEventListener('cancel', (e) => {
    e.preventDefault();
    close();
  });
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) {
      const r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close();
    }
  });
  dialog.addEventListener('keydown', (e) => {
    if (e.target instanceof HTMLElement && e.target.closest('input,select,textarea,[contenteditable=true]'))
      return;
    if (e.code === 'KeyM' || e.code === 'KeyP') {
      e.preventDefault();
      action(e.code === 'KeyM' ? 'map' : 'menu');
    }
  });
  for (const pad of stage.querySelectorAll<HTMLButtonElement>('[data-key]')) {
    pad.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      pad.setPointerCapture(e.pointerId);
      pad.classList.add('pressed');
      game!.input.setTouch(e.pointerId, pad.dataset.key!);
    });
    const up = (e: PointerEvent) => {
      pad.classList.remove('pressed');
      game!.input.release(e.pointerId);
    };
    pad.addEventListener('pointerup', up);
    pad.addEventListener('lostpointercapture', up);
    pad.addEventListener('pointercancel', up);
  }
  loading(1, 'Ready');
}
