const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext();
  const page = await context.newPage();

  const captured = [];
  page.on('request', (req) => {
    const url = req.url();
    if (url.includes('/api/')) {
      captured.push({ type: 'request', url, method: req.method(), headers: req.headers() });
    }
  });
  page.on('response', async (res) => {
    const url = res.url();
    if (url.includes('/api/')) {
      const status = res.status();
      let body = '';
      try { body = await res.text(); } catch (e) { body = '<unreadable>'; }
      captured.push({ type: 'response', url, status, body });
    }
  });

  console.log('Opening frontend at http://localhost:8081');
  await page.goto('http://localhost:8081', { waitUntil: 'networkidle' });

  console.log('Performing login via browser fetch (origin will be the frontend dev server)');
  const loginResult = await page.evaluate(async () => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: '0000000000', password: 'password' }),
    });
    const body = await res.text();
    return { status: res.status, body };
  });

  console.log('Login result (from page):', loginResult);

  // call protected profile using token from loginResult JSON if present
  let token = null;
  try {
    const parsed = JSON.parse(loginResult.body);
    token = parsed.token;
  } catch (e) {
    // ignore
  }

  if (token) {
    console.log('Calling protected /api/customer/profile with token');
    const profileResult = await page.evaluate(async (t) => {
      const res = await fetch('/api/customer/profile', {
        method: 'GET',
        headers: { Authorization: `Bearer ${t}` },
      });
      const body = await res.text();
      return { status: res.status, body };
    }, token);
    console.log('Profile result (from page):', profileResult);
  } else {
    console.log('No token found from login response; skipping protected profile call');
  }

  // give events a moment
  await page.waitForTimeout(500);

  console.log('\nCaptured network events:');
  for (const item of captured) {
    if (item.type === 'request') {
      console.log(`REQ  ${item.method} ${item.url}`);
      // print Origin and Authorization if present
      const origin = item.headers.origin || item.headers.Origin;
      const auth = item.headers.authorization || item.headers.Authorization;
      if (origin) console.log('  Origin:', origin);
      if (auth) console.log('  Authorization:', auth);
    } else {
      console.log(`RESP ${item.status} ${item.url}`);
      console.log('  Body:', item.body);
    }
  }

  await browser.close();
})();
