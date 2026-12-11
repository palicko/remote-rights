import { fail } from '@sveltejs/kit';
import { parseImdbExport } from '#lib/csv.ts';
import { importStatus, startImport } from '#lib/server/import.ts';

// About 10k ratings rows. Raising it means raising BODY_SIZE_LIMIT in compose.yaml on the server too.
const MAX_BYTES = 2 * 1024 * 1024;

export const load = ({ locals }) => ({ status: importStatus(locals.user!.id) });

export const actions = {
	default: async ({ request, locals }) => {
		const file = (await request.formData()).get('file');
		if (!(file instanceof File) || !file.size)
			return fail(400, { message: 'Choose a CSV file first.' });
		if (file.size > MAX_BYTES)
			return fail(413, { message: 'That file is over 2 MB. Is it the right export?' });
		try {
			const { ids, skipped, ratedAt } = parseImdbExport(await file.text());
			if (!ids.length && !skipped) return fail(400, { message: 'The file has no movies in it.' });
			startImport(locals.user!.id, ids, skipped, ratedAt);
		} catch (e) {
			return fail(400, { message: e instanceof Error ? e.message : 'Couldn’t read that file.' });
		}
	}
};
