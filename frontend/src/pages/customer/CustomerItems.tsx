import { useEffect, useState } from "react";
import { customerAPI } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Check, Clock, AlertTriangle, XCircle, Calendar, Leaf } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface CustomerItem {
  customer_item_id: number;
  product_name?: string;
  product_id: number;
  expiry_date: string;
  status: string;
  reminder_at: string | null;
  reminder_enabled: boolean;
}

const statusConfig: Record<string, { label: string; icon: any; className: string }> = {
  ACTIVE: { label: "Active", icon: Check, className: "bg-success/10 text-success border-success/20" },
  NEAR_EXPIRY: { label: "Expiring Soon", icon: AlertTriangle, className: "bg-warning/10 text-warning border-warning/20" },
  EXPIRED: { label: "Expired", icon: XCircle, className: "bg-destructive/10 text-destructive border-destructive/20" },
  USED: { label: "Used", icon: Check, className: "bg-muted text-muted-foreground border-muted" },
};

export default function CustomerItems() {
  const [items, setItems] = useState<CustomerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchItems = async () => {
    try {
      const res = await customerAPI.getItems();
      setItems(res.data?.items || res.data || []);
    } catch {
      toast({ title: "Failed to load items", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchItems(); }, []);

  const markUsed = async (id: number) => {
    try {
      await customerAPI.markUsed(id);
      toast({ title: "Item marked as used! 🎉" });
      fetchItems();
    } catch (err: any) {
      toast({ title: err.response?.data?.message || "Failed to update", variant: "destructive" });
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center pt-20"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>;
  }

  return (
    <div className="mx-auto max-w-md px-4 pt-6 pb-4">
      <h1 className="text-xl font-bold mb-1">My Items</h1>
      <p className="text-sm text-muted-foreground mb-4">Track your purchased products</p>
      {items.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-muted">
            <Leaf className="h-7 w-7 text-muted-foreground" />
          </div>
          <p className="font-medium">No items yet</p>
          <p className="text-sm mt-1">Claim a purchase from your home screen to start tracking!</p>
          <p className="text-xs mt-3 text-primary">🌿 Every item tracked helps reduce food waste</p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const config = statusConfig[item.status] || statusConfig.ACTIVE;
            const Icon = config.icon;
            const daysLeft = Math.ceil((new Date(item.expiry_date).getTime() - Date.now()) / 86400000);
            return (
              <div key={item.customer_item_id} className="rounded-xl border bg-card p-4 shadow-soft transition-all hover:shadow-card">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <p className="font-semibold">{item.product_name || `Product #${item.product_id}`}</p>
                    <p className="text-xs text-muted-foreground">
                      Expires: {new Date(item.expiry_date).toLocaleDateString()}
                      {item.status === "ACTIVE" && daysLeft > 0 && (
                        <span className="ml-1 text-primary">({daysLeft} days left)</span>
                      )}
                    </p>
                  </div>
                  <Badge variant="outline" className={config.className}>
                    <Icon className="h-3 w-3 mr-1" /> {config.label}
                  </Badge>
                </div>
                {item.reminder_at && (
                  <p className="text-xs text-muted-foreground flex items-center gap-1 mb-2">
                    <Clock className="h-3 w-3" /> Reminder: {new Date(item.reminder_at).toLocaleString()}
                  </p>
                )}
                {(item.status === "ACTIVE" || item.status === "NEAR_EXPIRY") && (
                  <div className="flex gap-2 mt-2">
                    <Button size="sm" variant="outline" onClick={() => markUsed(item.customer_item_id)}>
                      <Check className="h-3 w-3 mr-1" /> Mark as Used
                    </Button>
                    <ReminderDialog item={item} onUpdate={fetchItems} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function ReminderDialog({ item, onUpdate }: { item: CustomerItem; onUpdate: () => void }) {
  const [date, setDate] = useState(item.reminder_at ? item.reminder_at.split("T")[0] : "");
  const [time, setTime] = useState(item.reminder_at ? item.reminder_at.split("T")[1]?.slice(0, 5) || "06:00" : "06:00");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleSave = async () => {
    if (!date) {
      toast({ title: "Please select a date", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      const reminder_at = `${date}T${time || "06:00"}:00`;
      await customerAPI.setReminder(item.customer_item_id, { reminder_at, reminder_enabled: true });
      toast({ title: "Reminder set! ⏰" });
      setOpen(false);
      onUpdate();
    } catch (err: any) {
      toast({ title: err.response?.data?.message || "Failed to set reminder", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <Calendar className="h-3 w-3 mr-1" /> {item.reminder_at ? "Edit Reminder" : "Set Reminder"}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-xs">
        <DialogHeader>
          <DialogTitle>{item.reminder_at ? "Edit Reminder" : "Set Reminder"}</DialogTitle>
        </DialogHeader>
        <p className="text-xs text-muted-foreground">Set a reminder so you don't forget to use this item 🍽️</p>
        <div className="space-y-3 mt-2">
          <div>
            <Label>Date (required)</Label>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Time (optional, default 6:00 AM)</Label>
            <Input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="mt-1" />
          </div>
          <Button onClick={handleSave} className="w-full" disabled={loading}>
            {loading ? "Saving..." : "Save Reminder"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
