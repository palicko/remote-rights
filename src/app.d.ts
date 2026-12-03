import type { AuthSession, AuthUser } from '#lib/server/auth.ts';
import type { PageData as MoviePageData } from './routes/(app)/movie/[id]/$types';

declare global {
	namespace App {
		interface Locals {
			user: AuthUser | null;
			session: AuthSession | null;
		}
		interface PageState {
			/** Movie details shown as a sheet over the current page (shallow routing). */
			movie?: MoviePageData;
		}
	}
}

export {};
