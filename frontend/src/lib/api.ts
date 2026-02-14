import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_URL || "";

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("pantrypal_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("pantrypal_token");
      localStorage.removeItem("pantrypal_user");
      window.location.href = "/";
    }
    return Promise.reject(error);
  }
);

// Auth
export const authAPI = {
  register: (data: { phone: string; password: string; role: "RETAILER" | "CUSTOMER" }) =>
    api.post("/api/auth/register", data),
  login: (data: { phone: string; password: string }) =>
    api.post("/api/auth/login", data),
};

// Products & Inventory (Retailer)
export const productAPI = {
  lookupBarcode: (barcode: string) => api.post("/api/products/barcode", { barcode }),
};

export const inventoryAPI = {
addBatch: (data: {
  product_id: number;
  expiry_date: string;
  quantity_available: number;
  mfd_date: string;
  price: number;
}) =>
    api.post("/api/inventory/batch", data),
};

// Sales (Retailer)
export const salesAPI = {
  createSale: (data: { items: Array<{ barcode: string; quantity: number }> }) =>
    api.post("/api/sales", data),
  getHistory: () => api.get('/api/sales/history'),
  getSale: (saleId: number) => api.get(`/api/sales/${saleId}`),
};

// Discount (Retailer)
export const discountAPI = {
  getDiscount: (batchId: number) => api.get(`/api/retailer/discount/${batchId}`),
  getDiscountsByBarcode: (barcode: string) => api.get(`/api/retailer/discounts-by-barcode/${barcode}`),
};

// Customer
export const customerAPI = {
  claimPurchase: (data: { claim_code: string }) => api.post("/api/customer/claim", data),
  claimByPasscode: (data: { passcode: string }) => api.post("/api/customer/claim-by-passcode", data),
  getItems: () => api.get("/api/customer/items"),
  markUsed: (id: number) => api.patch(`/api/customer/items/${id}/use`),
  setReminder: (id: number, data: { reminder_at: string; reminder_enabled: boolean }) =>
    api.patch(`/api/customer/items/${id}/reminder`, data),
  getAlerts: () => api.get("/api/customer/alerts"),
  getNotifications: () => api.get("/api/customer/notifications"),
  markNotificationRead: (id: number) => api.patch(`/api/customer/notifications/${id}/read`),
};

export default api;
