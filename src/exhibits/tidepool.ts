import { action, board, cellName, completed, element, metric, selector, statusLine } from './elements';
import { cultures, nextGeneration, pool, seedCulture } from './life';
type Culture = keyof typeof cultures;
export function tidepool(host: HTMLElement) {
  let pattern: Culture = 'glider';
  let live = seedCulture(pattern, pool.columns, pool.rows);
  let generation = 0,
    period = 350,
    awarded = false;
  let timer: ReturnType<typeof setInterval> | undefined;
  const gen = metric('Generation', '0'),
    pop = metric('Live cells', String(live.size));
  const facts = element('div', 'ex-measures');
  facts.append(gen.node, pop.node);
  const status = statusLine('Glider culture loaded.');
  const grid = board(
    'Culture dish. Arrows move between cells and Space toggles a cell.',
    pool.columns,
    pool.rows,
    (n) => {
      pause();
      if (live.has(n)) live.delete(n);
      else live.add(n);
      paint();
      status.textContent = cellName(n, pool.columns) + (live.has(n) ? ' is alive.' : ' is empty.');
    },
  );
  function paint() {
    grid.cells.forEach((cell, n) => {
      const state = live.has(n) ? 'alive' : 'empty';
      if (cell.dataset.state === state) return;
      cell.dataset.state = state;
      cell.setAttribute('aria-label', cellName(n, pool.columns) + ', ' + state);
      cell.setAttribute('aria-selected', String(live.has(n)));
    });
    gen.value.textContent = String(generation);
    pop.value.textContent = String(live.size);
  }
  function pause() {
    clearInterval(timer);
    timer = undefined;
    play.textContent = 'Run culture';
    play.setAttribute('aria-pressed', 'false');
    advance.disabled = false;
  }
  function step() {
    const prev = live;
    live = nextGeneration(live, pool.columns, pool.rows);
    generation++;
    paint();
    if (generation >= 2 && !awarded) {
      awarded = true;
      completed(host, 'tidepool');
    }
    if (!live.size) {
      pause();
      status.textContent = 'Population extinct. Add cells or load a pattern.';
    } else if (prev.size === live.size && [...prev].every((n) => live.has(n))) {
      pause();
      status.textContent = 'This population is stable.';
    }
  }
  function run() {
    if (!live.size) {
      status.textContent = 'The dish is empty. Add cells or load a pattern.';
      return;
    }
    timer = setInterval(step, period);
    play.textContent = 'Pause';
    play.setAttribute('aria-pressed', 'true');
    advance.disabled = true;
    status.textContent = 'Culture running. Tap any cell to pause and edit.';
  }
  function reseed() {
    pause();
    generation = 0;
    live = seedCulture(pattern, pool.columns, pool.rows);
    paint();
    status.textContent = cultures[pattern].title + ' culture loaded.';
  }
  const play = action(
    'Run culture',
    () => {
      if (timer === undefined) run();
      else {
        pause();
        status.textContent = 'Paused at generation ' + generation + '.';
      }
    },
    true,
  );
  play.setAttribute('aria-pressed', 'false');
  const advance = action('Step once', () => {
    status.textContent = 'Advanced to generation ' + (generation + 1) + '.';
    step();
  });
  const controls = element('div', 'ex-controls');
  controls.append(
    selector<Culture>(
      'Pattern',
      [
        ['glider', 'Glider'],
        ['beacon', 'Beacon'],
        ['bloom', 'R-pentomino'],
      ],
      pattern,
      (v) => {
        pattern = v;
        reseed();
      },
    ),
    selector(
      'Speed',
      [
        ['slow', 'Slow'],
        ['normal', 'Normal'],
        ['fast', 'Fast'],
      ],
      'normal',
      (v) => {
        period = v === 'slow' ? 650 : v === 'fast' ? 160 : 350;
        if (timer !== undefined) {
          clearInterval(timer);
          run();
        }
      },
    ),
    play,
    advance,
    action('Reseed', reseed),
  );
  const plot = element('div', 'ex-plot ex-pool');
  plot.append(grid.node);
  host.append(
    element(
      'p',
      'ex-intro',
      'Three neighbours create a cell. Two or three keep it alive. The dish wraps at its edges. Tap cells to change the starting pattern in Conway’s Game of Life.',
    ),
    facts,
    plot,
    controls,
    status,
  );
  paint();
  return () => clearInterval(timer);
}
