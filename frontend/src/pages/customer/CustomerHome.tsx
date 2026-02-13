import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { customerAPI } from "@/lib/api";
import { Leaf, Ticket, ArrowRight, Package, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";

export default function CustomerHome() {
  const { user } = useAuth();
  const [claimCode, setClaimCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState({ active: 0, nearExpiry: 0 });
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    customerAPI.getItems().then((res) => {
      const items = res.data?.items || res.data || [];
      setStats({
        active: items.filter((i: any) => i.status === "ACTIVE" || i.status === "NEAR_EXPIRY").length,
        nearExpiry: items.filter((i: any) => i.status === "NEAR_EXPIRY").length,
      });
    }).catch(() => {});
  }, []);

  const handleClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!claimCode.trim()) {
      toast({ title: "Please enter a claim code", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      await customerAPI.claimPurchase({ claim_code: claimCode.trim() });
      toast({ title: "Purchase claimed successfully! 🎉" });
      setClaimCode("");
      navigate("/customer/items");
    } catch (err: any) {
      toast({ title: err.response?.data?.message || "Invalid claim code", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 pt-8 pb-4">
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-1">
          <Leaf className="h-5 w-5 text-primary" />
          <span className="text-sm font-medium text-primary">PantryPal</span>
        </div>
        <h1 className="text-2xl font-bold">Hello there! 👋</h1>
        <p className="text-muted-foreground text-sm">Track your purchases and never waste food again.</p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 gap-3 mb-6">
        <div className="rounded-xl border bg-card p-4 shadow-soft">
          <div className="flex items-center gap-2 mb-1">
            <Package className="h-4 w-4 text-primary" />
            <span className="text-xs text-muted-foreground">Active Items</span>
          </div>
          <p className="text-2xl font-bold">{stats.active}</p>
        </div>
        <div className="rounded-xl border bg-card p-4 shadow-soft">
          <div className="flex items-center gap-2 mb-1">
            <AlertTriangle className="h-4 w-4 text-warning" />
            <span className="text-xs text-muted-foreground">Near Expiry</span>
          </div>
          <p className="text-2xl font-bold">{stats.nearExpiry}</p>
        </div>
      </div>

      {/* Claim Section */}
      <div className="rounded-xl border bg-card p-5 shadow-soft mb-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg gradient-primary">
            <Ticket className="h-5 w-5 text-primary-foreground" />
          </div>
          <div>
            <h2 className="font-semibold">Claim a Purchase</h2>
            <p className="text-xs text-muted-foreground">Enter the code from your receipt</p>
          </div>
        </div>
        <form onSubmit={handleClaim} className="flex gap-2">
          <Input
            placeholder="Enter claim code"
            value={claimCode}
            onChange={(e) => setClaimCode(e.target.value)}
            className="flex-1"
          />
          <Button type="submit" disabled={loading} size="sm">
            {loading ? "..." : "Claim"}
          </Button>
        </form>
      </div>

      {/* Quick Actions */}
      <div className="space-y-3">
        <h3 className="text-sm font-medium text-muted-foreground">Quick Actions</h3>
        <button
          onClick={() => navigate("/customer/items")}
          className="group flex w-full items-center gap-3 rounded-xl border bg-card p-4 shadow-soft transition-all hover:shadow-card"
        >
          <span className="text-2xl">📦</span>
          <div className="flex-1 text-left">
            <p className="font-medium">My Items</p>
            <p className="text-xs text-muted-foreground">View all your purchased items</p>
          </div>
          <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:translate-x-1 transition-transform" />
        </button>
        <button
          onClick={() => navigate("/customer/notifications")}
          className="group flex w-full items-center gap-3 rounded-xl border bg-card p-4 shadow-soft transition-all hover:shadow-card"
        >
          <span className="text-2xl">🔔</span>
          <div className="flex-1 text-left">
            <p className="font-medium">Notifications</p>
            <p className="text-xs text-muted-foreground">Check alerts & reminders</p>
          </div>
          <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:translate-x-1 transition-transform" />
        </button>
      </div>
    </div>
  );
}
