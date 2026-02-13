import { useEffect, useState } from "react";
import { customerAPI } from "@/lib/api";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { AlertTriangle, Clock, Bell } from "lucide-react";
import { format, isToday, isYesterday, parseISO } from "date-fns";

interface Notification {
  notification_id: number;
  title: string;
  message: string;
  type: string;
  is_read: boolean;
  created_at: string;
}

function groupByDate(items: Notification[]) {
  const groups: Record<string, Notification[]> = {};
  items.forEach((n) => {
    const d = n.created_at.split("T")[0];
    if (!groups[d]) groups[d] = [];
    groups[d].push(n);
  });
  return Object.entries(groups).sort(([a], [b]) => b.localeCompare(a));
}

function formatDateLabel(dateStr: string) {
  const d = parseISO(dateStr);
  if (isToday(d)) return "Today";
  if (isYesterday(d)) return "Yesterday";
  return format(d, "MMM d, yyyy");
}

export default function CustomerNotifications() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchAll = async () => {
    try {
      const res = await customerAPI.getNotifications();
      setNotifications(res.data?.notifications || res.data || []);
    } catch {
      toast({ title: "Failed to load notifications", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAll(); }, []);

  const markRead = async (id: number) => {
    try {
      await customerAPI.markNotificationRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.notification_id === id ? { ...n, is_read: true } : n))
      );
    } catch {}
  };

  const alerts = notifications.filter((n) => n.type === "EXPIRED" || n.type === "NEAR_EXPIRY");
  const reminders = notifications.filter((n) => n.type === "REMINDER");

  if (loading) {
    return <div className="flex items-center justify-center pt-20"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>;
  }

  return (
    <div className="mx-auto max-w-md px-4 pt-6 pb-4">
      <h1 className="text-xl font-bold mb-1">Notifications</h1>
      <p className="text-sm text-muted-foreground mb-4">Stay on top of your pantry</p>
      <Tabs defaultValue="alerts">
        <TabsList className="w-full">
          <TabsTrigger value="alerts" className="flex-1 gap-1">
            <AlertTriangle className="h-4 w-4" /> Alerts ({alerts.length})
          </TabsTrigger>
          <TabsTrigger value="reminders" className="flex-1 gap-1">
            <Clock className="h-4 w-4" /> Reminders ({reminders.length})
          </TabsTrigger>
        </TabsList>
        <TabsContent value="alerts" className="mt-4">
          {alerts.length === 0 ? (
            <EmptyState message="No alerts — your pantry looks great! 🌿" />
          ) : (
            <GroupedList items={alerts} onRead={markRead} />
          )}
        </TabsContent>
        <TabsContent value="reminders" className="mt-4">
          {reminders.length === 0 ? (
            <EmptyState message="No reminders yet — set one from My Items! ⏰" />
          ) : (
            <GroupedList items={reminders} onRead={markRead} />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="text-center py-12">
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
        <Bell className="h-6 w-6 text-muted-foreground" />
      </div>
      <p className="text-sm text-muted-foreground">{message}</p>
    </div>
  );
}

function GroupedList({ items, onRead }: { items: Notification[]; onRead: (id: number) => void }) {
  const groups = groupByDate(items);
  return (
    <div className="space-y-5">
      {groups.map(([date, notifs]) => (
        <div key={date}>
          <p className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wide">{formatDateLabel(date)}</p>
          <div className="space-y-2">
            {notifs.map((n) => <NotifCard key={n.notification_id} n={n} onRead={onRead} />)}
          </div>
        </div>
      ))}
    </div>
  );
}

function NotifCard({ n, onRead }: { n: Notification; onRead: (id: number) => void }) {
  const icon = n.type === "REMINDER" ? "🍽️" : n.type === "NEAR_EXPIRY" ? "⏳" : "⚠️";
  return (
    <button
      onClick={() => !n.is_read && onRead(n.notification_id)}
      className={`w-full text-left rounded-xl border p-4 transition-all ${
        n.is_read ? "bg-card opacity-60" : "bg-card shadow-soft"
      }`}
    >
      <div className="flex items-start gap-3">
        <span className="text-xl">{icon}</span>
        <div className="flex-1 min-w-0">
          <p className="font-medium text-sm">{n.title}</p>
          <p className="text-xs text-muted-foreground mt-0.5">{n.message}</p>
          <p className="text-[10px] text-muted-foreground mt-1">
            {format(parseISO(n.created_at), "h:mm a")}
          </p>
        </div>
        {!n.is_read && <span className="mt-1 h-2 w-2 rounded-full bg-primary shrink-0" />}
      </div>
    </button>
  );
}
