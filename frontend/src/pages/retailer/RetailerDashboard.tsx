import { Package, AlertTriangle, TrendingUp, ShoppingCart, Leaf } from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";

const CHART_COLORS = {
  safe: "hsl(130, 50%, 30%)",
  nearExpiry: "hsl(43, 100%, 50%)",
  expired: "hsl(0, 72%, 51%)",
};

const pieData = [
  { name: "Safe Stock", value: 0, color: CHART_COLORS.safe },
  { name: "Near Expiry", value: 0, color: CHART_COLORS.nearExpiry },
  { name: "Expired", value: 0, color: CHART_COLORS.expired },
];

const barData = [
  { name: "Mon", sold: 0, remaining: 0 },
  { name: "Tue", sold: 0, remaining: 0 },
  { name: "Wed", sold: 0, remaining: 0 },
  { name: "Thu", sold: 0, remaining: 0 },
  { name: "Fri", sold: 0, remaining: 0 },
];

export default function RetailerDashboard() {
  return (
    <div className="p-6 lg:p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground text-sm">Overview of your inventory health</p>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
        <StatCard icon={Package} label="Total Products" value="—" color="primary" />
        <StatCard icon={AlertTriangle} label="Near Expiry" value="—" color="warning" hint="Sell these first to avoid losses 📦" />
        <StatCard icon={ShoppingCart} label="Sales Today" value="—" color="accent" />
        <StatCard icon={TrendingUp} label="Items Sold" value="—" color="info" />
      </div>

      {/* Sell-First Suggestions */}
      <div className="rounded-xl border-2 border-warning/30 bg-warning/5 p-5 shadow-soft mb-8">
        <div className="flex items-center gap-2 mb-3">
          <AlertTriangle className="h-5 w-5 text-warning" />
          <h2 className="font-semibold">🔥 Sell-First Suggestions</h2>
        </div>
        <div className="space-y-2">
          <div className="flex items-start gap-3 rounded-lg bg-card border p-3">
            <span className="text-lg">📦</span>
            <div>
              <p className="text-sm font-medium">FEFO Batches</p>
              <p className="text-xs text-muted-foreground">Sell these batches first — they expire soonest. Check the Products page for details.</p>
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-lg bg-card border p-3">
            <span className="text-lg">💡</span>
            <div>
              <p className="text-sm font-medium">Smart Discounts</p>
              <p className="text-xs text-muted-foreground">A small discount on near-expiry items can save wastage. Check the Discounts page!</p>
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-lg bg-card border p-3">
            <span className="text-lg">⚡</span>
            <div>
              <p className="text-sm font-medium">These items need attention soon</p>
              <p className="text-xs text-muted-foreground">Review your near-expiry stock and consider bundling or promotional pricing.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2 mb-8">
        {/* Inventory Health Pie */}
        <div className="rounded-xl border bg-card p-5 shadow-soft">
          <h2 className="font-semibold mb-1">Inventory Health</h2>
          <p className="text-xs text-muted-foreground mb-4">Near expiry vs safe stock</p>
          <div className="h-48 flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={4} dataKey="value">
                  {pieData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-4 mt-2">
            {pieData.map((d) => (
              <div key={d.name} className="flex items-center gap-1.5 text-xs">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: d.color }} />
                {d.name}
              </div>
            ))}
          </div>
          <p className="text-xs text-center text-muted-foreground mt-3">Data will populate once you add inventory</p>
        </div>

        {/* Sold vs Remaining Bar */}
        <div className="rounded-xl border bg-card p-5 shadow-soft">
          <h2 className="font-semibold mb-1">Sales Overview</h2>
          <p className="text-xs text-muted-foreground mb-4">Sold vs remaining stock</p>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(140 15% 89%)" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="sold" fill={CHART_COLORS.safe} radius={[4, 4, 0, 0]} />
                <Bar dataKey="remaining" fill={CHART_COLORS.nearExpiry} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="text-xs text-center text-muted-foreground mt-3">Charts update as sales are recorded</p>
        </div>
      </div>

      {/* Expiry & Quantity Risk */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border bg-card p-5 shadow-soft">
          <div className="flex items-center gap-2 mb-2">
            <div className="h-2 w-2 rounded-full bg-destructive" />
            <h3 className="font-semibold text-sm">Expiry Risk</h3>
          </div>
          <p className="text-xs text-muted-foreground">Items expiring within the next 7 days will be flagged here.</p>
          <p className="text-2xl font-bold mt-2">—</p>
        </div>
        <div className="rounded-xl border bg-card p-5 shadow-soft">
          <div className="flex items-center gap-2 mb-2">
            <div className="h-2 w-2 rounded-full bg-warning" />
            <h3 className="font-semibold text-sm">Low Quantity</h3>
          </div>
          <p className="text-xs text-muted-foreground">Batches with fewer than 5 units remaining.</p>
          <p className="text-2xl font-bold mt-2">—</p>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, color, hint }: {
  icon: any; label: string; value: string; color: string; hint?: string;
}) {
  const colorMap: Record<string, string> = {
    primary: "text-primary",
    warning: "text-warning",
    accent: "text-accent",
    info: "text-info",
  };
  return (
    <div className="rounded-xl border bg-card p-5 shadow-soft transition-all hover:shadow-card">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
        <Icon className={`h-4 w-4 ${colorMap[color] || "text-primary"}`} />
      </div>
      <p className="text-2xl font-bold">{value}</p>
      {hint && <p className="text-xs text-muted-foreground mt-1">{hint}</p>}
    </div>
  );
}
