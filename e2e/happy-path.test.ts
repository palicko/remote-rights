import { expect, test, type Page } from '@playwright/test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const OUTBOX = 'data/e2e/outbox';

/** Newest magic link mailed to `email` after `since`, via the outbox the server writes without SMTP. */
async function magicLink(email: string, since: number): Promise<string> {
	const tag = email.replace(/[^a-z0-9@.]/gi, '_');
	for (let i = 0; i < 100; i++) {
		const files = readdirSync(OUTBOX, { withFileTypes: true })
			.map((f) => f.name)
			.filter((f) => f.includes(tag) && Number(f.split('-')[0]) >= since)
			.sort();
		if (files.length) {
			const mail = JSON.parse(readFileSync(join(OUTBOX, files.at(-1)!), 'utf8'));
			return mail.text.match(/https?:\S+/)[0];
		}
		await new Promise((r) => setTimeout(r, 100));
	}
	throw new Error(`No magic link for ${email}`);
}

/** Submits the email form on the current page and follows the emailed link. */
async function signInFromForm(page: Page, email: string) {
	const since = Date.now() - 1000;
	await page.fill('input[name=email]', email);
	await page.getByRole('button', { name: 'Email me a sign-in link' }).click();
	await expect(page.getByText('Check your email')).toBeVisible();
	await page.goto(await magicLink(email, since));
	await page.getByRole('link', { name: 'Sign in' }).click();
}

async function finishWelcome(page: Page, name: string) {
	await page.waitForURL('**/welcome');
	await page.fill('input[name=name]', name);
	await page.getByRole('button', { name: 'Continue' }).click();
	await page.getByRole('link', { name: 'Let’s go' }).click();
}

async function addToWatchlist(page: Page, query: string) {
	await page.goto(`/search?q=${encodeURIComponent(query)}`);
	await page.getByRole('button', { name: '＋ Watchlist' }).first().click();
	await expect(page.getByText('In your watchlist').first()).toBeVisible();
}

test('invite, accept, deal, veto, pick, mark watched', async ({ browser }) => {
	test.setTimeout(120_000);
	const palo = await (await browser.newContext()).newPage();
	const jana = await (await browser.newContext()).newPage();

	// The owner bootstraps the first account and fills a watchlist.
	await palo.goto('/login');
	await signInFromForm(palo, 'owner@example.com');
	await finishWelcome(palo, 'Palo');
	for (const q of ['Dune', 'Arrival', 'Parasite', 'Interstellar']) await addToWatchlist(palo, q);

	// Movie links open as a sheet over the page (shallow routing); Esc returns to the list.
	await palo.goto('/watchlist');
	await palo
		.getByRole('link', { name: /^Arrival/ })
		.first()
		.click();
	const sheet = palo.getByRole('dialog', { name: 'Arrival' });
	await expect(sheet).toBeVisible();
	await expect(sheet.getByRole('link', { name: /IMDb/ })).toHaveAttribute(
		'href',
		/imdb\.com\/title\/tt/
	);
	// Actions inside the sheet update it in place and keep the movie URL.
	await sheet.getByRole('button', { name: /Favorite/ }).click();
	await expect(sheet.getByRole('button', { name: '♥ Favorite' })).toBeVisible();
	await expect(palo).toHaveURL(/\/movie\/\d+$/);
	await palo.keyboard.press('Escape');
	await expect(sheet).toHaveCount(0);
	await expect(palo).toHaveURL(/\/watchlist$/);

	// Invite link → Jana signs up through it and the two are linked.
	await palo.goto('/friends');
	await palo.getByRole('button', { name: 'Create invite link' }).click();
	const inviteUrl = await palo.getByLabel('Invite link').inputValue();
	await jana.goto(inviteUrl);
	await jana.fill('input[name=name]', 'Jana');
	await signInFromForm(jana, 'jana@example.com');
	await jana.getByRole('button', { name: /Link up with Palo/ }).click();
	await finishWelcome(jana, 'Jana');

	// Palo plans tonight; with no history the creator picks.
	await palo.goto('/friends');
	await palo.getByRole('link', { name: /Plan a night/ }).click();
	await palo.getByRole('button', { name: 'Invite Jana' }).click();
	await palo.waitForURL(/\/nights\/(?!new$)[\w-]+$/);
	const nightUrl = palo.url();

	await jana.goto(nightUrl);
	await jana.getByRole('button', { name: 'Accept' }).click();

	// Palo's screen moves on by itself (SSE): deal three by hand.
	for (const title of ['Dune: Part Two', 'Arrival', 'Parasite']) {
		// Arrival is a favorite now, so it shows in both the Favorites and the watchlist row.
		await palo
			.getByRole('button', { name: new RegExp(`^${title}, \\d{4}`) })
			.first()
			.click();
	}
	await palo.getByRole('button', { name: 'Send to Jana' }).click();

	// Jana plays the Joker on Dune; Palo deals Interstellar in its place.
	await jana.getByRole('button', { name: 'Veto Dune: Part Two' }).click();
	await palo.getByRole('button', { name: /^Interstellar, \d{4}/ }).click();
	await palo.getByRole('button', { name: 'Send replacement' }).click();

	// After the Joker Jana must pick, and can't veto again.
	await expect(jana.getByRole('button', { name: /^Veto/ })).toHaveCount(0);
	const arrival = jana
		.locator('form[action="?/pick"]')
		.filter({ has: jana.locator('input[value="329865"]') });
	await arrival.getByRole('button', { name: 'Watch this' }).click();

	for (const page of [palo, jana]) await expect(page.getByText('Tonight’s pick')).toBeVisible();

	// Date-only night today has started, so it can be marked watched.
	await palo.getByRole('button', { name: 'We watched it' }).click();
	for (const page of [palo, jana]) {
		await page.goto('/history');
		await expect(page.getByText('Arrival').first()).toBeVisible();
	}
	await palo.goto('/watchlist');
	await expect(palo.getByRole('link', { name: /^Arrival/ })).toHaveCount(0);
});

test('a forwarded invite signs up only one new person', async ({ browser }) => {
	const owner = await (await browser.newContext()).newPage();
	await owner.goto('/login');
	await signInFromForm(owner, 'owner@example.com');
	await owner.goto('/friends');
	await owner.getByRole('button', { name: 'Create invite link' }).click();
	const inviteUrl = await owner.getByLabel('Invite link').inputValue();

	const first = await (await browser.newContext()).newPage();
	await first.goto(inviteUrl);
	await first.fill('input[name=name]', 'Eva');
	await first.fill('input[name=email]', 'eva@example.com');
	await first.getByRole('button', { name: 'Email me a sign-in link' }).click();
	await expect(first.getByText('Check your email')).toBeVisible();

	const second = await (await browser.newContext()).newPage();
	await second.goto(inviteUrl);
	await second.fill('input[name=name]', 'Mallory');
	await second.fill('input[name=email]', 'mallory@example.com');
	await second.getByRole('button', { name: 'Email me a sign-in link' }).click();
	await expect(second.getByRole('alert')).toContainText('Someone else already signed up');
});
