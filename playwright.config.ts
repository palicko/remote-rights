import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;

export default defineConfig({
	testDir: 'e2e',
	fullyParallel: false,
	retries: process.env.CI ? 1 : 0,
	use: { baseURL: `http://localhost:${PORT}`, ...devices['Pixel 7'] },
	webServer: {
		// The production build with offline TMDB fixtures and a fresh database each run.
		command: 'rm -rf data/e2e && pnpm build && node build',
		port: PORT,
		reuseExistingServer: false,
		timeout: 180_000,
		env: {
			PORT: String(PORT),
			ORIGIN: `http://localhost:${PORT}`,
			BETTER_AUTH_SECRET: 'e2e-only-not-a-real-key-0123456789abcdef',
			DATABASE_PATH: 'data/e2e/app.db',
			MAIL_OUTBOX_DIR: 'data/e2e/outbox',
			OWNER_EMAIL: 'owner@example.com',
			TMDB_TOKEN: 'fixtures'
		}
	}
});
