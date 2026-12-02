// Customer app on Expo web against the SwadNow API: sign in by OTP → browse → cart → checkout →
// order placed → staff move it to delivered (admin API, with a rider) → tracking → review →
// favourite → edit profile → sign out. Screenshots go to e2e/screens/.
//
//   API:  cd Hungerly-Backend && CORS_ORIGINS=http://localhost:8090 .venv/Scripts/python.exe -m app.serve --port 8011
//   Web:  cd apps/customer && EXPO_PUBLIC_API_URL=http://localhost:8011/api/v1 npx expo start --web --port 8090
//   Run:  node apps/customer/e2e/api-journey.mjs
//
// Env: WEB_URL, API_URL, ADMIN_JSON (HQ admin email/password/totp_secret; default the admin
// site's .qa-admin.json), RIDER_PHONE (a seeded, active rider), PLAYWRIGHT_FROM (a package.json
// whose node_modules has @playwright/test; default the admin website's).
import { createHmac } from 'node:crypto';
import { mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const ROOT = new URL('../../../../', import.meta.url);
const require = createRequire(
  process.env.PLAYWRIGHT_FROM ?? new URL('Hungerly-AdminPannel-Website/package.json', ROOT).pathname.replace(/^\/([A-Za-z]:)/, '$1'),
);
const { chromium } = require('@playwright/test');

const WEB = process.env.WEB_URL ?? 'http://localhost:8090';
const API = process.env.API_URL ?? 'http://localhost:8011/api/v1';
const ADMIN = JSON.parse(
  readFileSync(process.env.ADMIN_JSON ?? new URL('Hungerly-AdminPannel-Website/.qa-admin.json', ROOT), 'utf8'),
);
const RIDER_PHONE = process.env.RIDER_PHONE ?? '+919800000003';
const OUT = new URL('./screens/', import.meta.url);
mkdirSync(OUT, { recursive: true });

// A fresh customer every run: 9 + 9 random digits (a valid Indian mobile number).
const LOCAL = `9${String(Math.floor(Math.random() * 1e9)).padStart(9, '0')}`;
const NAME = 'Asha Rao';

// --- small helpers ---------------------------------------------------------------------------

function base32(s) {
  const a = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = '';
  for (const c of s.replace(/=+$/, '').toUpperCase()) bits += a.indexOf(c).toString(2).padStart(5, '0');
  const out = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) out.push(parseInt(bits.slice(i, i + 8), 2));
  return Buffer.from(out);
}
function totp(secret) {
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
  const h = createHmac('sha1', base32(secret)).update(buf).digest();
  const o = h[h.length - 1] & 0xf;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1e6).padStart(6, '0');
}

async function call(method, path, { token, body, headers } = {}) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  const json = text ? JSON.parse(text) : undefined;
  if (!res.ok) throw new Error(`${method} ${path} → ${res.status} ${json?.code ?? ''} ${json?.detail ?? ''}`);
  return json;
}

async function adminToken() {
  const login = await call('POST', '/auth/login', { body: { email: ADMIN.email, password: ADMIN.password } });
  const verified = await call('POST', '/auth/mfa/verify', { body: { mfa_token: login.mfa_token, code: totp(ADMIN.totp_secret) } });
  return verified.access_token;
}

async function riderToken() {
  const device = `e2e-rider-${Date.now()}`;
  const req = await call('POST', '/auth/otp/request', { body: { phone_e164: RIDER_PHONE, client_app: 'delivery', device_id: device } });
  const tokens = await call('POST', '/auth/otp/verify', {
    body: { otp_request_id: req.otp_request_id, phone_e164: RIDER_PHONE, otp: '123456', client_app: 'delivery', device_id: device },
  });
  return tokens.access_token;
}

