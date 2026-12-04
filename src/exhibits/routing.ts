export type SearchMethod = 'astar' | 'breadth';
export const chart = { columns: 13, rows: 8, start: 14, goal: 89 } as const;

export function initialReefs() {
  return new Set([3, 16, 29, 42, 68, 81, 32, 45, 58, 71, 84, 97, 9, 22, 48, 61, 74, 75]);
}

function adjacent(cell: number, columns: number, rows: number) {
  const x = cell % columns;
  const y = Math.floor(cell / columns);
  const result: number[] = [];
  if (x < columns - 1) result.push(cell + 1);
  if (y < rows - 1) result.push(cell + columns);
  if (x > 0) result.push(cell - 1);
  if (y > 0) result.push(cell - columns);
  return result;
}

export interface SearchResult {
  visited: number[];
  path: number[];
}

/** Four-way movement and unit edge costs. Both methods find a shortest route. */
export function findRoute(
  columns: number,
  rows: number,
  start: number,
  goal: number,
  reefs: ReadonlySet<number>,
  method: SearchMethod,
): SearchResult {
  const size = columns * rows;
  if (
    size <= 0 ||
    start < 0 ||
    start >= size ||
    goal < 0 ||
    goal >= size ||
    reefs.has(start) ||
    reefs.has(goal)
  ) {
    return { visited: [], path: [] };
  }
  const cost = new Map([[start, 0]]);
  const parent = new Map<number, number>();
  const open = new Set([start]);
  const closed = new Set<number>();
  const visited: number[] = [];
  const heuristic = (cell: number) =>
    Math.abs((cell % columns) - (goal % columns)) +
    Math.abs(Math.floor(cell / columns) - Math.floor(goal / columns));
  while (open.size) {
    let next = -1;
    let minimum = Infinity;
    let bestHeuristic = Infinity;
    for (const cell of open) {
      const remaining = method === 'astar' ? heuristic(cell) : 0;
      const score = cost.get(cell)! + remaining;
      if (score < minimum || (score === minimum && remaining < bestHeuristic)) {
        minimum = score;
        bestHeuristic = remaining;
        next = cell;
      }
    }
    open.delete(next);
    closed.add(next);
    visited.push(next);
    if (next === goal) {
      const path = [goal];
      while (path[0] !== start) path.unshift(parent.get(path[0])!);
      return { visited, path };
    }
    const distance = cost.get(next)! + 1;
    for (const cell of adjacent(next, columns, rows)) {
      if (reefs.has(cell) || closed.has(cell) || distance >= (cost.get(cell) ?? Infinity)) continue;
      cost.set(cell, distance);
      parent.set(cell, next);
      open.add(cell);
    }
  }
  return { visited, path: [] };
}
