export type YearGroup<T> = { year: number; memories: T[] };

/**
 * Input must already be ordered newest first; consecutive memories in the same
 * year are collected under one heading.
 */
export function groupByYear<T extends { occurredOn: string }>(
  memories: T[],
): YearGroup<T>[] {
  const groups: YearGroup<T>[] = [];
  for (const memory of memories) {
    const year = Number(memory.occurredOn.slice(0, 4));
    const current = groups[groups.length - 1];
    if (current && current.year === year) {
      current.memories.push(memory);
    } else {
      groups.push({ year, memories: [memory] });
    }
  }
  return groups;
}
