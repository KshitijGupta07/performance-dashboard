// app/dashboard/layout.tsx
export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        minHeight: "100vh",
        width: "100%",
      }}
    >
      <header
        style={{
          padding: "1rem 2rem",
          borderBottom: "1px solid #222",
          fontSize: "1.2rem",
          fontWeight: 600,
          background: "#111",
        }}
      >
        ⚡ Performance Dashboard
      </header>

      <main style={{ flex: 1, padding: "2rem" }}>{children}</main>

      <footer
        style={{
          textAlign: "center",
          padding: "1rem",
          borderTop: "1px solid #222",
          fontSize: "0.85rem",
          opacity: 0.6,
        }}
      >
        Built with Next.js 14 + TypeScript
      </footer>
    </div>
  );
}
