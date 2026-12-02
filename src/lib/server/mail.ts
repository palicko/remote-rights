import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import nodemailer from 'nodemailer';
import {
	MAIL_FROM,
	MAIL_OUTBOX_DIR,
	SMTP_HOST,
	SMTP_PASS,
	SMTP_PORT,
	SMTP_USER
} from '$app/env/private';

export interface Mail {
	to: string;
	subject: string;
	text: string;
	html: string;
}

const transport = SMTP_HOST
	? nodemailer.createTransport({
			host: SMTP_HOST,
			port: SMTP_PORT,
			secure: SMTP_PORT === 465,
			auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASS } : undefined
		})
	: null;

export async function sendMail(mail: Mail) {
	if (transport) {
		await transport.sendMail({ from: MAIL_FROM, ...mail });
		return;
	}
	// No SMTP: dev and e2e read mail from the outbox folder instead.
	mkdirSync(MAIL_OUTBOX_DIR, { recursive: true });
	const file = join(MAIL_OUTBOX_DIR, `${Date.now()}-${mail.to.replace(/[^a-z0-9@.]/gi, '_')}.json`);
	writeFileSync(file, JSON.stringify(mail, null, 2));
	console.log(`[mail] to ${mail.to}: ${mail.subject}\n${mail.text}`);
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function magicLinkMail(to: string, link: string): Mail {
	return {
		to,
		subject: 'Your Remote Rights sign-in link',
		text: `Open this link to sign in to Remote Rights. It works once and expires in 15 minutes.\n\n${link}\n\nIf you didn't ask for it, ignore this email.`,
		html: `<div style="font-family:system-ui,sans-serif;max-width:480px;margin:auto;padding:24px;background:#0b0f18;color:#f3eadb;border-radius:12px">
<h1 style="font-size:20px;color:#e8c983;margin:0 0 12px">Remote Rights</h1>
<p>Tap the button to sign in. It works once and expires in 15 minutes.</p>
<p style="margin:24px 0"><a href="${esc(link)}" style="background:#d9412f;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:600">Sign in</a></p>
<p style="font-size:12px;color:#9aa3b5">If you didn't ask for it, ignore this email.</p></div>`
	};
}
