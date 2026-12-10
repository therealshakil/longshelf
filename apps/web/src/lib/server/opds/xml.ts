/**
 * OPDS 1.2 documents as text (spec 009, contracts/opds.md, research R1): template strings and one
 * escape function, no XML library. Every href is root-relative (R2), so a page doesn't depend on
 * the address it was reached at.
 */
import { sourceInfo, type Book } from '@longshelf/shared/library';
import { downloadName, fileHref } from '#lib/library/download-name.ts';
import { FILE_TYPES } from '#lib/server/mirror/serve.ts';

export const PAGE_SIZE = 25;

const PROFILE = 'application/atom+xml;profile=opds-catalog';
export const NAVIGATION = `${PROFILE};kind=navigation`;
export const ACQUISITION = `${PROFILE};kind=acquisition`;
export const OPENSEARCH = 'application/opensearchdescription+xml';

const REL = {
	image: 'http://opds-spec.org/image',
	thumbnail: 'http://opds-spec.org/image/thumbnail',
	openAccess: 'http://opds-spec.org/acquisition/open-access'
};

/** XML text and attribute values: the five specials escaped, characters XML 1.0 forbids dropped. */
export function esc(value: string): string {
	return value
		.replace(/[^\t\n\r -퟿-�\u{10000}-\u{10FFFF}]/gu, '')
		.replace(
			/[&<>"']/g,
			(c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]!
		);
}

export interface Link {
	rel: string;
	href: string;
	type: string;
	title?: string;
}

const link = (l: Link) =>
	`<link rel="${esc(l.rel)}" href="${esc(l.href)}" type="${esc(l.type)}"${l.title ? ` title="${esc(l.title)}"` : ''}/>`;

/** A page of a paged list; `total` counts every item, not just this page. */
export interface Paging {
	page: number;
	total: number;
	/** The list's path with its query but without `page`, e.g. `/opds/search?q=war`. */
	base: string;
}

const withPage = (base: string, page: number) =>
	page === 1 ? base : `${base}${base.includes('?') ? '&' : '?'}page=${page}`;

function pagingLinks(p: Paging, type: string): string {
	const last = Math.max(1, Math.ceil(p.total / PAGE_SIZE));
	const out = [link({ rel: 'first', href: withPage(p.base, 1), type })];
	if (p.page > 1)
		out.push(link({ rel: 'previous', href: withPage(p.base, Math.min(p.page - 1, last)), type }));
	if (p.page < last) out.push(link({ rel: 'next', href: withPage(p.base, p.page + 1), type }));
	out.push(link({ rel: 'last', href: withPage(p.base, last), type }));
	return (
		out.join('') +
		`<opensearch:totalResults>${p.total}</opensearch:totalResults>` +
		`<opensearch:itemsPerPage>${PAGE_SIZE}</opensearch:itemsPerPage>`
	);
}

export interface FeedParts {
	kind: 'navigation' | 'acquisition';
	/** This page's path and query, e.g. `/opds/authors/12?page=2`. Used for `self` and `id`. */
	path: string;
	title: string;
	subtitle?: string;
	/** The library's name (`LIBRARY_NAME`); also the feed's author. */
	library: string;
	updated: string;
	/** The parent feed, when there is one. */
	up?: string;
	paging?: Paging;
	entries: string[];
}

/** A slug of the library's name for `urn:` ids, so two libraries never share an id. */
export const librarySlug = (name: string) =>
	name
		.normalize('NFD')
		.replace(/\p{M}/gu, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '') || 'library';

export function feed(f: FeedParts): string {
	const type = f.kind === 'navigation' ? NAVIGATION : ACQUISITION;
	const links = [
		link({ rel: 'self', href: f.path, type }),
		link({ rel: 'start', href: '/opds', type: NAVIGATION }),
		...(f.up ? [link({ rel: 'up', href: f.up, type: NAVIGATION })] : []),
		link({ rel: 'search', href: '/opds/opensearch.xml', type: OPENSEARCH, title: 'Search' })
	].join('');
	return (
		'<?xml version="1.0" encoding="utf-8"?>\n' +
		'<feed xmlns="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/terms/" ' +
		'xmlns:opds="http://opds-spec.org/2010/catalog" xmlns:opensearch="http://a9.com/-/spec/opensearch/1.1/">' +
		`<id>urn:longshelf:${librarySlug(f.library)}:${esc(f.path)}</id>` +
		`<title>${esc(f.title)}</title>` +
		(f.subtitle ? `<subtitle>${esc(f.subtitle)}</subtitle>` : '') +
		`<updated>${esc(f.updated)}</updated>` +
		`<author><name>${esc(f.library)}</name></author>` +
		links +
		(f.paging ? pagingLinks(f.paging, type) : '') +
		f.entries.join('') +
		'</feed>'
	);
}

/** A way into the books: one subsection link to an acquisition (or navigation) feed. */
export function navEntry(e: {
	library: string;
	href: string;
	title: string;
	content: string;
	updated: string;
	kind?: 'navigation' | 'acquisition';
}): string {
	return (
		'<entry>' +
		`<title>${esc(e.title)}</title>` +
		`<id>urn:longshelf:${librarySlug(e.library)}:${esc(e.href)}</id>` +
		`<updated>${esc(e.updated)}</updated>` +
		`<content type="text">${esc(e.content)}</content>` +
		link({
			rel: 'subsection',
			href: e.href,
			type: e.kind === 'navigation' ? NAVIGATION : ACQUISITION
		}) +
		'</entry>'
	);
}

export interface FeedFile {
	format: string;
	sha256: string;
	size: number;
}

export interface FeedBook {
	book: Book;
	files: FeedFile[];
	cover: string | null;
	updated: string;
}

const SUMMARY_MAX = 1000;

/** Plain text cut at a word, with an ellipsis when cut. */
export function cut(text: string, max = SUMMARY_MAX): string {
	const t = text.trim();
	if (t.length <= max) return t;
	const at = t.lastIndexOf(' ', max - 1);
	return `${t.slice(0, at > max / 2 ? at : max - 1).trimEnd()}…`;
}

/** "EPUB", "Kobo EPUB (KEPUB)", or the format's own name. */
export const formatTitle = (format: string) =>
	format === 'KEPUB' ? 'Kobo EPUB (KEPUB)' : format.toUpperCase();

/** A book's media type, from the same table the file route answers with. */
export const fileType = (book: Book, format: string) =>
	FILE_TYPES[downloadName(book, format).split('.').pop()!.toLowerCase()] ??
	'application/octet-stream';

/** The credit a book carries (spec 008 FR-012, spec 009 FR-009), as one plain line. */
export function creditLine(book: Book): string | null {
	const s = sourceInfo(book.source);
	if (!s) return null;
	return `From ${s.name}. ${s.licence}${s.credit ? `. Credit: ${s.credit}` : ''}.`.replace(
		/\.\./g,
		'.'
	);
}

/** One complete book entry (contracts/opds.md, "Book entries"). */
export function bookEntry(library: string, b: FeedBook): string {
	const { book } = b;
	const source = sourceInfo(book.source);
	const credit = creditLine(book);
	const title = book.subtitle ? `${book.title}: ${book.subtitle}` : book.title;
	// Only a known first year (spec 008 FR-054): an edition year never passes as one.
	const year = book.firstYear;
	return (
		'<entry>' +
		`<title>${esc(title)}</title>` +
		`<id>urn:longshelf:${librarySlug(library)}:book:${esc(book.id)}</id>` +
		`<updated>${esc(b.updated)}</updated>` +
		book.authors
			.map(
				(a) =>
					`<author><name>${esc(a.name)}</name><uri>/opds/authors/${encodeURIComponent(a.id)}</uri></author>`
			)
			.join('') +
		(book.language ? `<dc:language>${esc(book.language)}</dc:language>` : '') +
		(year ? `<dc:issued>${esc(year)}</dc:issued>` : '') +
		(book.description ? `<summary type="text">${esc(cut(book.description))}</summary>` : '') +
		(book.genres ?? []).map((g) => `<category term="${esc(g)}" label="${esc(g)}"/>`).join('') +
		(source
			? `<rights>${esc(source.credit ? `${source.licence}. ${source.credit}` : source.licence)}</rights>`
			: '') +
		(credit ? `<content type="text">${esc(credit)}</content>` : '') +
		(b.cover
			? link({ rel: REL.image, href: `/api/covers/${b.cover}?size=full`, type: 'image/jpeg' }) +
				link({ rel: REL.thumbnail, href: `/api/covers/${b.cover}`, type: 'image/webp' })
			: '') +
		link({
			rel: 'alternate',
			href: `/book/${encodeURIComponent(book.id)}`,
			type: 'text/html',
			title: 'On the website'
		}) +
		b.files
			.map(
				(f) =>
					`<link rel="${REL.openAccess}" href="${esc(fileHref(book, f.format, f.sha256))}" type="${esc(fileType(book, f.format))}" length="${f.size}" title="${esc(formatTitle(f.format))}"/>`
			)
			.join('') +
		'</entry>'
	);
}
