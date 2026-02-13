import { useState } from "react";
import { customerAPI } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Lock, AlertCircle, CheckCircle, Package } from "lucide-react";

interface ClaimedPurchase {
  sale_id: number;
  claim_code: string;
  store_name: string;
  purchase_date: string;
  items: any[];
  total_price: number;
}

export default function CustomerClaimByCode() {
  const [passcode, setPasscode] = useState("");
  const [loading, setLoading] = useState(false);
  const [claimed, setClaimed] = useState<ClaimedPurchase | null>(null);
  const [error, setError] = useState("");
  const { toast } = useToast();

  const handleClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passcode.trim()) {
      setError("Please enter a passcode");
      return;
    }

    setLoading(true);
    setError("");
    setClaimed(null);

    try {
      const res = await customerAPI.claimByPasscode({ claim_code: passcode.trim() });
      setClaimed(res.data);
      toast({ title: "✅ Purchase claimed successfully!" });
    } catch (err: any) {
      const errorMsg = err.response?.data?.message || "Invalid passcode or purchase not found";
      setError(errorMsg);
      toast({ title: errorMsg, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 lg:p-8 max-w-2xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Claim Your Purchase</h1>
        <p className="text-muted-foreground text-sm">Enter the passcode from your receipt to view and track purchased items</p>
      </div>

      {/* Input Section */}
      {!claimed && (
        <form onSubmit={handleClaim} className="rounded-xl border bg-card p-6 shadow-soft">
          <div className="flex items-center gap-2 mb-4">
            <Lock className="h-5 w-5 text-primary" />
            <Label htmlFor="passcode" className="font-semibold">Enter Passcode</Label>
          </div>

          <div className="space-y-3">
            <Input
              id="passcode"
              type="text"
              placeholder="e.g., ABC123XYZ"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value.toUpperCase())}
              className="text-center text-lg font-mono tracking-widest"
              disabled={loading}
            />
            <p className="text-xs text-muted-foreground text-center">
              ℹ️ You received this passcode when the retailer completed your purchase
            </p>
          </div>

          {error && (
            <div className="flex items-start gap-2 mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
              <AlertCircle className="h-4 w-4 text-red-600 mt-0.5 flex-shrink-0" />
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          <Button type="submit" className="w-full mt-4" disabled={loading}>
            {loading ? "Verifying..." : "🔍 Retrieve Purchase"}
          </Button>
        </form>
      )}

      {/* Success: Show Claimed Purchase */}
      {claimed && (
        <div className="space-y-4">
          <div className="rounded-xl border-2 border-green-500 bg-green-50 p-6">
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              <p className="font-semibold text-green-700">Purchase Claimed Successfully!</p>
            </div>
            <p className="text-xs text-green-600">All items below are now tracked in your account</p>
          </div>

          {/* Purchase Details */}
          <div className="rounded-xl border bg-card p-6 shadow-soft">
            <h2 className="font-semibold mb-4">Purchase Information</h2>
            
            <div className="grid gap-3 mb-4">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Store:</span>
                <span className="font-semibold">{claimed.store_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Date & Time:</span>
                <span className="font-semibold">{new Date(claimed.purchase_date).toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Passcode:</span>
                <span className="font-mono bg-gray-100 px-2 py-1 rounded text-sm">{claimed.claim_code}</span>
              </div>
              <div className="flex justify-between border-t pt-3">
                <span className="font-semibold">Total Amount:</span>
                <span className="text-lg font-bold text-primary">${claimed.total_price?.toFixed(2) || "0.00"}</span>
              </div>
            </div>
          </div>

          {/* Items List */}
          <div className="rounded-xl border bg-card p-6 shadow-soft">
            <div className="flex items-center gap-2 mb-4">
              <Package className="h-5 w-5 text-primary" />
              <h2 className="font-semibold">Items Purchased</h2>
            </div>

            {claimed.items && claimed.items.length > 0 ? (
              <div className="space-y-2">
                {claimed.items.map((item: any, idx: number) => (
                  <div key={idx} className="flex justify-between items-center p-3 bg-muted/30 rounded-lg border">
                    <div>
                      <p className="font-medium">{item.product_name}</p>
                      <p className="text-xs text-muted-foreground">
                        Qty: {item.quantity} × ${item.unit_price?.toFixed(2)} | Exp: {new Date(item.expiry_date).toLocaleDateString()}
                      </p>
                    </div>
                    <span className="font-bold text-primary">${(item.quantity * (item.unit_price || 0)).toFixed(2)}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground">No items in this purchase</p>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2">
            <Button
              onClick={() => {
                setClaimed(null);
                setPasscode("");
              }}
              variant="outline"
              className="flex-1"
            >
              Claim Another Purchase
            </Button>
            <Button className="flex-1">
              📱 Track Expiry & Set Reminders
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
