"use client";

import React, {
  createContext,
  useRef,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from "react";

// ✅ Type for a single data point
export type DataPoint = { time: number; value: number };

// ✅ Type for subscriber callback
export type Subscriber = (data: DataPoint[]) => void;

// ✅ Context interface
export interface DataContextType {
  subscribe: (seriesId: string, cb: Subscriber) => () => void;
  aggLevel: "1m" | "5m" | "1h";
  setAggLevel: React.Dispatch<React.SetStateAction<"1m" | "5m" | "1h">>;
}

// ✅ Create context with null default
export const DataContext = createContext<DataContextType | null>(null);

const MAX_POINTS = 300;

// Function to aggregate points into buckets
function aggregatePoints(points: DataPoint[], bucketSizeMs: number): DataPoint[] {
  const grouped: Record<number, number[]> = {};
  for (const p of points) {
    const bucket = Math.floor(p.time / bucketSizeMs) * bucketSizeMs;
    if (!grouped[bucket]) grouped[bucket] = [];
    grouped[bucket].push(p.value);
  }
  return Object.entries(grouped).map(([t, vals]) => ({
    time: Number(t),
    value: vals.reduce((a, b) => a + b, 0) / vals.length,
  }));
}

// ✅ Provider component
interface DataProviderProps {
  children: ReactNode;
}

export default function DataProvider({ children }: DataProviderProps) {
  const subscriptions = useRef<Map<string, Subscriber[]>>(new Map());
  const dataStore = useRef<Record<string, DataPoint[]>>({});
  const [aggLevel, setAggLevel] = useState<"1m" | "5m" | "1h">("1m");

  const levelToMs: Record<"1m" | "5m" | "1h", number> = {
    "1m": 60_000,
    "5m": 300_000,
    "1h": 3_600_000,
  };

  // Subscribe/unsubscribe
  const subscribe = useCallback((seriesId: string, cb: Subscriber) => {
    if (!subscriptions.current.has(seriesId)) subscriptions.current.set(seriesId, []);
    subscriptions.current.get(seriesId)!.push(cb);

    // Send existing data immediately
    const currentData = dataStore.current[seriesId];
    if (currentData) cb(currentData.slice(-MAX_POINTS));

    // Cleanup function
    return () => {
      const subs = subscriptions.current.get(seriesId);
      if (subs) subscriptions.current.set(seriesId, subs.filter((fn) => fn !== cb));
    };
  }, []);

  // Generate synthetic live data
  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      for (let i = 0; i < 3; i++) {
        const id = `s${i}`;
        if (!dataStore.current[id]) dataStore.current[id] = [];

        const value = Math.random();
        dataStore.current[id].push({ time: now, value });

        if (dataStore.current[id].length > MAX_POINTS) dataStore.current[id].shift();

        const aggregated = aggregatePoints(dataStore.current[id], levelToMs[aggLevel]);
        const listeners = subscriptions.current.get(id) || [];
        listeners.forEach((fn) => fn(aggregated.slice(-MAX_POINTS)));
      }
    }, 500);

    return () => clearInterval(interval);
  }, [aggLevel]);

  return (
    <DataContext.Provider value={{ subscribe, aggLevel, setAggLevel }}>
      {children}
    </DataContext.Provider>
  );
}
