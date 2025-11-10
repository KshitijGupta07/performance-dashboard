// lib/canvasUtils.ts
export function devicePixelRatioToSize(width: number, height: number) {
  const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
  return { width: Math.round(width * dpr), height: Math.round(height * dpr), dpr };
}
