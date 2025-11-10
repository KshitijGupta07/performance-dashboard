"use client";

import { useEffect, useRef, useState } from "react";

export default function PerformanceMonitor() {
  const [fps, setFps] = useState(0);
  const [memory, setMemory] = useState<number | null>(null);
  const frameCount = useRef(0);
  const lastTime = useRef(performance.now());

  useEffect(() => {
    let animationFrameId: number;

    const measureFPS = () => {
      frameCount.current++;
      const now = performance.now();

      // Update FPS every 1 second
      if (now - lastTime.current >= 1000) {
        setFps(frameCount.current);
        frameCount.current = 0;
        lastTime.current = now;

        // Optional memory usage (Chrome-only)
        if ((performance as any).memory) {
          const mem = (performance as any).memory.usedJSHeapSize / 1048576;
          setMemory(Math.round(mem * 10) / 10);
        }
      }

      animationFrameId = requestAnimationFrame(measureFPS);
    };

    animationFrameId = requestAnimationFrame(measureFPS);
    return () => cancelAnimationFrame(animationFrameId);
  }, []);

  return (
    <div className="fixed bottom-4 right-4 bg-black/70 text-white text-sm rounded-lg p-3 font-mono shadow-lg">
      <div>⚡ FPS: {fps}</div>
      {memory && <div>🧠 Memory: {memory} MB</div>}
    </div>
  );
}
