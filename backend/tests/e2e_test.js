const assert = require('assert');
const http = require('http');
const crypto = require('crypto');
const path = require('path');
const fs = require('fs');

// Use isolated test database so we don't mutate production database.sqlite
const testDbPath = path.join(__dirname, '..', 'database.test.sqlite');
if (fs.existsSync(testDbPath)) fs.unlinkSync(testDbPath);
process.env.DB_DIALECT = 'sqlite';
process.env.DB_STORAGE = './database.test.sqlite';
process.env.JWT_SECRET = 'test_secret_key_kostkita';
process.env.MIDTRANS_SERVER_KEY = 'kostkita_sandbox_key';

const app = require('../app');
const { sequelize } = require('../models');
const { runSafeMigrations } = require('../utils/migrate');
const seedData = require('../seeders/seed');

let server;
let baseUrl;

async function req(method, urlPath, { token = null, body = null } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${urlPath}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data;
  try { data = JSON.parse(text); } catch { data = text; }
  return { status: res.status, data };
}

async function runTests() {
  await sequelize.authenticate();
  await runSafeMigrations();
  await seedData();

  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}/api`;
  console.log(`\n🧪 Running E2E & Security Tests on ${baseUrl}\n`);

  let passed = 0;
  const check = (name, cond) => {
    assert(cond, `FAILED: ${name}`);
    console.log(`  ✅ ${name}`);
    passed++;
  };

  try {
    // 1. SECURITY: Unauthenticated access
    const unauthDash = await req('GET', '/dashboard');
    check('Security: Unauthenticated /dashboard returns 401', unauthDash.status === 401);

    const unauthSa = await req('GET', '/super-admin/stats');
    check('Security: Unauthenticated /super-admin/stats returns 401', unauthSa.status === 401);

    // 2. SUPER ADMIN: Login & Global Stats
    const saLogin = await req('POST', '/auth/login', {
      body: { identifier: 'superadmin@kostkita.id', password: 'superadmin123' },
    });
    check('Super Admin: Login succeeds', saLogin.status === 200 && saLogin.data.user.role === 'SUPER_ADMIN');
    const saToken = saLogin.data.token;

    const saStats = await req('GET', '/super-admin/stats', { token: saToken });
    check('Super Admin: View global stats', saStats.status === 200 && saStats.data.total_pengguna >= 3);

    // 3. ADMIN: Register -> PENDING_VERIFICATION -> Blocked -> Approved -> Create Property & Room
    const adminReg = await req('POST', '/auth/register/admin', {
      body: {
        full_name: 'Pemilik Baru',
        email: 'owner2@kostkita.id',
        phone: '081299998888',
        password: 'password123',
        confirm_password: 'password123',
        business_name: 'Kost Mawar',
        address: 'Jl. Mawar No. 5, Bandung',
        identity_number: '3273000000000002',
      },
    });
    check('Admin: Registration creates PENDING_VERIFICATION account', adminReg.status === 201 && adminReg.data.user.verification_status === 'PENDING_VERIFICATION');
    const admin2Token = adminReg.data.token;
    const admin2Id = adminReg.data.user.id;

    const blockedProp = await req('POST', '/properties', {
      token: admin2Token,
      body: { name: 'Kost Mawar', address: 'Jl. Mawar', city: 'Bandung', starting_price: 1000000 },
    });
    check('Security: Unverified Admin blocked from creating property (403)', blockedProp.status === 403);

    // Super Admin approves Admin 2
    const approveRes = await req('POST', `/super-admin/verifications/${admin2Id}/decision`, {
      token: saToken,
      body: { decision: 'APPROVED' },
    });
    check('Super Admin: Approves new Admin', approveRes.status === 200);

    // Admin 2 creates property & submits for moderation
    const propRes = await req('POST', '/properties', {
      token: admin2Token,
      body: {
        name: 'Kost Mawar Bandung',
        address: 'Jl. Mawar No. 5',
        city: 'Bandung',
        gender_type: 'PUTRI',
        starting_price: 1200000,
        submit_for_review: true,
      },
    });
    check('Admin: Verified Admin creates property (PENDING_REVIEW)', propRes.status === 201 && propRes.data.data.status === 'PENDING_REVIEW');
    const propId = propRes.data.data.id;

    // Cross-Admin isolation: UTS Admin (id=1) cannot edit Admin 2's property
    const admin1Login = await req('POST', '/auth/login', {
      body: { identifier: 'admin', password: 'admin123' },
    });
    const admin1Token = admin1Login.data.token;
    const crossEdit = await req('PUT', `/properties/${propId}`, {
      token: admin1Token,
      body: { name: 'Hacked Name' },
    });
    check('Security: Cross-Admin property edit blocked (403)', crossEdit.status === 403);

    // Super Admin moderates property -> PUBLISHED
    const modRes = await req('PATCH', `/super-admin/properties/${propId}/moderate`, {
      token: saToken,
      body: { status: 'PUBLISHED' },
    });
    check('Super Admin: Publishes property', modRes.status === 200 && modRes.data.data.status === 'PUBLISHED');

    // Admin 2 adds a room
    const roomRes = await req('POST', '/kamar', {
      token: admin2Token,
      body: { property_id: propId, nomor_kamar: 'M01', lantai: 1, harga_bulanan: 1200000 },
    });
    check('Admin: Adds room M01 to property', roomRes.status === 201);
    const roomId = roomRes.data.data.id;

    // 4. USER: Register (ACTIVE immediately) -> Search -> Favorite -> Book -> Gateway Pay
    const userReg = await req('POST', '/auth/register/user', {
      body: {
        full_name: 'Siti Pencari',
        email: 'siti@kostkita.id',
        phone: '085611112222',
        password: 'password123',
        confirm_password: 'password123',
      },
    });
    check('User: Registration immediately ACTIVE without Super Admin approval', userReg.status === 201 && userReg.data.user.account_status === 'ACTIVE');
    const userToken = userReg.data.token;

    // Role check: User cannot access Super Admin or Admin endpoints
    const userOnSa = await req('GET', '/super-admin/users', { token: userToken });
    check('Security: User blocked from Super Admin endpoint (403)', userOnSa.status === 403);

    // Search marketplace
    const mktRes = await req('GET', '/properties/public?city=Bandung&gender_type=PUTRI');
    check('Marketplace: Search & filter returns published property', mktRes.status === 200 && mktRes.data.some((p) => p.id === propId));

    // Toggle favorite
    const favRes = await req('POST', `/marketplace/favorites/${propId}`, { token: userToken });
    check('User: Toggle favorite works', favRes.status === 200 && favRes.data.favorited === true);

    // Submit rental request
    const today = new Date().toISOString().split('T')[0];
    const rentRes = await req('POST', '/rentals/requests', {
      token: userToken,
      body: {
        property_id: propId,
        room_id: roomId,
        check_in_date: today,
        duration_months: 1,
        identity_number: '3273000000009999',
      },
    });
    check('User: Submits rental request', rentRes.status === 201);
    const reqId = rentRes.data.data.id;

    // Admin 2 approves rental request -> Room becomes RESERVED + Invoice created
    const decideRes = await req('POST', `/rentals/requests/${reqId}/decide`, {
      token: admin2Token,
      body: { decision: 'APPROVED' },
    });
    check('Admin: Approves rental request & issues Invoice', decideRes.status === 200 && !!decideRes.data.invoice);
    const invoiceId = decideRes.data.invoice.id;

    // Concurrent booking check: another user cannot book the RESERVED room
    const user1Login = await req('POST', '/auth/login', {
      body: { identifier: 'user@kostkita.id', password: 'user123' },
    });
    const doubleBook = await req('POST', '/rentals/requests', {
      token: user1Login.data.token,
      body: {
        property_id: propId,
        room_id: roomId,
        check_in_date: today,
        duration_months: 1,
        identity_number: '3171000000008888',
      },
    });
    check('Security: Double booking on RESERVED room rejected (400/409)', [400, 409].includes(doubleBook.status));

    // Gateway payment initiation
    const gwInit = await req('POST', '/payments/gateway/initiate', {
      token: userToken,
      body: { invoice_id: invoiceId, channel: 'VA' },
    });
    check('Payment: Gateway VA initiated', gwInit.status === 201 && !!gwInit.data.gateway.order_id);
    const orderId = gwInit.data.gateway.order_id;
    const grossAmount = String(gwInit.data.gateway.gross_amount);

    // Security: Invalid webhook signature rejected
    const badWebhook = await req('POST', '/payments/gateway/webhook', {
      body: {
        order_id: orderId,
        status_code: '200',
        gross_amount: grossAmount,
        transaction_status: 'settlement',
        signature_key: 'invalid_signature_123',
      },
    });
    check('Security: Invalid webhook signature rejected (403)', badWebhook.status === 403);

    // Security: Manipulated amount rejected even with signature
    const badAmtSig = crypto.createHash('sha512').update(`${orderId}2001000${process.env.MIDTRANS_SERVER_KEY}`).digest('hex');
    const badAmtWebhook = await req('POST', '/payments/gateway/webhook', {
      body: {
        order_id: orderId,
        status_code: '200',
        gross_amount: '1000',
        transaction_status: 'settlement',
        signature_key: badAmtSig,
      },
    });
    check('Security: Manipulated webhook amount rejected (400)', badAmtWebhook.status === 400);

    // Valid sandbox settlement webhook
    const simRes = await req('POST', `/payments/gateway/sandbox-simulate/${orderId}`, {
      token: userToken,
      body: { transaction_status: 'settlement' },
    });
    check('Payment: Valid gateway settlement marks PAID & issues contract', simRes.status === 200);

    // Duplicate webhook idempotency
    const dupRes = await req('POST', `/payments/gateway/sandbox-simulate/${orderId}`, {
      token: userToken,
      body: { transaction_status: 'settlement' },
    });
    check('Security: Duplicate webhook handled idempotently (200)', dupRes.status === 200);

    // Verify User contract exists
    const contractsRes = await req('GET', '/rentals/my-contracts', { token: userToken });
    check('Contract: Digital contract generated after payment', contractsRes.status === 200 && contractsRes.data.length === 1);

    console.log(`\n🎉 ALL ${passed} E2E & SECURITY TESTS PASSED!\n`);
  } finally {
    if (server) server.close();
    await sequelize.close();
    if (fs.existsSync(testDbPath)) fs.unlinkSync(testDbPath);
  }
}

runTests().catch((err) => {
  console.error('❌ Test Suite Error:', err);
  process.exit(1);
});
