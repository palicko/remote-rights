const languages = new Intl.DisplayNames(['en'], { type: 'language' });

/** "en" → "English"; unknown codes come back as-is. */
export function languageName(code: string | null | undefined): string {
	if (!code) return '';
	try {
		return languages.of(code) ?? code;
	} catch {
		return code;
	}
}

/** 166 → "2h 46m". */
export function runtimeLabel(minutes: number | null | undefined): string {
	if (!minutes) return '';
	const h = Math.floor(minutes / 60);
	const m = minutes % 60;
	return h ? `${h}h${m ? ` ${m}m` : ''}` : `${m}m`;
}
