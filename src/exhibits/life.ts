export const pool = { columns: 15, rows: 10 } as const;
export const cultures = {
  glider: {
    title: 'Glider',
    pixels: [
      [1, 0],
      [2, 1],
      [0, 2],
      [1, 2],
      [2, 2],
    ],
  },
  beacon: {
    title: 'Beacon',
    pixels: [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
      [2, 2],
      [3, 2],
      [2, 3],
      [3, 3],
    ],
  },
  bloom: {
    title: 'R-pentomino',
    pixels: [
      [1, 0],
      [2, 0],
      [0, 1],
      [1, 1],
      [1, 2],
    ],
  },
} as const;
export function seedCulture(pattern: keyof typeof cultures, columns: number, rows: number) {
  const x0 = Math.max(0, Math.floor(columns / 2) - 2);
  const y0 = Math.max(0, Math.floor(rows / 2) - 2);
  return new Set(
    cultures[pattern].pixels.map(([x, y]) => ((y0 + y) % rows) * columns + ((x0 + x) % columns)),
  );
}

/** Conway B3/S23 on a torus, evaluated from the previous generation. */
export function nextGeneration(live: ReadonlySet<number>, columns: number, rows: number) {
  const neighbours = new Map<number, number>();
  for (const index of live) {
    const x = index % columns;
    const y = Math.floor(index / columns);
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        const cell = ((y + dy + rows) % rows) * columns + ((x + dx + columns) % columns);
        neighbours.set(cell, (neighbours.get(cell) ?? 0) + 1);
      }
    }
  }
  const result = new Set<number>();
  for (const [cell, count] of neighbours)
    if (count === 3 || (count === 2 && live.has(cell))) result.add(cell);
  return result;
}
