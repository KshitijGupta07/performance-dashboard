"use client";

import React, { useEffect, useRef, useState } from "react";
import { useDataStream } from "@/hooks/useDataStream";

interface LineChartProps {
  seriesId: string;
}

const MAX_POINTS = 500; // display last N points
const WIDTH = 800;
const HEIGHT = 250;

export default function LineChart({ seriesId }: LineChartProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [points, setPoints] = useState<{ time: number; value: number }[]>([]);

  // subscribe to real-time data
  useDataStream(seriesId, (pts) => {
    setPoints([...pts]); // we store latest 500 points
  });

  // draw loop — runs at 60fps
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let frameId: number;

    const render = () => {
      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      if (points.length > 1) {
        // find y range
        const values = points.map((p) => p.value);
        const min = Math.min(...values);
        const max = Math.max(...values);

        // scale functions
        const scaleX = (i: number) => (i / (MAX_POINTS - 1)) * WIDTH;
        const scaleY = (v: number) =>
          HEIGHT - ((v - min) / (max - min)) * HEIGHT;

        // draw line
        ctx.beginPath();
        ctx.moveTo(scaleX(0), scaleY(points[0].value));
        for (let i = 1; i < points.length; i++) {
          ctx.lineTo(scaleX(i), scaleY(points[i].value));
        }
        ctx.strokeStyle = "#00c853"; // green accent
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // next frame
      frameId = requestAnimationFrame(render);
    };

    render();

    return () => cancelAnimationFrame(frameId);
  }, [points]);

  return (
    <div style={{ margin: "20px 0" }}>
      <h3>{seriesId.toUpperCase()}</h3>
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        style={{
          border: "1px solid #333",
          borderRadius: 8,
          backgroundColor: "#0a0a0a",
        }}
      />
    </div>
  );
}
