/**
 * A small made-up EPUB for the print page tests (spec 013). Like Project Gutenberg's books, it has
 * an EPUB 3 contents and keeps its page list in the older NCX, where the engine doesn't look.
 */
import { crc32 } from 'node:zlib';

/** An uncompressed zip, which is all an EPUB needs. */
function zip(files: [string, string][]): Buffer {
	const body: Buffer[] = [];
	const index: Buffer[] = [];
	let offset = 0;
	for (const [path, text] of files) {
		const name = Buffer.from(path);
		const data = Buffer.from(text);
		const shared = Buffer.alloc(26); // Version, flags, method, date, CRC, sizes, name length.
		shared.writeUInt16LE(20, 0);
		shared.writeUInt16LE(0x21, 8);
		shared.writeUInt32LE(crc32(data), 10);
		shared.writeUInt32LE(data.length, 14);
		shared.writeUInt32LE(data.length, 18);
		shared.writeUInt16LE(name.length, 22);
		const at = Buffer.alloc(14);
		at.writeUInt32LE(offset, 10);
		index.push(Buffer.from('PK\x01\x02\x14\x00', 'latin1'), shared, at, name);
		const entry = Buffer.concat([Buffer.from('PK\x03\x04', 'latin1'), shared, name, data]);
		body.push(entry);
		offset += entry.length;
	}
	const directory = Buffer.concat(index);
	const end = Buffer.alloc(22);
	end.write('PK\x05\x06', 'latin1');
	end.writeUInt16LE(files.length, 8);
	end.writeUInt16LE(files.length, 10);
	end.writeUInt32LE(directory.length, 12);
	end.writeUInt32LE(offset, 16);
	return Buffer.concat([...body, directory, end]);
}

const words = (n: number) =>
	'The boat came in at dusk and nobody on the quay looked up from the nets. '.repeat(n);
/** A chapter's first page starts above its heading, as in a printed book. */
const leaf = (page: string, i: number, title: string) =>
	`<span id="p${page}"></span>${i ? '' : `<h1>${title}</h1>`}<p>${words(24)}</p>`;
const doc = (title: string, body: string) =>
	`<?xml version="1.0" encoding="utf-8"?><html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="en"><head><title>${title}</title></head><body>${body}</body></html>`;

/** File, heading and the print pages that start in it. Page 4 is blank, so the list skips it. */
const PARTS: [string, string, string[]][] = [
	['cover', 'A Note', []],
	['preface', 'Preface', ['ix', 'x']],
	['one', 'Chapter One', ['1', '2', '3']],
	['two', 'Chapter Two', ['5', '6', '7']],
	['notes', 'Notes', []]
];

/** `broken` gives every entry the same label, as some shop files do (FR-021). */
export function printBook({ broken = false } = {}): Buffer {
	const pages = PARTS.flatMap(([file, , list]) => list.map((page) => ({ file, page })));
	const ncx = `<?xml version="1.0" encoding="utf-8"?><ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1"><head/><docTitle><text>Quay</text></docTitle><navMap><navPoint id="n1"><navLabel><text>Preface</text></navLabel><content src="preface.xhtml"/></navPoint></navMap><pageList>${pages
		.map(
			({ file, page }) =>
				`<pageTarget type="normal"><navLabel><text>[Pg ${broken ? '1' : page}]</text></navLabel><content src="${file}.xhtml#p${page}"/></pageTarget>`
		)
		.join('')}</pageList></ncx>`;
	const nav = doc(
		'Contents',
		`<nav epub:type="toc"><ol>${PARTS.map(([file, title]) => `<li><a href="${file}.xhtml">${title}</a></li>`).join('')}</ol></nav>`
	);
	const opf = `<?xml version="1.0" encoding="utf-8"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="id">longshelf-test-quay</dc:identifier><dc:title>Quay</dc:title><dc:language>en</dc:language><meta property="dcterms:modified">2026-01-01T00:00:00Z</meta></metadata><manifest><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/><item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>${PARTS.map(([file]) => `<item id="${file}" href="${file}.xhtml" media-type="application/xhtml+xml"/>`).join('')}</manifest><spine toc="ncx">${PARTS.map(([file]) => `<itemref idref="${file}"/>`).join('')}</spine></package>`;
	return zip([
		['mimetype', 'application/epub+zip'],
		[
			'META-INF/container.xml',
			'<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>'
		],
		['OEBPS/content.opf', opf],
		['OEBPS/nav.xhtml', nav],
		['OEBPS/toc.ncx', ncx],
		...PARTS.map(([file, title, list]): [string, string] => [
			`OEBPS/${file}.xhtml`,
			doc(
				title,
				list.map((page, i) => leaf(page, i, title)).join('') ||
					`<h1>${title}</h1><p>${words(24)}</p>`
			)
		])
	]);
}
