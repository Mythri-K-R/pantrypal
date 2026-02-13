import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";

import Landing from "./pages/Landing";
import NotFound from "./pages/NotFound";

import CustomerLogin from "./pages/auth/CustomerLogin";
import CustomerRegister from "./pages/auth/CustomerRegister";
import RetailerLogin from "./pages/auth/RetailerLogin";
import RetailerRegister from "./pages/auth/RetailerRegister";

import CustomerLayout from "./components/customer/CustomerLayout";
import CustomerHome from "./pages/customer/CustomerHome";
import CustomerItems from "./pages/customer/CustomerItems";
import CustomerNotifications from "./pages/customer/CustomerNotifications";
import CustomerProfile from "./pages/customer/CustomerProfile";
import CustomerClaimByCode from "./pages/customer/CustomerClaimByCode";
import CustomerPurchases from "./pages/customer/CustomerPurchases";

import RetailerLayout from "./components/retailer/RetailerLayout";
import RetailerDashboard from "./pages/retailer/RetailerDashboard";
import RetailerProducts from "./pages/retailer/RetailerProducts";
import RetailerAddStock from "./pages/retailer/RetailerAddStock";
import RetailerSales from "./pages/retailer/RetailerSales";
import RetailerDiscounts from "./pages/retailer/RetailerDiscounts";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Landing />} />

            {/* Auth */}
            <Route path="/customer/login" element={<CustomerLogin />} />
            <Route path="/customer/register" element={<CustomerRegister />} />
            <Route path="/retailer/login" element={<RetailerLogin />} />
            <Route path="/retailer/register" element={<RetailerRegister />} />

            {/* Public: Claim by passcode */}
            <Route path="/claim" element={<CustomerClaimByCode />} />

            {/* Customer (protected) */}
            <Route
              path="/customer"
              element={
                <ProtectedRoute role="CUSTOMER">
                  <CustomerLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<CustomerHome />} />
              <Route path="items" element={<CustomerItems />} />
              <Route path="purchases" element={<CustomerPurchases />} />
              <Route path="notifications" element={<CustomerNotifications />} />
              <Route path="profile" element={<CustomerProfile />} />
            </Route>

            {/* Retailer (protected) */}
            <Route
              path="/retailer"
              element={
                <ProtectedRoute role="RETAILER">
                  <RetailerLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<RetailerDashboard />} />
              <Route path="products" element={<RetailerProducts />} />
              <Route path="add-stock" element={<RetailerAddStock />} />
              <Route path="sales" element={<RetailerSales />} />
              <Route path="discounts" element={<RetailerDiscounts />} />
            </Route>

            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
