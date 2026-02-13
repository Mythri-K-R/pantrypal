import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import {
  LayoutDashboard,
  Package,
  PlusCircle,
  ShoppingCart,
  Percent,
  LogOut,
  Leaf,
  Menu,
} from "lucide-react";
import { useState } from "react";

const navItems = [
  { path: "/retailer", icon: LayoutDashboard, label: "Dashboard" },
  { path: "/retailer/products", icon: Package, label: "Products" },
  { path: "/retailer/add-stock", icon: PlusCircle, label: "Add Stock" },
  { path: "/retailer/sales", icon: ShoppingCart, label: "Sales" },
  { path: "/retailer/discounts", icon: Percent, label: "Discounts" },
];

export default function RetailerLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [collapsed, setCollapsed] = useState(false);

  const handleLogout = () => {
    logout();
    navigate("/", { replace: true });
  };

  return (
    <div className="flex min-h-screen w-full">
      {/* Sidebar */}
      <aside
        className={`sticky top-0 flex h-screen flex-col border-r bg-sidebar transition-all duration-200 ${
          collapsed ? "w-16" : "w-60"
        }`}
      >
        <div className="flex items-center gap-2 border-b p-4">
          <button onClick={() => setCollapsed(!collapsed)} className="rounded-lg p-1 hover:bg-sidebar-accent">
            <Menu className="h-5 w-5 text-sidebar-foreground" />
          </button>
          {!collapsed && (
            <div className="flex items-center gap-2">
              <Leaf className="h-5 w-5 text-primary" />
              <span className="font-bold text-sm">PantryPal</span>
            </div>
          )}
        </div>

        <nav className="flex-1 space-y-1 p-2">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
                  isActive
                    ? "bg-sidebar-accent text-sidebar-primary font-medium"
                    : "text-sidebar-foreground hover:bg-sidebar-accent/50"
                }`}
              >
                <item.icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span>{item.label}</span>}
              </button>
            );
          })}
        </nav>

        <div className="border-t p-3">
          {!collapsed && (
            <p className="mb-2 truncate text-xs text-muted-foreground px-2">📞 {user?.phone}</p>
          )}
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-destructive hover:bg-destructive/10 transition-colors"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
}
