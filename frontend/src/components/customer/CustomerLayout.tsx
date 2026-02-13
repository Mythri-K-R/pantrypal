import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { Home, Package, Bell, User } from "lucide-react";
import { customerAPI } from "@/lib/api";
import { useEffect, useState } from "react";

const navItems = [
  { path: "/customer", icon: Home, label: "Home" },
  { path: "/customer/items", icon: Package, label: "My Items" },
  { path: "/customer/notifications", icon: Bell, label: "Alerts" },
  { path: "/customer/profile", icon: User, label: "Profile" },
];

export default function CustomerLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    customerAPI.getNotifications().then((res) => {
      const unread = (res.data?.notifications || res.data || []).filter((n: any) => !n.is_read).length;
      setUnreadCount(unread);
    }).catch(() => {});
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <main className="flex-1 pb-20">
        <Outlet />
      </main>
      <nav className="fixed bottom-0 left-0 right-0 z-50 border-t bg-card shadow-soft">
        <div className="mx-auto flex max-w-md items-center justify-around py-2">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={`relative flex flex-col items-center gap-0.5 px-3 py-1.5 text-xs transition-colors ${
                  isActive ? "text-primary font-semibold" : "text-muted-foreground"
                }`}
              >
                <item.icon className="h-5 w-5" />
                {item.label === "Alerts" && unreadCount > 0 && (
                  <span className="absolute -top-0.5 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-destructive-foreground">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
