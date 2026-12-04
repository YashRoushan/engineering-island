import { action, completed, element, legend, metric, statusLine } from './elements';
import { devices, networkStates, type DeviceId, type LinkState } from './network-model';
const faults: DeviceId[] = ['radio', 'core', 'uplink', 'buoy', 'kiosk', 'gauge'];
const labels: Record<LinkState, string> = {
  up: 'Online',
  down: 'Disconnected',
  isolated: 'Upstream unavailable',
};
export function network(host: HTMLElement) {
  let fault: DeviceId | null = null;
  let selection: DeviceId = 'uplink';
  let round = 0,
    awarded = false;
  const endpoints = metric('Reachable endpoints', '3 / 3'),
    failures = metric('Simulated faults', '0');
  const facts = element('div', 'ex-measures');
  facts.append(endpoints.node, failures.node);
  const status = statusLine('All three endpoints are reporting.');
  const graph = element('div', 'ex-network');
  graph.setAttribute('role', 'group');
  graph.setAttribute('aria-label', 'Interactive fictional harbour monitoring network');
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('aria-hidden', 'true');
  graph.append(svg);
  const paths = new Map<DeviceId, SVGPathElement>();
  const stations = new Map<DeviceId, HTMLButtonElement>();
  const lookup = new Map(devices.map((d) => [d.id, d]));
  for (const d of devices) {
    if (d.parent) {
      const p = lookup.get(d.parent)!;
      const line = document.createElementNS(ns, 'path');
      line.setAttribute('d', 'M' + p.x + ',' + p.y + ' V' + (p.y + d.y) / 2 + ' H' + d.x + ' V' + d.y);
      line.setAttribute('vector-effect', 'non-scaling-stroke');
      svg.append(line);
      paths.set(d.id, line);
    }
    const b = element('button', 'ex-station');
    b.type = 'button';
    b.style.left = d.x + '%';
    b.style.top = d.y + '%';
    const light = element('i', 'ex-indicator');
    light.setAttribute('aria-hidden', 'true');
    b.append(light, element('span', '', d.label));
    b.addEventListener('click', () => {
      selection = d.id;
      paint();
    });
    graph.append(b);
    stations.set(d.id, b);
  }
  const card = element('div', 'ex-device'),
    title = element('strong'),
    health = element('span', 'ex-device-state');
  const detail = element('p'),
    head = element('div', 'ex-device-title'),
    body = element('div');
  head.append(title, health);
  body.append(head, detail);
  const restore = action(
    'Restore device link',
    () => {
      if (fault !== selection) return;
      const d = lookup.get(selection)!;
      fault = null;
      paint();
      status.textContent = d.label + ' link restored. All three endpoints are reporting.';
      if (!awarded) {
        awarded = true;
        completed(host, 'network');
      }
    },
    true,
  );
  card.append(body, restore);
  const inject = action(
    'Introduce fault',
    () => {
      if (fault !== null) return;
      fault = faults[round++ % faults.length];
      paint();
      status.textContent = 'A device link has disconnected. Inspect the stations to find and restore it.';
    },
    true,
  );
  function paint() {
    const states = networkStates(fault);
    endpoints.value.textContent = devices.filter((d) => d.endpoint && states[d.id] === 'up').length + ' / 3';
    failures.value.textContent = fault === null ? '0' : '1';
    for (const d of devices) {
      const s = states[d.id],
        b = stations.get(d.id)!;
      b.dataset.state = s;
      b.setAttribute('aria-pressed', String(d.id === selection));
      b.setAttribute('aria-label', d.label + ', ' + labels[s] + '. Inspect device');
      const path = paths.get(d.id);
      if (path) path.dataset.state = s;
    }
    const d = lookup.get(selection)!;
    title.textContent = d.label;
    health.textContent = labels[states[d.id]];
    detail.textContent =
      d.role +
      (d.parent
        ? ' Upstream device: ' + lookup.get(d.parent)!.label + '.'
        : ' This is the root of the diagram.');
    restore.disabled = selection !== fault;
    inject.disabled = fault !== null;
  }
  const controls = element('div', 'ex-controls');
  controls.append(inject);
  host.append(
    element(
      'p',
      'ex-intro',
      'Disconnect a device on a fictional harbour network. Follow the affected links, inspect a station and restore service at the source.',
    ),
    facts,
    graph,
    legend([
      ['up', 'Online'],
      ['down', 'Disconnected'],
      ['isolated', 'Upstream unavailable'],
    ]),
    card,
    controls,
    status,
  );
  paint();
  return () => {
    graph.replaceChildren();
  };
}
