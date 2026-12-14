/**
 * Each page's own words as plain HTML (spec 016 FR-005 to FR-008, contracts/pages.md): what a
 * reader without scripts sees, and what a crawler reads. It says what the app's page says, from the
 * same fields. Nothing is written to fill a gap. Every value goes through `esc`.
 */
import { shortWorkList, sourceInfo, VOICE_KINDS, type Book } from '@longshelf/shared/library';
import type { AuthorDetails } from '@longshelf/shared/details';
import { fileHref } from '#lib/library/download-name.ts';
import {
	curlyQuotes,
	nameList,
	portraitCredit,
	publicationLine,
	publicBookTitle,
	voiceRelation
} from '#lib/library/format.ts';
import type { LibraryInfo } from '#lib/library/info.ts';
import type { ListedBook, Shelf } from './queries.ts';

export interface Page {
	/** Without the library's name, which the head adds; empty for home, which is only the name. */
	title: string;
	summary: string;
	/** The one address this page calls its own, without `?tab=` or `?sort=`. */
	path: string;
	image?: { path: string; alt: string };
	type?: 'book' | 'profile';
	body: string;
}

/** Writers' addresses by Calibre number. */
export type Addresses = Map<string, { slug: string; name: string }>;

/** HTML text and attribute values. */
export const esc = (value: string): string =>
	value.replace(
		/[&<>"']/g,
		(c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!
	);

const a = (href: string, text: string, rel?: string) =>
	`<a href="${esc(href)}"${rel ? ` rel="${rel}"` : ''}>${esc(text)}</a>`;
const p = (html: string) => (html ? `<p>${html}</p>` : '');
const ul = (items: string[]) => `<ul>${items.map((i) => `<li>${i}</li>`).join('')}</ul>`;
const part = (heading: string, html: string) => (html ? `<h2>${esc(heading)}</h2>${html}` : '');
const paragraphs = (text: string) =>
	text
		.split(/\n\s*\n/)
		.map((t) => t.trim())
		.filter(Boolean)
		.map((t) => p(esc(t)))
		.join('');
const plural = (n: number, one: string) => `${n.toLocaleString('en')} ${n === 1 ? one : `${one}s`}`;
const home = p(a('/', 'Library'));

/** Cut at a word, near what a search result shows. */
export function shorten(text: string, max = 160): string {
	const t = text.replace(/\s+/g, ' ').trim();
	if (t.length <= max) return t;
	const cut = t.slice(0, max - 1);
	return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), max / 2)).replace(/[\s,;:.–-]+$/, '')}…`;
}

const bookPath = (id: string) => `/book/${encodeURIComponent(id)}`;
export const writerPath = (slug: string) => `/library/authors/${encodeURIComponent(slug)}`;
export const shelfPath = (s: Pick<Shelf, 'kind' | 'slug'>) =>
	`/library/shelf/${s.kind}/${encodeURIComponent(s.slug)}`;

/** A writer's name, linked when they have a page here. */
const writerLink = (w: { id: string; name: string }, addresses: Addresses) => {
	const to = addresses.get(w.id);
	return to ? a(writerPath(to.slug), w.name) : esc(w.name);
};

const bookItem = (b: ListedBook, showWriters: boolean) =>
	a(bookPath(b.id), b.title) +
	(showWriters && b.authors.length ? ` by ${esc(nameList(b.authors.map((x) => x.name)))}` : '');

export function bookPage(
	{ book, epub }: { book: Book; epub: string | null },
	shelves: Shelf[],
	addresses: Addresses
): Page {
	const names = nameList(book.authors.map((x) => x.name));
	const byName = new Map([...addresses].map(([, w]) => [w.name, w.slug]));
	const source = sourceInfo(book.source);
	const voices = book.voices ?? [];
	const first = book.firstYear ? `, first published in ${book.firstYear}` : '';
	const body =
		home +
		`<h1>${esc(book.title)}</h1>` +
		(book.subtitle ? p(esc(book.subtitle)) : '') +
		p(`by ${book.authors.map((x) => writerLink(x, addresses)).join(', ') || 'Unknown author'}`) +
		p(esc(publicationLine(book))) +
		(epub
			? p(
					`${a(`/read/${encodeURIComponent(book.id)}`, 'Start reading', 'nofollow')} or ` +
						a(fileHref(book, 'EPUB', epub), 'download the EPUB', 'nofollow')
				)
			: '') +
		(book.description || !voices.length
			? part(
					'About this book',
					book.description
						? paragraphs(book.description)
						: p('There’s no description for this book yet.')
				)
			: '') +
		part(
			'In its time',
			voices
				.map((v) => {
					const slug = byName.get(v.who);
					return (
						`<blockquote cite="${esc(v.url)}"${v.lang ? ` lang="${esc(v.lang)}"` : ''}>` +
						v.text.map((t) => p(esc(curlyQuotes(t)))).join('') +
						'</blockquote>' +
						p(
							(slug ? a(writerPath(slug), v.who) : esc(v.who)) +
								(v.kind === 'preface' ? '' : ` in ${a(v.url, curlyQuotes(v.work))}`) +
								(v.note ? `. ${esc(curlyQuotes(v.note))}` : '') +
								`. ${esc(VOICE_KINDS[v.kind])}${esc(
									voiceRelation(v, book.firstYear).slice(VOICE_KINDS[v.kind].length)
								)}`
						)
					);
				})
				.join('')
		) +
		part(
			'Find more like it',
			shelves.length ? ul(shelves.map((s) => a(shelfPath(s), s.name))) : ''
		) +
		(source
			? part(
					'Edition',
					p(a(source.url, source.name)) +
						(source.credit ? p(esc(source.credit)) : '') +
						p(source.licenceUrl ? a(source.licenceUrl, source.licence) : esc(source.licence))
				)
			: '');
	return {
		title: publicBookTitle(book),
		summary: book.description
			? shorten(book.description)
			: shorten(
					`${book.title}${names ? ` by ${names}` : ''}${first}. Free to read online or download.`
				),
		path: bookPath(book.id),
		// The stored JPEG rather than the small WebP, which some previews can't show (research R7).
		image: book.cover && {
			path: `${book.cover.url.split('?')[0]}?size=full`,
			alt: book.cover.alt || `Cover of ${book.title}`
		},
		type: 'book',
		body
	};
}

export function writerPage(
	writer: { slug: string; name: string },
	details: AuthorDetails | null,
	books: ListedBook[],
	addresses: Addresses
): Page {
	const d: Partial<AuthorDetails> = details ?? {};
	const here = plural(books.length, 'book');
	const wikidata = d.links?.find((l) => l.label === 'Wikidata')?.href;
	const facts = wikidata ? ` · Facts from ${a(wikidata, 'Wikidata')}` : '';
	const works = shortWorkList(d.bibliography ?? []);
	const body =
		home +
		`<h1>${esc(writer.name)}</h1>` +
		p(`${d.lifeDates ? `${esc(d.lifeDates)} · ` : ''}${here} here`) +
		(d.bio
			? paragraphs(d.bio.text) +
				p(
					(d.bio.article
						? `From the Wikipedia article ${a(d.bio.source, d.bio.article)} · ` +
							a('https://creativecommons.org/licenses/by-sa/4.0/', d.bio.licence ?? 'CC BY-SA 4.0')
						: `Biography from ${a(d.bio.source, 'Wikipedia')}, CC BY-SA 4.0`) + facts
				)
			: '') +
		(d.portrait
			? p(
					`Portrait: ${esc(portraitCredit(d.portrait.credit))} · ` +
						(d.portrait.source ? a(d.portrait.source, d.portrait.licence) : esc(d.portrait.licence))
				)
			: '') +
		part('Books here', ul(books.map((b) => bookItem(b, false)))) +
		part(
			'Notable works',
			works.length
				? ul(
						works.map(
							(w) =>
								(w.href ? a(w.href, w.title) : esc(w.title)) + (w.year ? `, ${esc(w.year)}` : '')
						)
					)
				: ''
		) +
		part(
			'Life and places',
			d.places?.length
				? ul(d.places.map((x) => esc([x.year, x.label, x.place].filter(Boolean).join(' · '))))
				: ''
		) +
		part(
			'Related writers',
			d.related?.length
				? ul(
						d.related.map(
							(r) =>
								(r.authorId
									? writerLink({ id: r.authorId, name: r.name }, addresses)
									: r.href
										? a(r.href, r.name)
										: esc(r.name)) + (r.note ? `, ${esc(r.note)}` : '')
						)
					)
				: ''
		) +
		part(
			'Read more',
			(() => {
				const links = d.links?.filter((l) => l.label !== 'Wikidata') ?? [];
				return links.length ? ul(links.map((l) => a(l.href, l.label))) : '';
			})()
		);
	return {
		title: writer.name,
		summary: shorten(
			`${writer.name}${d.lifeDates ? `, ${d.lifeDates.replaceAll(' · ', ', ')}` : ''}. ${here} to read free online or download.`
		),
		path: writerPath(writer.slug),
		image: d.portrait && { path: d.portrait.url, alt: d.portrait.alt },
		type: 'profile',
		body
	};
}

export function shelfPage(shelf: Shelf, books: ListedBook[]): Page {
	const count = plural(books.length, 'book');
	const kind = shelf.kind === 'genre' ? 'genre' : 'collection';
	return {
		title: shelf.name,
		summary: shorten(
			`${shelf.name}: a ${kind} of ${count} to read free online or download, from ${books
				.slice(0, 3)
				.map((b) => b.title)
				.join('; ')}.`
		),
		path: shelfPath(shelf),
		body: home + `<h1>${esc(shelf.name)}</h1>` + p(count) + ul(books.map((b) => bookItem(b, true)))
	};
}

export function homePage(
	info: LibraryInfo,
	collections: Shelf[],
	genres: Shelf[],
	writers: { slug: string; name: string }[],
	books: number
): Page {
	const shelfList = (list: Shelf[]) =>
		list.length
			? ul(list.map((s) => `${a(shelfPath(s), s.name)}, ${plural(s.count, 'book')}`))
			: '';
	const line = info.tagline || info.name;
	return {
		title: '',
		summary: shorten(
			`${line}${line.endsWith('.') ? '' : '.'} ${plural(books, 'book')} by ${plural(writers.length, 'writer')}, free to read online or download. No account.`
		),
		path: '/',
		body:
			`<h1>${esc(line)}</h1>` +
			p(a('/about', `About ${info.name}`)) +
			part('Collections', shelfList(collections)) +
			part('Genres', shelfList(genres)) +
			part('Writers', writers.length ? ul(writers.map((w) => a(writerPath(w.slug), w.name))) : '')
	};
}
