export type DataPoint = {
  id: string;
  ts: number;      // timestamp (ms)
  value: number;
};

export type Series = {
  id: string;
  label: string;
  points: DataPoint[];
};
