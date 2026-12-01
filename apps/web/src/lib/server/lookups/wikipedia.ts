/**
 * Wikipedia and Commons: bio and photo (spec 007 research R5, DR-0005). A photo is kept only
 * with a clear free licence, and is copied into the mirror so a page never calls Wikimedia.
 */
import { sourceFetch, type LookupCtx } from './http.ts';

export interface Summary {
	extract: string;
	/** The article's own URL, shown as the bio's source. */
	page: string;
	/** The lead image's Commons file name, e.g. "Herman_Melville_by_Joseph_O_Eaton.jpg". */
	file?: string;
}

export interface PhotoLicence {
	licence: string;
	credit: string;
	/** The Commons file page. */
	source: string;
	/** About 400 px wide. */
	thumb: string;
}

/** The Commons file name inside an upload URL, thumbnail or original. */
export function fileFromUpload(url: string): string | undefined {
	const m = new URL(url).pathname.match(/\/commons\/(?:thumb\/)?[0-9a-f]\/[0-9a-f]{2}\/([^/]+)/);
	return m ? decodeURIComponent(m[1]) : undefined;
}

export async function summary(ctx: LookupCtx, title: string): Promise<Summary | null> {
	const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`;
	const res = await sourceFetch('wikipedia', url, ctx);
	if (!res.ok) return null;
	const j = (await res.json()) as {
		type?: string;
		extract?: string;
		originalimage?: { source: string };
		content_urls?: { desktop?: { page?: string } };
	};
	const page = j.content_urls?.desktop?.page;
	if (!j.extract || !page || j.type === 'disambiguation') return null;
	return {
		extract: j.extract,
		page,
		file: j.originalimage ? fileFromUpload(j.originalimage.source) : undefined
	};
}

const stripHtml = (html: string) =>
	html
		.replace(/<[^>]*>/g, '')
		.replace(/&amp;/g, '&')
		.replace(/&quot;/g, '"')
		.replace(/&#0?39;/g, "'")
		.replace(/\s+/g, ' ')
		.trim();

export async function licence(ctx: LookupCtx, file: string): Promise<PhotoLicence | null> {
	const q = new URLSearchParams({
		action: 'query',
		format: 'json',
		formatversion: '2',
		prop: 'imageinfo',
		iiprop: 'url|extmetadata',
		iiurlwidth: '400',
		iiextmetadatafilter: 'LicenseShortName|Artist',
		titles: `File:${file}`
	});
	const res = await sourceFetch('commons', `https://commons.wikimedia.org/w/api.php?${q}`, ctx);
	if (!res.ok) return null;
	const j = (await res.json()) as {
		query?: {
			pages?: {
				imageinfo?: {
					thumburl?: string;
					descriptionurl?: string;
					extmetadata?: Record<string, { value: string } | undefined>;
				}[];
			}[];
		};
	};
	const info = j.query?.pages?.[0]?.imageinfo?.[0];
	const name = info?.extmetadata?.LicenseShortName?.value;
	if (!info?.thumburl || !info.descriptionurl || !name) return null;
	const artist = stripHtml(info.extmetadata?.Artist?.value ?? '');
	return {
		licence: stripHtml(name),
		credit: artist || 'Unknown artist',
		source: info.descriptionurl,
		thumb: info.thumburl
	};
}

/** Public domain, CC0, CC BY or CC BY-SA only (DR-0005). */
export function isFreeLicence(name: string): boolean {
	const s = name.trim().toLowerCase().replace(/[-_]/g, ' ').replace(/\s+/g, ' ');
	if (s === 'public domain' || s === 'pd' || s.startsWith('pd ')) return true;
	if (s === 'cc0' || s.startsWith('cc0 ')) return true;
	return /^cc by( sa)?( \d(\.\d)?)?( [a-z]{2})?$/.test(s);
}

export async function fetchPhoto(
	ctx: LookupCtx,
	thumb: string
): Promise<{ bytes: ArrayBuffer; type: string } | null> {
	const res = await sourceFetch('commons', thumb, ctx, 'image/*');
	const type = res.headers.get('Content-Type') ?? '';
	if (!res.ok || !type.startsWith('image/')) return null;
	return { bytes: await res.arrayBuffer(), type };
}

export interface Intro {
	/** The whole introduction, paragraphs split by a blank line (spec 008 FR-027). */
	text: string;
	/** The article's title as Wikipedia shows it, and its URL. */
	title: string;
	page: string;
	/** The lead image's Commons file name. */
	file?: string;
}

/**
 * The article's introduction in plain text, at length, with its lead image: one request
 * (spec 008 amendment 2, A2-4). `null` for a missing page or a disambiguation page.
 */
export async function intro(ctx: LookupCtx, title: string): Promise<Intro | null> {
	const q = new URLSearchParams({
		action: 'query',
		format: 'json',
		formatversion: '2',
		prop: 'extracts|pageimages|info|pageprops',
		exintro: '1',
		explaintext: '1',
		piprop: 'original',
		inprop: 'url',
		ppprop: 'disambiguation',
		redirects: '1',
		titles: title
	});
	const res = await sourceFetch('wikipedia', `https://en.wikipedia.org/w/api.php?${q}`, ctx);
	if (!res.ok) return null;
	return parseIntro(await res.json());
}

export function parseIntro(json: unknown): Intro | null {
	const page = (
		json as {
			query?: {
				pages?: {
					title?: string;
					missing?: boolean;
					extract?: string;
					fullurl?: string;
					original?: { source: string };
					pageprops?: { disambiguation?: string };
				}[];
			};
		}
	).query?.pages?.[0];
	if (!page || page.missing || page.pageprops?.disambiguation !== undefined) return null;
	const text = (page.extract ?? '')
		.split(/\n+/)
		.map((p) => p.trim())
		.filter(Boolean)
		.join('\n\n');
	if (!text || !page.title || !page.fullurl?.startsWith('https://en.wikipedia.org/')) return null;
	return {
		text,
		title: page.title,
		page: page.fullurl,
		file: page.original ? fileFromUpload(page.original.source) : undefined
	};
}
