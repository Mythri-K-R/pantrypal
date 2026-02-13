const axios = require('axios');
require('dotenv').config();

const API = axios.create({ baseURL: process.env.TEST_API_URL || 'http://localhost:5000', headers: { 'Content-Type': 'application/json' } });

async function run() {
  try {
    console.log('1) Login as retailer');
    const loginRes = await API.post('/api/auth/login', { phone: '0777000001', password: 'retailerpass' });
    console.log('Retailer login response:', loginRes.data);
    const token = loginRes.data.token || loginRes.data?.data?.token;
    if (!token) throw new Error('No token from login');
    API.defaults.headers['Authorization'] = `Bearer ${token}`;

    console.log('2) Add a product (if not exists) via barcode lookup');
    const barcode = '1234567890123';
    // include product details to ensure creation if missing
    const productRes = await API.post('/api/products/barcode', { barcode, product_name: 'Test Product', brand: 'PantryPal', category: 'Grocery', unit: 'pcs' });
    const product = productRes.data.product || productRes.data;

    console.log('2.5) DB schema check');
    try {
      const dbCheck = await API.get('/api/internal/db-check');
      console.log('DB Check:', JSON.stringify(dbCheck.data, null, 2));
    } catch (e) {
      console.warn('DB check failed:', e.response?.data || e.message);
    }

    console.log('3) Add batch');
    const batch = await API.post('/api/inventory/batch', {
      product_id: product.product_id || product.id,
      expiry_date: '2030-12-31',
      mfd_date: '2025-01-01',
      quantity_available: 10,
      price: 5.5
    });

    console.log('4) Create sale (cart)');
    const saleRes = await API.post('/api/sales', { items: [{ barcode, quantity: 2 }] });
    console.log('Sale response:', saleRes.data);
    const passcode = saleRes.data.passcode;

    console.log('5) Claim by passcode as customer');
    // login as customer
    const custLogin = await API.post('/api/auth/login', { phone: '0000000000', password: 'password' });
    console.log('Customer login response:', custLogin.data);
    const custToken = custLogin.data.token || custLogin.data?.data?.token;
    if (!custToken) throw new Error('No customer token');

    const CustAPI = axios.create({ baseURL: API.defaults.baseURL, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${custToken}` } });
    const claimRes = await CustAPI.post('/api/customer/claim-by-passcode', { passcode });
    console.log('Claim response:', claimRes.data);

    console.log('E2E test completed');
  } catch (err) {
    console.error('E2E failed:', err.response?.data || err.message);
    process.exit(1);
  }
}

run();
