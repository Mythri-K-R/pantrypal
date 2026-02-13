import { useState } from "react";
import { discountAPI } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Percent, ScanLine, AlertCircle, TrendingUp } from "lucide-react";

interface Batch {
  batch_id: number;
  expiry_risk: string;
  quantity_risk: string;
  suggested_discount_percent: number;
  explanation: string;
}

export default function RetailerDiscounts() {
  const [barcode, setBarcode] = useState("");
  const [product, setProduct] = useState<any>(null);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const fetchDiscounts = async () => {
    if (!barcode.trim()) {
      toast({ title: "Please scan or enter barcode", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      const res = await discountAPI.getDiscountsByBarcode(barcode.trim());
      setProduct(res.data.product);
      setBatches(res.data.batches || []);
      
      if (res.data.batches?.length === 0) {
        toast({ title: "No active batches found for this product" });
      } else {
        toast({ title: `Found ${res.data.batches.length} batch(es) for this product` });
      }
    } catch (err: any) {
      toast({ title: err.response?.data?.message || "Product not found", variant: "destructive" });
      setProduct(null);
      setBatches([]);
    } finally {
      setLoading(false);
    }
  };

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case "CRITICAL": return "text-red-600 bg-red-50";
      case "HIGH": return "text-orange-600 bg-orange-50";
      case "MEDIUM": return "text-yellow-600 bg-yellow-50";
      default: return "text-green-600 bg-green-50";
    }
  };

  const getDiscountColor = (discount: number) => {
    if (discount >= 30) return "text-red-600 bg-red-50";
    if (discount >= 15) return "text-orange-600 bg-orange-50";
    if (discount >= 8) return "text-yellow-600 bg-yellow-50";
    return "text-gray-600 bg-gray-50";
  };

  return (
    <div className="p-6 lg:p-8 max-w-3xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Smart Discounts</h1>
        <p className="text-muted-foreground text-sm">Scan barcode to see AI-powered discount suggestions for near-expiry batches • Minimize wastage</p>
      </div>

      {/* Barcode Lookup */}
      <div className="rounded-xl border bg-card p-5 shadow-soft mb-6">
        <Label className="flex items-center gap-2">
          <ScanLine className="h-4 w-4" /> Scan or Enter Barcode
        </Label>
        <div className="flex gap-2 mt-2">
          <Input
            placeholder="Scan barcode or type manually"
            value={barcode}
            onChange={(e) => setBarcode(e.target.value)}
            className="flex-1"
            onKeyDown={(e) => e.key === "Enter" && fetchDiscounts()}
          />
          <Button onClick={fetchDiscounts} disabled={loading}>
            {loading ? "Looking up..." : "Check"}
          </Button>
        </div>
        <p className="text-xs text-muted-foreground mt-2">💡 Tip: Scan product barcode to see all batches and their discount needs</p>
      </div>

      {/* Product Info */}
      {product && (
        <div className="rounded-xl border bg-card p-5 shadow-soft mb-6">
          <h2 className="font-semibold mb-3">Product Found</h2>
          <div className="grid gap-2 text-sm">
            <p><span className="text-muted-foreground">Name:</span> <strong>{product.product_name}</strong></p>
            <p><span className="text-muted-foreground">Brand:</span> {product.brand}</p>
          </div>
        </div>
      )}

      {/* Batches with Discounts */}
      {product && batches.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-primary" />
            <h2 className="font-semibold text-lg">Discount Suggestions ({batches.length} batch{batches.length !== 1 ? "es" : ""})</h2>
          </div>

          {batches.map((batch, idx) => (
            <div key={batch.batch_id} className="rounded-xl border bg-card p-5 shadow-soft">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <p className="text-xs text-muted-foreground">Batch #{batch.batch_id}</p>
                </div>
                <div className={`text-right px-3 py-2 rounded-lg ${getDiscountColor(batch.suggested_discount_percent)}`}>
                  <div className="text-2xl font-bold flex items-center gap-1">
                    {batch.suggested_discount_percent > 0 ? (
                      <>
                        <Percent className="h-5 w-5" />
                        {batch.suggested_discount_percent}
                      </>
                    ) : (
                      <span className="text-sm">No discount needed</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid gap-3">
                <div className="grid grid-cols-2 gap-3">
                  <div className={`px-3 py-2 rounded-lg ${getRiskColor(batch.expiry_risk)}`}>
                    <p className="text-xs font-medium">Expiry Risk</p>
                    <p className="font-bold text-sm">{batch.expiry_risk}</p>
                  </div>
                  <div className={`px-3 py-2 rounded-lg ${getRiskColor(batch.quantity_risk)}`}>
                    <p className="text-xs font-medium">Quantity Risk</p>
                    <p className="font-bold text-sm">{batch.quantity_risk}</p>
                  </div>
                </div>

                <div className="flex items-start gap-2 bg-blue-50 border border-blue-200 rounded-lg p-3">
                  <AlertCircle className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" />
                  <p className="text-sm text-blue-900">{batch.explanation}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {product && batches.length === 0 && (
        <div className="rounded-xl border border-dashed bg-muted/30 p-8 text-center">
          <p className="text-muted-foreground">No batches require attention for this product</p>
          <p className="text-xs text-muted-foreground mt-1">✅ Inventory looks healthy!</p>
        </div>
      )}
    </div>
  );
}
