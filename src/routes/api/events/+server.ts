import { error } from '@sveltejs/kit';
import { listen } from '#lib/server/bus.ts';

/** Server-Sent Events: tells the user's open tabs to reload their data. */
export const GET = ({ locals, request }) => {
	if (!locals.user) error(401);
	const userId = locals.user.id;
	let stop = () => {};
	const stream = new ReadableStream({
		start(controller) {
			const send = (s: string) => controller.enqueue(new TextEncoder().encode(s));
			send('retry: 5000\n\n');
			const off = listen(userId, (reason) => send(`data: ${reason}\n\n`));
			// Comment lines keep proxies (Cloudflare drops idle streams at ~100 s) from closing it.
			const keepAlive = setInterval(() => send(': keep-alive\n\n'), 25_000);
			stop = () => {
				off();
				clearInterval(keepAlive);
			};
			request.signal.addEventListener('abort', () => {
				stop();
				try {
					controller.close();
				} catch {}
			});
		},
		cancel: () => stop()
	});
	return new Response(stream, {
		headers: {
			'Content-Type': 'text/event-stream',
			'Cache-Control': 'no-cache, no-transform',
			'X-Accel-Buffering': 'no'
		}
	});
};
