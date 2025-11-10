export function generateDataBatch(seriesCount = 3, pointsPerSeries = 1000) {
  const now = Date.now();
  const data = [];

  for (let s = 0; s < seriesCount; s++) {
    for (let i = 0; i < pointsPerSeries; i++) {
      data.push({
        id: `s${s}`,
        ts: now + i * 10,
        value: Math.random() * 100,
      });
    }
  }
  return data;
}
