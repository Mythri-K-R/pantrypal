import { useEffect, useState } from "react";
import { customerAPI } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

interface ItemRow {
  customer_item_id: number;
  sale_id?: number;
  sale_passcode?: string;
  sale_total?: number;
  product_id: number;
  product_name?: string;
  expiry_date: string;
  status: string;
  purchase_date: string;
}

export default function CustomerPurchases() {
  const [rows, setRows] = useState<ItemRow[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => { fetchPurchases(); }, []);

  const fetchPurchases = async () => {
    try {
      const res = await customerAPI.getItems();
      const data: ItemRow[] = res.data?.items || res.data || [];
      setRows(data);
    } catch (err) {
      toast({ title: 'Failed to load purchases', variant: 'destructive' });
    } finally { setLoading(false); }
  };

  // Group items by sale_id (or by purchase_date if no sale_id)
  const groups = rows.reduce((acc: Record<string, ItemRow[]>, row) => {
    const key = row.sale_id ? `sale:${row.sale_id}` : `date:${row.purchase_date}`;
    (acc[key] ||= []).push(row);
    return acc;
  }, {} as Record<string, ItemRow[]>);

  if (loading) return <div className="p-6">Loading...</div>;

  const groupKeys = Object.keys(groups);

  if (!groupKeys.length) return (
    <div className="p-6">
      <h1 className="text-xl font-bold mb-2">My Purchases</h1>
      <p className="text-sm text-muted-foreground">No purchases yet — claim a sale to see history.</p>
    </div>
  );

  return (
    <div className="p-6 max-w-3xl">
      <h1 className="text-xl font-bold mb-4">My Purchases</h1>
      <div className="space-y-4">
        {groupKeys.map((gk) => {
          const group = groups[gk];
          const sample = group[0];
          return (
            <div key={gk} className="rounded-lg border bg-card p-4">
              <div className="flex justify-between items-center mb-2">
                <div>
                  <div className="font-semibold">{sample.sale_passcode ? `Order ${sample.sale_id}` : `Purchase on ${new Date(sample.purchase_date).toLocaleDateString()}`}</div>
                  <div className="text-xs text-muted-foreground">{sample.sale_passcode ? `Passcode: ${sample.sale_passcode}` : ''}</div>
                </div>
                <div className="text-right">
                  <div className="font-bold">${Number(sample.sale_total || group.reduce((s, r) => s + 0, 0)).toFixed(2)}</div>
                  <div className="text-xs text-muted-foreground">{new Date(sample.purchase_date).toLocaleString()}</div>
                </div>
              </div>
              <div className="space-y-2">
                {group.map((it) => (
                  <div key={it.customer_item_id} className="flex justify-between bg-white p-2 rounded">
                    <div>{it.product_name || `Product ${it.product_id}`}</div>
                    <div className="text-xs text-muted-foreground">Exp: {new Date(it.expiry_date).toLocaleDateString()}</div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
