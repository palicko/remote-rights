import { EventEmitter } from 'node:events';

// In-process pub/sub for SSE. One Node process (adapter-node), so no broker is needed.
const bus = new EventEmitter();
bus.setMaxListeners(0);

/** Tells each user's open tabs that something they can see changed. */
export function ping(userIds: string[], reason: string) {
	for (const id of new Set(userIds)) bus.emit(`user:${id}`, reason);
}

export function listen(userId: string, fn: (reason: string) => void) {
	bus.on(`user:${userId}`, fn);
	return () => void bus.off(`user:${userId}`, fn);
}
