/**
 * A public library's name, line and takedown address (spec 008 FR-013). They're the deployment's
 * settings (`LIBRARY_NAME`, `LIBRARY_TAGLINE`, `TAKEDOWN_CONTACT` in its wrangler config), so a
 * second public library can use the same pages. Pages render in the browser, so the server hook
 * writes them into the HTML shell as one meta tag, and the page reads them back from there.
 */
export interface LibraryInfo {
	name: string;
	tagline: string;
	takedown: string;
	/** Writers whose address isn't simply their name, by Calibre number (spec 016 R3). Rarely any. */
	addresses?: Record<string, string>;
}

/** What a library without these settings shows: the app's own name, nothing else. */
export const NO_INFO: LibraryInfo = { name: 'Longshelf', tagline: '', takedown: '' };

/** The placeholder in `src/app.html` the server hook fills in. */
export const INFO_PLACEHOLDER = '%longshelf.library%';

const text = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

/** The settings from the Worker's vars, falling back to the app's name. */
export function infoFromVars(vars: Partial<Record<string, unknown>>): LibraryInfo {
	return {
		name: text(vars.LIBRARY_NAME) || NO_INFO.name,
		tagline: text(vars.LIBRARY_TAGLINE),
		takedown: text(vars.TAKEDOWN_CONTACT)
	};
}

/** JSON made safe for a double-quoted HTML attribute. */
export function infoAttribute(info: LibraryInfo): string {
	return JSON.stringify(info)
		.replaceAll('&', '&amp;')
		.replaceAll('"', '&quot;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;');
}

/** Read back the meta tag's content; anything missing or unreadable gives NO_INFO's values. */
export function parseInfo(content: string | null | undefined): LibraryInfo {
	if (!content || content === INFO_PLACEHOLDER) return NO_INFO;
	try {
		const v = JSON.parse(content) as Partial<Record<string, unknown>>;
		return {
			name: text(v.name) || NO_INFO.name,
			tagline: text(v.tagline),
			takedown: text(v.takedown),
			...(v.addresses && typeof v.addresses === 'object'
				? { addresses: v.addresses as Record<string, string> }
				: {})
		};
	} catch {
		return NO_INFO;
	}
}

/** The subject and body of a takedown email, with the page's three questions already in it. */
export const TAKEDOWN_DRAFT = `subject=${encodeURIComponent('Takedown request')}&body=${encodeURIComponent(
	'Book: \r\n\r\nWhy (if it’s copyright, which country): \r\n\r\nHow I’m connected to it: \r\n'
)}`;

/** This library's info, from the page's meta tag. */
export function libraryInfo(): LibraryInfo {
	if (typeof document === 'undefined') return NO_INFO;
	return parseInfo(
		document.querySelector('meta[name="longshelf-library"]')?.getAttribute('content')
	);
}
