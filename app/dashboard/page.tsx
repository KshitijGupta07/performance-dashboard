import DataProvider  from "@/components/providers/DataProvider";
import LineChart from "@/components/charts/LineChart";

export default function DashboardPage() {
  return (
    <DataProvider>
      <main style={{ padding: 20 }}>
        <h1>📊 Real-Time System Dashboard</h1>
        <LineChart seriesId="s0" />
        <LineChart seriesId="s1" />
        <LineChart seriesId="s2" />
      </main>
    </DataProvider>
  );
}
