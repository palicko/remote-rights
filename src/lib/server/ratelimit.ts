// shortcut: in-memory, so limits reset on restart and only work with one app process (our setup).
const hits = new Map<string, number[]>();

/** Records a hit and returns false when `key` already had `max` hits within `windowMs`. */
export function allow(key: string, max: number, windowMs: number, now = Date.now()): boolean {
	const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
	if (recent.length >= max) {
		hits.set(key, recent);
		return false;
	}
	recent.push(now);
	hits.set(key, recent);
	return true;
}

// Keep the map from growing forever with one-off keys.
setInterval(() => {
	const now = Date.now();
	for (const [key, times] of hits)
		if (times.every((t) => now - t > 24 * 3600_000)) hits.delete(key);
}, 3600_000).unref();
