import {
  action,
  board,
  cellName,
  completed,
  element,
  legend,
  metric,
  selector,
  statusLine,
} from './elements';
import { chart, findRoute, initialReefs, type SearchMethod } from './routing';
export function pathfinder(host: HTMLElement) {
  let method: SearchMethod = 'astar';
  let reefs = initialReefs();
  let visited = new Set<number>();
  let path = new Set<number>();
  let timer: ReturnType<typeof setInterval> | undefined;
  let awarded = false;
  const status = statusLine('Plot a route or edit the chart.');
  const searched = metric('Cells searched', '0'),
    length = metric('Route length', '—');
  const facts = element('div', 'ex-measures');
  facts.append(searched.node, length.node);
  const grid = board(
    'Shipping chart. Use arrows to move and Space to toggle a reef.',
    chart.columns,
    chart.rows,
    toggle,
    chart.start,
  );
  function paint(n: number) {
    let state = 'open';
    if (n === chart.start) state = 'origin';
    else if (n === chart.goal) state = 'port';
    else if (reefs.has(n)) state = 'reef';
    else if (path.has(n)) state = 'route';
    else if (visited.has(n)) state = 'searched';
    const b = grid.cells[n];
    if (b.dataset.state === state) return;
    b.dataset.state = state;
    b.textContent = state === 'origin' ? 'S' : state === 'port' ? 'F' : state === 'route' ? '•' : '';
    b.setAttribute('aria-label', cellName(n, chart.columns) + ', ' + state);
    b.setAttribute('aria-selected', String(reefs.has(n)));
  }
  function repaint() {
    grid.cells.forEach((_, i) => paint(i));
  }
  function stop() {
    clearInterval(timer);
    timer = undefined;
  }
  function clear() {
    stop();
    visited = new Set();
    path = new Set();
    searched.value.textContent = '0';
    length.value.textContent = '—';
    find.disabled = false;
  }
  function toggle(n: number) {
    if (n === chart.start || n === chart.goal) {
      status.textContent = 'The start and finish are fixed.';
      return;
    }
    clear();
    if (reefs.has(n)) reefs.delete(n);
    else reefs.add(n);
    repaint();
    status.textContent =
      (reefs.has(n) ? 'Reef added at ' : 'Reef cleared from ') + cellName(n, chart.columns) + '.';
  }
  function search() {
    clear();
    repaint();
    const result = findRoute(chart.columns, chart.rows, chart.start, chart.goal, reefs, method);
    let index = 0;
    find.disabled = true;
    status.textContent = 'Searching the chart…';
    function draw(count: number) {
      const end = Math.min(index + count, result.visited.length);
      for (; index < end; index++) {
        visited.add(result.visited[index]);
        paint(result.visited[index]);
      }
      searched.value.textContent = String(visited.size);
      if (index < result.visited.length) return;
      stop();
      path = new Set(result.path);
      repaint();
      find.disabled = false;
      if (result.path.length) {
        const steps = result.path.length - 1;
        length.value.textContent = String(steps);
        status.textContent =
          'Shortest route found in ' + steps + ' steps after searching ' + visited.size + ' cells.';
        if (!awarded) {
          awarded = true;
          completed(host, 'pathfinder');
        }
      } else status.textContent = 'No route reaches the pier. Remove a reef to open a passage.';
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) draw(result.visited.length);
    else timer = setInterval(() => draw(4), 28);
  }
  const find = action('Find route', search, true);
  const reset = action('Reset chart', () => {
    clear();
    reefs = initialReefs();
    repaint();
    status.textContent = 'Original chart restored.';
  });
  const controls = element('div', 'ex-controls');
  controls.append(
    selector<SearchMethod>(
      'Search method',
      [
        ['astar', 'A*'],
        ['breadth', 'Breadth-first'],
      ],
      method,
      (v) => {
        method = v;
        clear();
        repaint();
        status.textContent =
          v === 'astar'
            ? 'A* favours cells closer to the finish.'
            : 'Breadth-first searches each distance layer before moving farther.';
      },
    ),
    find,
    reset,
  );
  const plot = element('div', 'ex-plot');
  plot.append(grid.node);
  host.append(
    element(
      'p',
      'ex-intro',
      'S marks the beacon and F marks the pier. Tap squares to place reefs, then chart a four-way route across the harbour.',
    ),
    facts,
    plot,
    legend([
      ['reef', 'Reef'],
      ['searched', 'Searched'],
      ['route', 'Route'],
    ]),
    controls,
    status,
  );
  repaint();
  return stop;
}
