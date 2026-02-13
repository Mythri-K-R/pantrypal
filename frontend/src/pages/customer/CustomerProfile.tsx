import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { LogOut, Phone, Leaf } from "lucide-react";

export default function CustomerProfile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/", { replace: true });
  };

  return (
    <div className="mx-auto max-w-md px-4 pt-8">
      <h1 className="text-xl font-bold mb-6">Profile</h1>
      <div className="rounded-xl border bg-card p-6 shadow-soft mb-6">
        <div className="flex items-center gap-4 mb-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-full gradient-primary">
            <Leaf className="h-7 w-7 text-primary-foreground" />
          </div>
          <div>
            <p className="font-semibold">Customer Account</p>
            <p className="text-sm text-muted-foreground flex items-center gap-1">
              <Phone className="h-3 w-3" /> {user?.phone}
            </p>
          </div>
        </div>
      </div>
      <Button variant="outline" className="w-full text-destructive" onClick={handleLogout}>
        <LogOut className="h-4 w-4 mr-2" /> Sign Out
      </Button>
    </div>
  );
}
