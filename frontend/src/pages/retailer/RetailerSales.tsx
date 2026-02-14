import { useState, useEffect } from "react";
import { salesAPI, productAPI } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { ShoppingCart, Plus, Trash2, Copy, ScanLine, ChevronDown, ChevronRight, Calendar, DollarSign } from "lucide-react";

interface CartItem {
  barcode: string;
  quantity: string;
}

interface PastSale {
  sale_id: number;
  claim_code: string;
  created_at: string;
  items: any[];
  total_price: number;
}

export default function RetailerSales() {
  // Cart state (current sale)
  const [items, setItems] = useState<CartItem[]>([{ barcode: "", quantity: "" }]);
  const [loading, setLoading] = useState(false);
  const [claimCode, setClaimCode] = useState<string | null>(null);
  const [billTotal, setBillTotal] = useState(0);

  // Purchase history state
  const [pastSales, setPastSales] = useState<PastSale[]>([]);
  const [expandedSaleId, setExpandedSaleId] = useState<number | null>(null);

  const { toast } = useToast();

  // Load past sales on component mount
  useEffect(() => {
    loadPastSales();
  }, []);

  const loadPastSales = async () => {
    try {
      const res = await salesAPI.getHistory();
      const rows = res.data?.sales || [];
      const mapped: PastSale[] = rows.map((s: any) => ({
        sale_id: s.sale_id,
        claim_code: s.passcode || s.claim_code || s.claimCode,
        created_at: s.created_at,
        items: s.items || [],
        total_price: Number(s.total_price || 0)
      }));
      setPastSales(mapped);
    } catch (err: any) {
      // show toast on failure
      toast({ title: 'Failed to load past sales', variant: 'destructive' });
    }
  };

  const addItem = () => setItems([...items, { barcode: "", quantity: "" }]);
  const removeItem = (i: number) => setItems(items.filter((_, idx) => idx !== i));
  const updateItem = (i: number, field: keyof CartItem, value: string) => {
    const updated = [...items];
    updated[i] = { ...updated[i], [field]: value };
    setItems(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = items.map((it) => ({
      barcode: it.barcode.trim(),
      quantity: parseInt(it.quantity),
    }));
    if (parsed.some((it) => !it.barcode || isNaN(it.quantity) || it.quantity <= 0)) {
      toast({ title: "Please fill all items with valid barcodes and quantities", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      const res = await salesAPI.createSale({ items: parsed });
      const code = res.data?.passcode || res.data?.claim_code || res.data?.sale?.passcode || res.data?.sale?.claim_code;
      setClaimCode(code || "Generated");
      toast({ title: "Sale created! Passcode generated 🎉" });
      setItems([{ barcode: "", quantity: "" }]);
      setBillTotal(0);
      // Reload purchase history
      loadPastSales();
    } catch (err: any) {
      toast({ title: err.response?.data?.message || "Failed to create sale", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const copyCode = () => {
    if (claimCode) {
      navigator.clipboard.writeText(claimCode);
      toast({ title: "Passcode copied to clipboard!" });
    }
  };

  return (
    <div className="p-6 lg:p-8 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Retail Sales & Billing</h1>
        <p className="text-muted-foreground text-sm">Create sales, generate passcode, and view purchase history</p>
      </div>

      {/* ===== SECTION 1: CREATE NEW SALE (CART) ===== */}
      <div className="mb-10">
        <div className="flex items-center gap-2 mb-4">
          <ShoppingCart className="h-6 w-6 text-primary" />
          <h2 className="text-lg font-bold">Create Sale (Customer Checkout)</h2>
        </div>

        {claimCode && (
          <div className="rounded-xl border-2 border-green-500 bg-green-50 p-6 mb-6 text-center">
            <p className="text-sm font-medium text-green-700 mb-2">✅ Sale Created Successfully!</p>
            <div className="bg-white rounded-lg p-4 mb-3 inline-block">
              <p className="text-xs text-gray-600 mb-1">Passcode (share with customer)</p>
              <div className="flex items-center justify-center gap-3">
                <span className="text-3xl font-bold font-mono tracking-widest text-green-700">{claimCode}</span>
                <button type="button" onClick={copyCode} className="rounded-lg p-2 hover:bg-green-100" title="Copy passcode to clipboard">
                  <Copy className="h-5 w-5 text-green-700" />
                </button>
              </div>
            </div>
            <p className="text-xs text-green-700 mt-3">Customer enters this passcode in their app to see all items purchased, store details, and dates</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="rounded-xl border bg-card p-6 shadow-soft">
          <div className="mb-4">
            <h3 className="font-semibold mb-3">Items Purchased</h3>

            <div className="space-y-3">
              {items.map((item, i) => (
                <div key={i} className="flex items-end gap-2 bg-gray-50 p-3 rounded-lg">
                  <div className="flex-1">
                    <Label className="text-xs">Barcode</Label>
                    <div className="relative mt-1">
                      <ScanLine className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        placeholder="Scan or type barcode"
                        value={item.barcode}
                        onChange={(e) => updateItem(i, "barcode", e.target.value)}
                        className="pl-10"
                      />
                    </div>
                  </div>
                  <div className="w-24">
                    <Label className="text-xs">Qty</Label>
                    <Input
                      type="number"
                      min="1"
                      placeholder="1"
                      value={item.quantity}
                      onChange={(e) => updateItem(i, "quantity", e.target.value)}
                      className="mt-1"
                    />
                  </div>
                  {items.length > 1 && (
                    <Button type="button" variant="ghost" size="icon" onClick={() => removeItem(i)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  )}
                </div>
              ))}
            </div>

            <Button type="button" variant="outline" size="sm" onClick={addItem} className="mt-3">
              <Plus className="h-3 w-3 mr-1" /> Add More Items
            </Button>
          </div>

          <div className="border-t pt-4 mt-4">
            <div className="flex justify-between items-center mb-4 p-3 bg-blue-50 rounded-lg">
              <span className="font-semibold">Bill Total:</span>
              <span className="text-2xl font-bold text-primary">
                <DollarSign className="h-5 w-5 inline" /> {billTotal.toFixed(2)}
              </span>
            </div>
          </div>

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Processing..." : "💳 Complete Sale & Generate Passcode"}
          </Button>
        </form>
      </div>

      {/* ===== SECTION 2: PURCHASE HISTORY ===== */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <Calendar className="h-6 w-6 text-secondary" />
          <h2 className="text-lg font-bold">Purchase History</h2>
        </div>

        {pastSales.length === 0 ? (
          <div className="rounded-xl border border-dashed bg-muted/30 p-8 text-center">
            <p className="text-muted-foreground">No past sales yet</p>
          </div>
        ) : (
          <div className="space-y-2">
            {pastSales.map((sale) => (
              <div key={sale.sale_id} className="rounded-xl border bg-card shadow-soft overflow-hidden">
                <button
                  onClick={() => setExpandedSaleId(expandedSaleId === sale.sale_id ? null : sale.sale_id)}
                  className="w-full p-4 flex items-center justify-between hover:bg-muted/50 transition"
                >
                  <div className="flex items-center gap-4 text-left flex-1">
                    <div>
                      <p className="font-semibold">Sale #{sale.sale_id}</p>
                      <p className="text-xs text-muted-foreground">{new Date(sale.created_at).toLocaleString()}</p>
                    </div>
                    <div className="ml-auto text-right">
                      <p className="font-bold text-primary">${sale.total_price?.toFixed(2) || "0.00"}</p>
                      <p className="text-xs bg-gray-100 px-2 py-1 rounded font-mono">{sale.claim_code}</p>
                    </div>
                  </div>
                  {expandedSaleId === sale.sale_id ? (
                    <ChevronDown className="h-4 w-4 ml-2 flex-shrink-0" />
                  ) : (
                    <ChevronRight className="h-4 w-4 ml-2 flex-shrink-0" />
                  )}
                </button>

                {/* Expanded: Show items in sale */}
                {expandedSaleId === sale.sale_id && (
                  <div className="border-t bg-muted/20 p-4">
                    <h4 className="font-semibold mb-3">Items in this sale:</h4>
                    <div className="space-y-2">
                      {sale.items?.length > 0 ? (
                        sale.items.map((item: any, idx: number) => (
                          <div key={idx} className="flex justify-between text-sm bg-white p-2 rounded border">
                            <span>{item.product_name || `Barcode: ${item.barcode}`}</span>
                            <span className="text-right">
                              {item.quantity} × ${item.unit_price?.toFixed(2) || "N/A"}
                            </span>
                          </div>
                        ))
                      ) : (
                        <p className="text-xs text-muted-foreground">No items recorded</p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
