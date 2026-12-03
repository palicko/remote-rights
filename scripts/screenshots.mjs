// Dev helper: phone-size screenshots of every screen, played through one movie night as the two seeded
// users. Expects a dev server on BASE with a fresh `pnpm seed` database (see the shell wrapper in tasks).
// Usage: node scripts/screenshots.mjs <outDir>
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { login } from './login.mjs';

const BASE = process.env.BASE || 'http://localhost:5180';
const OUTBOX = process.env.MAIL_OUTBOX_DIR || 'data/outbox-shots';
const out = process.argv[2] || 'data/shots';
mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
// VIEWPORT=1280x800 for a desktop pass; phone size by default.
const [W, H] = (process.env.VIEWPORT || '390x844').split('x').map(Number);
const ctx = () =>
	browser.newContext({
		viewport: { width: W, height: H },
		deviceScaleFactor: W > 800 ? 1 : 2,
		colorScheme: 'dark'
	});
const palko = await (await ctx()).newPage();
const jarka = await (await ctx()).newPage();
let n = 0;
const shot = async (page, name, full = true) => {
	// Not networkidle: the app keeps an SSE stream open.
	await page.waitForLoadState('load');
	await page.waitForTimeout(400); // let entrance animations settle
	await page.screenshot({
		path: `${out}/${String(++n).padStart(2, '0')}-${name}.png`,
		fullPage: full
	});
};

// Public screens.
await palko.goto(`${BASE}/login`);
await shot(palko, 'login');
await palko.goto(`${BASE}/prototype`);
await shot(palko, 'prototype-reference', false);

// Same owner as `pnpm seed`.
const OWNER = (process.env.OWNER_EMAIL || 'owner@example.com').trim().toLowerCase();
await login(palko, BASE, OWNER, OUTBOX);
await login(jarka, BASE, 'friend@example.com', OUTBOX);

await palko.goto(`${BASE}/`);
await shot(palko, 'home-no-night');
await palko.goto(`${BASE}/watchlist`);
await shot(palko, 'watchlist');
await palko.goto(`${BASE}/search?q=a`);
await shot(palko, 'search');
await palko.goto(`${BASE}/movie/693134`);
await shot(palko, 'movie');
await palko.goto(`${BASE}/friends`);
await shot(palko, 'friends');
await palko
	.getByRole('link', { name: /See their watchlist/ })
	.first()
	.click();
await shot(palko, 'friend-watchlist');

// Invite page as a logged-out visitor sees it.
await palko.goto(`${BASE}/friends`);
await palko.getByRole('button', { name: 'Create invite link' }).click();
const inviteUrl = await palko.getByLabel('Invite link').inputValue();
await shot(palko, 'friends-invite-created');
const stranger = await (await ctx()).newPage();
await stranger.goto(inviteUrl);
await shot(stranger, 'invite-public');

// One movie night, step by step.
await palko.goto(`${BASE}/friends`);
await palko
	.getByRole('link', { name: /Plan a night/ })
	.first()
	.click();
await shot(palko, 'night-new');
await palko.getByRole('button', { name: /^Invite Jarka/ }).click();
await palko.waitForURL(/\/nights\/(?!new$)[\w-]+$/);
const night = palko.url();
await shot(palko, 'night-invited-palko');

await jarka.goto(`${BASE}/`);
await shot(jarka, 'home-jarka-invited');
await jarka.goto(night);
await shot(jarka, 'night-invited-jarka');
await jarka.getByRole('button', { name: 'Accept' }).click();
await jarka.waitForTimeout(500);
await shot(jarka, 'night-waiting-for-hand-jarka');

await palko.waitForTimeout(800);
await shot(palko, 'night-deal-palko');
for (const title of ['Dune: Part Two', 'Arrival', 'Parasite']) {
	await palko.getByRole('button', { name: new RegExp(`^${title}, \\d{4}`) }).click();
}
await shot(palko, 'night-deal-selected-palko');
await palko.getByRole('button', { name: 'Send to Jarka' }).click();
// Catch Jarka's cards mid-flip first; the sender's settled shot can wait.
await jarka.locator('.deal .card').first().waitFor();
await jarka.waitForTimeout(400);
await jarka.screenshot({
	path: `${out}/${String(++n).padStart(2, '0')}-night-dealing-flip-jarka.png`
});
await shot(palko, 'night-sent-palko');

await jarka.waitForTimeout(1500);
await shot(jarka, 'night-hand-jarka');
await jarka.getByRole('button', { name: 'Veto Dune: Part Two' }).click();
// Both players get the Joker overlay; catch it mid-animation (no networkidle wait).
await jarka.waitForTimeout(1300);
await jarka.screenshot({ path: `${out}/${String(++n).padStart(2, '0')}-joker-jarka.png` });
await palko.screenshot({ path: `${out}/${String(++n).padStart(2, '0')}-joker-palko.png` });
await jarka.waitForTimeout(2000);
await shot(jarka, 'night-after-veto-jarka');
await shot(palko, 'night-replace-palko');
await palko.getByRole('button', { name: /^Interstellar, \d{4}/ }).click();
await palko.getByRole('button', { name: 'Send replacement' }).click();

await jarka.waitForTimeout(2500);
await shot(jarka, 'night-pick-jarka');
await jarka
	.locator('form[action="?/pick"]')
	.filter({ has: jarka.locator('input[value="329865"]') })
	.getByRole('button', { name: 'Watch this' })
	.click();
await jarka.waitForTimeout(1800);
await shot(jarka, 'night-reveal-jarka', false);
await palko.waitForTimeout(800);
await shot(palko, 'night-reveal-palko');

await palko.goto(`${BASE}/`);
await shot(palko, 'home-with-night');
await palko.goto(`${BASE}/inbox`);
await shot(palko, 'inbox');
await palko.goto(night);
await palko.getByRole('button', { name: 'We watched it' }).click();
await palko.goto(`${BASE}/history`);
await shot(palko, 'history');
await palko.goto(`${BASE}/settings`);
await shot(palko, 'settings');
await palko.goto(`${BASE}/watchlist/import`);
await shot(palko, 'import');

await browser.close();
console.log(`${n} screenshots in ${out}`);
