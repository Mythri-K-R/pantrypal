import { useNavigate } from "react-router-dom";
import { ShoppingBag, Store, Leaf, ArrowRight } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useEffect } from "react";

export default function Landing() {
  const navigate = useNavigate();
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      navigate(user.role === "RETAILER" ? "/retailer" : "/customer", { replace: true });
    }
  }, [user, navigate]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4">
      <div className="mb-12 text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl gradient-primary">
          <Leaf className="h-8 w-8 text-primary-foreground" />
        </div>
        <h1 className="text-4xl font-bold tracking-tight">PantryPal</h1>
        <p className="mt-2 text-muted-foreground">Smart pantry management — reduce waste, save more.</p>
      </div>

      <div className="grid w-full max-w-md gap-4">
        <button
          onClick={() => navigate("/customer/login")}
          className="group flex items-center gap-4 rounded-xl border bg-card p-5 shadow-soft transition-all hover:shadow-card hover:border-primary/30"
        >
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl gradient-primary">
            <ShoppingBag className="h-6 w-6 text-primary-foreground" />
          </div>
          <div className="flex-1 text-left">
            <h2 className="font-semibold">I'm a Customer</h2>
            <p className="text-sm text-muted-foreground">Track your purchases & never let food expire</p>
          </div>
          <ArrowRight className="h-5 w-5 text-muted-foreground transition-transform group-hover:translate-x-1" />
        </button>

        <button
          onClick={() => navigate("/retailer/login")}
          className="group flex items-center gap-4 rounded-xl border bg-card p-5 shadow-soft transition-all hover:shadow-card hover:border-secondary/30"
        >
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl gradient-warm">
            <Store className="h-6 w-6 text-secondary-foreground" />
          </div>
          <div className="flex-1 text-left">
            <h2 className="font-semibold">I'm a Retailer</h2>
            <p className="text-sm text-muted-foreground">Manage inventory & reduce wastage smartly</p>
          </div>
          <ArrowRight className="h-5 w-5 text-muted-foreground transition-transform group-hover:translate-x-1" />
        </button>
      </div>
    </div>
  );
}
