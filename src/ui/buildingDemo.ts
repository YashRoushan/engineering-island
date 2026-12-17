import { element } from '../exhibits/elements';

// Cross-origin frames can fire "load" even when a host blocks embedding.
// Use the deployment's browser check and keep the project notes accessible.
let unavailable: Promise<string[]> | undefined;
function blockedDemos() {
  return (unavailable ??= fetch(import.meta.env.BASE_URL + 'demo-status.json')
    .then(async (response) => (response.ok ? ((await response.json()) as string[]) : []))
    .catch(() => []));
}

export function mountDemo(host: HTMLElement, title: string, url: string) {
  const view = element('section', 'building-demo');
  const controls = element('div', 'demo-controls');
  const label = element('strong', '', title);
  const notes = element('button', '', 'Details');
  const external = element('a', '', 'Open demo ↗');
  external.href = url;
  external.target = '_blank';
  external.rel = 'noopener noreferrer';
  controls.append(label, notes, external);
  const status = element('p', '', 'Loading live demo…');
  status.setAttribute('role', 'status');
  const frame = element('iframe');
  frame.allow = 'fullscreen';
  frame.title = title + ' live demo';
  frame.referrerPolicy = 'no-referrer';
  frame.hidden = true;
  const details = element('div', 'building-notes');
  details.append(...host.childNodes);
  details.hidden = true;
  view.append(controls, status, frame);
  host.append(view, details);
  function fallback() {
    if (!view.isConnected) return;
    clearTimeout(timer);
    view.remove();
    details.hidden = false;
    details.querySelector('h2')?.focus({ preventScroll: true });
  }
  notes.onclick = () => {
    details.hidden = !details.hidden;
    frame.hidden = !details.hidden || !status.hidden;
    status.style.display = details.hidden ? '' : 'none';
    notes.textContent = details.hidden ? 'Details' : 'Live demo';
    host.closest('dialog')!.scrollTop = 0;
  };
  const timer = window.setTimeout(fallback, 12000);
  frame.onerror = fallback;
  void blockedDemos().then(async (blocked) => {
    if (!view.isConnected) return;
    if (!navigator.onLine || blocked.includes(url)) return fallback();
    // A failed iframe navigation can still emit load. Check reachability first.
    try {
      const response = await fetch(url, {
        mode: 'no-cors',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
      });
      if (response.type !== 'opaque' && !response.ok) return fallback();
    } catch {
      return fallback();
    }
    if (!view.isConnected) return;
    frame.onload = () => {
      clearTimeout(timer);
      status.hidden = true;
      frame.hidden = !details.hidden;
    };
    frame.src = url;
  });
  notes.focus({ preventScroll: true });
  return () => {
    clearTimeout(timer);
    frame.onload = frame.onerror = null;
    view.remove();
  };
}
