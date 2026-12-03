// Dev helper: signs `email` in through the real magic-link flow (reads the mail outbox).
// Usage in Playwright scripts: await login(page, base, email, outboxDir)
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export async function login(page, base, email, outbox = 'data/outbox') {
	const before = Date.now();
	await page.goto(`${base}/login`);
	await page.waitForLoadState('networkidle'); // typing before hydration gets wiped
	await page.fill('input[name=email]', email);
	await page.click('button:has-text("Email me")');
	await page.getByText('Check your email').waitFor();
	let link;
	for (let i = 0; i < 50 && !link; i++) {
		const files = readdirSync(outbox)
			.filter(
				(f) =>
					f.includes(email.replace(/[^a-z0-9@.]/gi, '_')) &&
					Number(f.split('-')[0]) >= before - 1000
			)
			.sort();
		if (files.length)
			link = JSON.parse(readFileSync(join(outbox, files.at(-1)), 'utf8')).text.match(
				/https?:\S+/
			)[0];
		else await new Promise((r) => setTimeout(r, 100));
	}
	if (!link) throw new Error(`no magic link for ${email}`);
	await page.goto(link);
	await page.click('a:has-text("Sign in")');
	await page.waitForURL((u) => !u.pathname.startsWith('/login') && !u.pathname.startsWith('/api'));
}
