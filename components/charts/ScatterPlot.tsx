// components/charts/ScatterPlot.tsx
"use client";
import React, { useEffect, useRef, useCallback } from "react";
import { useDataStream } from "@/hooks/useDataStream";
import { devicePixelRatioToSize } from "@/lib/canvasUtils";

type PackedPoint = {
  x: number;
  y: number;
  size: number;
  r: number;
  g: number;
  b: number;
};

export default function ScatterPlot({
  seriesId,
  pointLimit = 10000,
  width = 800,
  height = 400,
}: {
  seriesId: string;
  pointLimit?: number;
  width?: number;
  height?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const workerRef = useRef<Worker | null>(null);
  const pendingPointsRef = useRef<PackedPoint[]>([]);
  const rafRef = useRef<number | null>(null);

  // callback invoked by DataProvider on new batches
  const onBatch = useCallback((batch: any[]) => {
    // pack incoming DataPoint[] into PackedPoint[] quickly
    // batch may contain many points for one series
    const arr = pendingPointsRef.current;
    for (let i = 0; i < batch.length; i++) {
      if (arr.length >= pointLimit) {
        // simple ring behavior: overwrite oldest entries (shift) - cheaper to keep pushing and slice later
        arr.shift();
      }
      // compute x/y for scatter - simple mapping example
      const p = batch[i];
      const px = (Math.random() * width) | 0; // replace with proper x mapping if provided
      const py = (Math.random() * height) | 0;
      arr.push({
        x: px,
        y: py,
        size: 2 + Math.random() * 3,
        r: Math.random(),
        g: Math.random(),
        b: Math.random(),
      });
    }
  }, [pointLimit, width, height]);

  useDataStream(seriesId, onBatch);

  useEffect(() => {
    const canvas = canvasRef.current!;
    if (!canvas) return;

    // ensure canvas looks crisp on HiDPI
    const dpr = window.devicePixelRatio || 1;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);

    // create worker from public path
    const worker = new Worker("/workers/scatter.worker.js");
    workerRef.current = worker;

    // transfer OffscreenCanvas
    let offscreen: OffscreenCanvas | null = null;
    try {
      offscreen = (canvas as any).transferControlToOffscreen();
    } catch (e) {
      console.warn("OffscreenCanvas not supported, will render on main thread fallback.");
    }

    if (offscreen) {
      worker.postMessage(
        { type: "init", canvas: offscreen, width: canvas.width, height: canvas.height },
        [offscreen]
      );
    } else {
      // Fallback: if OffscreenCanvas not available, create a small in-main-thread renderer later
      console.error("OffscreenCanvas not available in this browser — fallback not implemented here.");
    }

    worker.onmessage = (e) => {
      // handle ready / errors
      if (e.data && e.data.type === "error") {
        console.error("Worker error:", e.data.message);
      }
    };

    // frame loop: send packed binary frame to worker at animation frame
    function postFrame() {
      const pts = pendingPointsRef.current;
      const count = pts.length;
      if (count > 0 && workerRef.current) {
        const floatsPerPoint = 6; // x,y,size,r,g,b
        const buf = new Float32Array(count * floatsPerPoint);
        let idx = 0;
        for (let i = 0; i < count; i++) {
          const p = pts[i];
          buf[idx++] = p.x;
          buf[idx++] = p.y;
          buf[idx++] = p.size;
          buf[idx++] = p.r;
          buf[idx++] = p.g;
          buf[idx++] = p.b;
        }
        // transfer buffer to worker (zero-copy if SharedArrayBuffer is used; here we transfer ArrayBuffer)
        const ab = buf.buffer;
        try {
          workerRef.current!.postMessage({ type: "frame", buffer: ab }, [ab]);
        } catch (e) {
          // if transfer fails, fallback to non-transfer post
          workerRef.current!.postMessage({ type: "frame", buffer: ab });
        }
        // after transferring, pendingPointsRef stays but worker now owns the transferred buffer copy
      }
      rafRef.current = requestAnimationFrame(postFrame);
    }
    rafRef.current = requestAnimationFrame(postFrame);

    // handle resize
    const resizeObserver = new ResizeObserver(() => {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const w = Math.round(rect.width * dpr);
      const h = Math.round(rect.height * dpr);
      workerRef.current?.postMessage({ type: "resize", width: w, height: h });
    });
    resizeObserver.observe(canvas);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      workerRef.current?.postMessage({ type: "terminate" });
      workerRef.current?.terminate();
      resizeObserver.disconnect();
    };
  }, [width, height]);

  return (
    <div style={{ width, height, border: "1px solid #eee", position: "relative" }}>
      <canvas ref={canvasRef} />
      <div style={{ position: "absolute", left: 8, top: 8, fontSize: 12, color: "#222" }}>
        Scatter: {seriesId}
      </div>
    </div>
  );
}
