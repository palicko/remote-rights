import { defineEnvVars } from '@sveltejs/kit/env';

const optional = (value: string | undefined) => value || undefined;

const required = (name: string) => (value: string | undefined) => {
	if (!value) throw new Error(`${name} is not set. See .env.example.`);
	return value;
};

export const variables = defineEnvVars({
	ORIGIN: {
		description: 'Public URL of the app, e.g. https://movies.example.com. Used in emails and auth.',
		schema: required('ORIGIN')
	},
	BETTER_AUTH_SECRET: {
		description: 'Random secret, at least 32 characters (`openssl rand -base64 32`).',
		schema: required('BETTER_AUTH_SECRET')
	},
	DATABASE_PATH: {
		description: 'SQLite file path.',
		schema: (v) => v || 'data/app.db'
	},
	OWNER_EMAIL: {
		description: 'The first account. This email may sign up without an invite.',
		schema: (v) => v?.trim().toLowerCase() || undefined
	},
	TMDB_TOKEN: {
		description: 'TMDB API read access token, or `fixtures` for offline dev and tests.',
		schema: required('TMDB_TOKEN')
	},
	SMTP_HOST: {
		description: 'Unset: mail goes to MAIL_OUTBOX_DIR and the console.',
		schema: optional
	},
	SMTP_PORT: { schema: (v) => Number(v || 465) },
	SMTP_USER: { schema: optional },
	SMTP_PASS: { schema: optional },
	MAIL_FROM: { schema: (v) => v || 'Remote Rights <movies@localhost>' },
	MAIL_OUTBOX_DIR: { schema: (v) => v || 'data/outbox' },
	VAPID_PUBLIC_KEY: {
		public: true,
		description:
			'Web Push key pair (`pnpm dlx web-push generate-vapid-keys`). Unset disables push.',
		schema: optional
	},
	VAPID_PRIVATE_KEY: { schema: optional },
	VAPID_SUBJECT: { schema: (v) => v || 'mailto:admin@localhost' }
});
