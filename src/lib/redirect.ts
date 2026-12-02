/**
 * `next` if it's a same-site path, else '/'. Backslashes and control characters are refused
 * because browsers read `/\evil.com` as `//evil.com`.
 */
export const safeNext = (next: string | null | undefined) =>
	next && /^\/(?![/\\])[^\\\x00-\x1f]*$/.test(next) ? next : '/';