const results = [];
const check = (ok, label) => {
  results.push(`${ok ? 'PASS' : 'FAIL'}  ${label}`);
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}`);
};
const errors = [];

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const page = await context.newPage();
page.setDefaultTimeout(20000);
page.setDefaultNavigationTimeout(120000); // the first Metro bundle can take a while
page.on('pageerror', (e) => errors.push(`crash: ${e.message}`));
page.on('console', (m) => {
  if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(`console: ${m.text().slice(0, 200)}`);
});
let shot = 0;
const snap = async (name) => {
  shot += 1;
  await page.waitForTimeout(600);
  await page.screenshot({ path: new URL(`${String(shot).padStart(2, '0')}-${name}.png`, OUT).pathname.replace(/^\/([A-Za-z]:)/, '$1') });
};
const byLabel = (label) => page.locator(`[aria-label="${label}"]`).first();
const text = (t) => page.getByText(t, { exact: false }).first();

try {
  // 1. Guest home, from our catalog.
  await page.goto(WEB);
  await text('Search dishes or restaurants').waitFor();
  await page.waitForTimeout(2500);
  await snap('home-guest');
  check(await text('Tandoor & Tales').isVisible().catch(() => false) || (await page.locator('text=/min/').count()) > 0, 'home shows restaurants from the API');

  // 2. Sign in by OTP.
  await page.goto(`${WEB}/login`);
  await page.getByPlaceholder('98765 43210').fill(LOCAL);
  await snap('login');
  await page.getByText('Continue', { exact: true }).click();
  await text('Sent by SMS').waitFor();
  await page.keyboard.type('123456');
  await snap('verify');
  await page.getByPlaceholder('Aarav Kulkarni').waitFor();
  await page.getByPlaceholder('Aarav Kulkarni').fill(NAME);
  await snap('profile-setup');
  await page.getByText('Continue', { exact: true }).click();
  await text('Search dishes or restaurants').waitFor();
  await page.waitForTimeout(1500);
  await snap('home-signed-in');
  check(true, `signed in as a new customer (+91${LOCAL}) and set the name`);

  // 3. Browse: open the first open restaurant and add a dish.
  await page.goto(`${WEB}/restaurants`);
  await text('The Dosa Republic').waitFor();
  await page.waitForTimeout(1500);
  await snap('restaurants');
  await text('The Dosa Republic').click();
  const addButton = page.locator('[aria-label^="Add "][aria-label$=" to cart"]').first();
  await addButton.waitFor();
  await page.waitForTimeout(1000);
  await snap('menu');
  const dishName = (await addButton.getAttribute('aria-label')).replace(/^Add /, '').replace(/ to cart$/, '');
  await addButton.click();
  // Dishes with options open their page first; add from there.
  const sheetAdd = page.getByText(/^Add item/).first();
  if (await sheetAdd.waitFor({ timeout: 4000 }).then(() => true).catch(() => false)) {
    await page.getByText('Cheese', { exact: true }).click();
    await snap('dish-options');
    await sheetAdd.click();
  }
  const viewCart = page.locator('[aria-label^="View cart"]:visible').first();
  await viewCart.waitFor();
  await page.waitForTimeout(500);
  await snap('dish-added');
  check(true, `added "${dishName}" to the cart`);

  // 4. Cart → add an address → place the order. (The cart lives in memory: navigate in-app.)
  await viewCart.click();
  await text('Estimated total').waitFor();
  await page.waitForTimeout(1500);
  await snap('cart-no-address');
  await page.getByText('Add address', { exact: true }).first().click();
  await page.getByTestId('address-line1').fill('Flat 402, Amar Residency');
  await page.getByTestId('address-locality').fill('Koregaon Park');
  await page.getByTestId('address-city').fill('Pune');
  await page.getByTestId('address-pin').fill('411001');
  await snap('address-form');
  await page.getByText(/^Save/).last().click();
  // With an address the cart shows the server's exact bill (packaging, platform fee, taxes).
  await page.getByTestId('bill-final').waitFor({ timeout: 20000 });
  await page.waitForTimeout(1500);
  await snap('cart-with-address');
  const finalBill = (await page.getByTestId('bill-final').textContent()) ?? '';
  check(/To pay/.test(finalBill) && /Taxes/.test(finalBill), `cart shows the final bill (${finalBill.replace(/\s+/g, ' ').slice(0, 120)}…)`);

  await page.getByTestId('place-order').click();
  // The shown bill is the charged bill: no "price changed" step.
  const notice = page.locator('text=/Your final bill is/').first();
  const confirmation = page.getByTestId('confirmation-continue');
  await Promise.race([notice.waitFor().catch(() => null), confirmation.waitFor().catch(() => null)]);
  check(!(await notice.isVisible().catch(() => false)), 'order placed without a price-change notice');
  await confirmation.waitFor();
  await page.waitForTimeout(800);
  await snap('order-confirmation');
  const orderUrl = page.url();
  const orderId = orderUrl.match(/order\/([0-9a-f-]{36})/)?.[1];
  check(Boolean(orderId), `order placed (${orderId})`);

  // Instructions: one for the kitchen, one for the rider.
  await page.getByText('Add instructions', { exact: true }).click();
  await page.getByText('Less spicy', { exact: true }).click();
  await page.getByText('Leave at the door', { exact: true }).click();
  await snap('instructions');
  await page.getByTestId('instructions-continue').click();
  await page.getByTestId('tracking-status').waitFor();
  await page.waitForTimeout(1500);
  await snap('tracking-placed');
  check((await page.getByTestId('tracking-progress').textContent()).includes('accept'), 'tracking shows "waiting for the restaurant"');

  // 5. Staff accept; a rider takes it; the kitchen marks it ready; the rider picks it up.
  const admin = await adminToken();
  const detail = await call('GET', `/admin/orders/${orderId}`, { token: admin });
  check(detail.customer_instructions?.delivery?.options?.[0]?.label === 'Leave at the door', 'staff see the delivery instructions');
  let rider = null;
  try {
    rider = await riderToken();
    await call('PUT', '/delivery/availability', { token: rider, body: { is_online: true, location: { lat: 18.539, lng: 73.895 } } });
  } catch (e) {
    console.log(`rider unavailable: ${e.message}`);
    rider = null;
  }
  await call('POST', `/admin/orders/${orderId}/advance`, { token: admin, body: { to: 'preparing' } });
  if (rider) {
    const offers = await call('GET', '/delivery/offers', { token: rider });
    const offer = offers.find((o) => o.order.id === orderId);
    if (offer) {
      const accepted = await call('POST', `/delivery/offers/${offer.id}/accept`, { token: rider });
      check(accepted.drop.customer_instructions?.options?.[0]?.id === 'leave_at_door', 'the rider sees only the delivery instructions');
    } else console.log('no offer reached the rider');
  }
  await page.reload();
  await page.getByTestId('tracking-status').waitFor();
  await page.waitForTimeout(2000);
  await snap('tracking-preparing');
  await call('POST', `/admin/orders/${orderId}/advance`, { token: admin, body: { to: 'on_the_way' } });
  await page.reload();
  await page.getByTestId('tracking-status').waitFor();
  await page.waitForTimeout(2000);
  await snap('tracking-on-the-way');
  check(await page.getByTestId('tracking-delivery-code').isVisible().catch(() => false), 'tracking shows the delivery code');
  check(await page.getByTestId('tracking-rider').isVisible().catch(() => false), 'tracking shows the rider');

  // 6. Delivered → review the restaurant.
  await call('POST', `/admin/orders/${orderId}/advance`, { token: admin, body: { to: 'delivered' } });
  if (rider) await call('PUT', '/delivery/availability', { token: rider, body: { is_online: false } }).catch(() => null);
  await page.reload();
  await page.getByTestId('order-review-form').waitFor();
  await page.waitForTimeout(1000);
  await snap('tracking-delivered');
  await page.getByTestId('review-star-4').click();
  await page.getByTestId('review-comment').fill('Crisp dosa, quick delivery.');
  await snap('review-filled');
  await page.getByTestId('review-submit').click();
  await page.getByTestId('order-review').waitFor();
  await snap('review-saved');
  check(true, 'reviewed the restaurant (4 stars)');

  // 7. Orders tab lists it.
  await page.goto(`${WEB}/orders`);
  await page.locator('[data-testid^="order-row-"]').first().waitFor();
  await page.waitForTimeout(800);
  await snap('orders-tab');
  check(true, 'order history lists the delivered order');

  // 8. Favourite a restaurant.
  await page.goto(`${WEB}/restaurants`);
  const save = page.locator('[aria-label^="Save "][aria-label$=" to favourites"]').first();
  await save.waitFor();
  await save.click();
  await page.waitForTimeout(1200);
  await page.goto(`${WEB}/favorites`);
  await page.locator('[aria-label^="Remove "][aria-label$=" from favourites"]').first().waitFor();
  await page.waitForTimeout(1000);
  await snap('favorites');
  check(true, 'favourite saved and listed');

  // 9. Offers tab.
  await page.goto(`${WEB}/offers`);
  await page.waitForTimeout(2500);
  await snap('offers');

  // 10. Edit the profile, then sign out.
  await page.goto(`${WEB}/profile-setup`);
  await page.getByPlaceholder('Aarav Kulkarni').waitFor();
  await page.getByPlaceholder('Aarav Kulkarni').fill('Asha R. Rao');
  await page.getByText('Save changes', { exact: true }).click();
  await page.waitForTimeout(1500);
  await page.goto(`${WEB}/profile`);
  await text('Asha R. Rao').waitFor();
  await snap('profile-edited');
  check(true, 'profile name updated');
  await page.getByTestId('row-logout').click();
  await page.getByText(/^Log out$/).last().click();
  await page.waitForTimeout(1500);
  await snap('signed-out');
  check(await page.getByTestId('row-logout').isHidden().catch(() => true), 'signed out');
} catch (error) {
  check(false, `journey stopped: ${error.message}`);
  await snap('failure').catch(() => null);
} finally {
  await browser.close();
}

console.log('\n' + results.join('\n'));
if (errors.length) console.log(`\nPage errors:\n${[...new Set(errors)].slice(0, 15).join('\n')}`);
process.exit(results.some((r) => r.startsWith('FAIL')) ? 1 : 0);
