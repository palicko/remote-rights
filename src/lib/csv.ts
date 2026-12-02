/** RFC 4180-ish CSV: quoted fields, "" escapes, commas and newlines inside quotes, BOM, CRLF. */
export function parseCsv(text: string): string[][] {
	const rows: string[][] = [];
	let row: string[] = [];
	let field = '';
	let quoted = false;
	const s = text.replace(/^﻿/, '');
	for (let i = 0; i < s.length; i++) {
		const c = s[i];
		if (quoted) {
			if (c !== '"') field += c;
			else if (s[i + 1] === '"') field += s[i++];
			else quoted = false;
		} else if (c === '"') quoted = true;
		else if (c === ',') {
			row.push(field);
			field = '';
		} else if (c === '\n' || c === '\r') {
			if (c === '\r' && s[i + 1] === '\n') i++;
			row.push(field);
			rows.push(row);
			row = [];
			field = '';
		} else field += c;
	}
	if (field || row.length) rows.push([...row, field]);
	return rows.filter((r) => r.some((f) => f !== ''));
}

const MOVIE_TYPES = ['movie', 'tvmovie'];

/**
 * IMDb list export → unique movie `tt` IDs. Old exports say "Movie"/"TV Movie", newer ones
 * "movie"/"tvMovie"; series, episodes and the rest are counted as skipped.
 */
export function parseImdbExport(text: string): { ids: string[]; skipped: number } {
	const [header, ...rows] = parseCsv(text);
	const col = (name: string) => header?.findIndex((h) => h.trim().toLowerCase() === name) ?? -1;
	const constCol = col('const');
	const typeCol = col('title type');
	if (constCol < 0) throw new Error('This doesn’t look like an IMDb export (no “Const” column).');
	const ids = new Set<string>();
	let skipped = 0;
	for (const r of rows) {
		const id = r[constCol]?.trim() ?? '';
		const type = typeCol < 0 ? 'movie' : (r[typeCol] ?? '').toLowerCase().replace(/\s/g, '');
		if (!/^tt\d+$/.test(id) || !MOVIE_TYPES.includes(type)) skipped++;
		else ids.add(id);
	}
	return { ids: [...ids], skipped };
}
