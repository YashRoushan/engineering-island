export function element<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') {
  const result = document.createElement(tag);
  if (cls) result.className = cls;
  if (text) result.textContent = text;
  return result;
}
export function action(name: string, click: () => void, primary = false) {
  const b = element('button', primary ? 'ex-action ex-primary' : 'ex-action', name);
  b.type = 'button';
  b.addEventListener('click', click);
  return b;
}
export function selector<T extends string>(
  name: string,
  choices: readonly (readonly [T, string])[],
  selected: T,
  update: (v: T) => void,
) {
  const label = element('label', 'ex-select');
  const select = element('select');
  for (const [value, title] of choices) {
    const opt = element('option', '', title);
    opt.value = value;
    select.append(opt);
  }
  select.value = selected;
  select.addEventListener('change', () => update(select.value as T));
  label.append(element('span', '', name), select);
  return label;
}
export function legend(items: readonly (readonly [string, string])[]) {
  const list = element('ul', 'ex-legend');
  list.setAttribute('aria-label', 'Diagram legend');
  for (const [state, label] of items) {
    const li = element('li');
    const swatch = element('i');
    swatch.dataset.state = state;
    swatch.setAttribute('aria-hidden', 'true');
    li.append(swatch, document.createTextNode(label));
    list.append(li);
  }
  return list;
}
export function metric(label: string, initial: string) {
  const node = element('div', 'ex-metric');
  const value = element('strong', '', initial);
  node.append(value, element('span', '', label));
  return { node, value };
}
export function completed(host: HTMLElement, id: string) {
  host.dispatchEvent(new CustomEvent('island:exhibit-complete', { bubbles: true, detail: { id } }));
}
export function statusLine(initial: string) {
  const p = element('p', 'ex-status', initial);
  p.setAttribute('role', 'status');
  return p;
}
export function cellName(index: number, columns: number) {
  return String.fromCharCode(65 + (index % columns)) + (Math.floor(index / columns) + 1);
}
/** Use one tab stop per chart. Arrows move between cells. */
export function board(label: string, cols: number, rows: number, choose: (n: number) => void, initial = 0) {
  const node = element('div', 'ex-grid');
  node.setAttribute('role', 'grid');
  node.setAttribute('aria-label', label);
  node.style.setProperty('--ex-cols', String(cols));
  const cells: HTMLButtonElement[] = [];
  let active = initial;
  function activate(n: number) {
    cells[active].tabIndex = -1;
    active = n;
    cells[active].tabIndex = 0;
  }
  for (let y = 0; y < rows; y++) {
    const row = element('div', 'ex-row');
    row.setAttribute('role', 'row');
    for (let x = 0; x < cols; x++) {
      const n = y * cols + x;
      const b = element('button', 'ex-cell');
      b.type = 'button';
      b.tabIndex = n === active ? 0 : -1;
      b.setAttribute('role', 'gridcell');
      b.addEventListener('focus', () => activate(n));
      b.addEventListener('click', () => {
        activate(n);
        choose(n);
      });
      cells.push(b);
      row.append(b);
    }
    node.append(row);
  }
  node.addEventListener('keydown', (e) => {
    let n = active;
    const x = n % cols,
      y = Math.floor(n / cols);
    switch (e.key) {
      case 'ArrowLeft':
        if (x > 0) n--;
        break;
      case 'ArrowRight':
        if (x < cols - 1) n++;
        break;
      case 'ArrowUp':
        if (y > 0) n -= cols;
        break;
      case 'ArrowDown':
        if (y < rows - 1) n += cols;
        break;
      case 'Home':
        n = e.ctrlKey ? 0 : y * cols;
        break;
      case 'End':
        n = e.ctrlKey ? cells.length - 1 : y * cols + cols - 1;
        break;
      default:
        return;
    }
    e.preventDefault();
    e.stopPropagation();
    cells[n].focus();
  });
  return { node, cells };
}
