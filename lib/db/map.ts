export type Row = Record<string, unknown>;

export type CamelCaseKey<S extends string> = S extends `${infer Head}_${infer Tail}`
  ? `${Head}${Capitalize<CamelCaseKey<Tail>>}`
  : S;

export type Mapped<T extends Row> = {
  [K in keyof T as K extends string ? CamelCaseKey<K> : K]: T[K];
};

export function toCamelCase(key: string): string {
  return key.replace(/_([a-z0-9])/g, (_, char: string) => char.toUpperCase());
}

export function mapRow<T extends Row>(row: T): Mapped<T> {
  const mapped: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(row)) {
    mapped[toCamelCase(key)] = value;
  }
  return mapped as Mapped<T>;
}

export function mapRows<T extends Row>(rows: T[]): Mapped<T>[] {
  return rows.map(mapRow);
}
