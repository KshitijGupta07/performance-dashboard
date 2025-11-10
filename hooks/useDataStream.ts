import { useContext, useEffect, useRef } from "react";
import { DataContext } from "@/components/providers/DataProvider";

export function useDataStream(seriesId: string, onData: (pts: any[]) => void) {
  const ctx = useContext(DataContext);
  const onDataRef = useRef(onData);

  // Keep a stable reference to the callback
  useEffect(() => {
    onDataRef.current = onData;
  }, [onData]);

  useEffect(() => {
    if (!ctx) return;

    const unsub = ctx.subscribe(seriesId, (pts) => {
      // Always call the latest callback reference
      onDataRef.current(pts);
    });

    return unsub;
  }, [ctx, seriesId]);
}
