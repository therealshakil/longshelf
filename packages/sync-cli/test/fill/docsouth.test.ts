import { describe, expect, it } from 'vitest';
import { DOCSOUTH_CREDIT, teiToXhtml, yearFrom } from '../../src/fill/docsouth.ts';

describe('yearFrom', () => {
	it('reads digits and Roman numerals, and nothing implausible', () => {
		expect(yearFrom('1851')).toBe('1851');
		expect(yearFrom('c1899.')).toBe('1899');
		expect(yearFrom('MDCCCXCIX')).toBe('1899');
		expect(yearFrom('MDCCLXXXIX')).toBe('1789');
		expect(yearFrom('n.d.')).toBeUndefined();
		expect(yearFrom('MM')).toBeUndefined();
	});
});

/**
 * A small TEI in DocSouth's shape. Its text is written for this test, after the structure of
 * `neh-brownbox-brownbox.xml` (DocSouth, CC BY 4.0, UNC University Library).
 */
const TEI = `<!DOCTYPE TEI.2 SYSTEM "http://docsouth.unc.edu/dtds/teixlite.dtd" [
<!ENTITY % external-entities SYSTEM "./extEntities.dtf">
<!ENTITY browncv SYSTEM "browncv.jpg" NDATA jpeg>
]>
<TEI.2>
  <teiHeader>
    <fileDesc>
      <titleStmt><title>A Test Narrative: Electronic Edition.</title></titleStmt>
      <sourceDesc><bibl><title>A Test Narrative</title><author>A. Writer</author>
        <imprint><pubPlace>Boston:</pubPlace><date>1851</date></imprint></bibl></sourceDesc>
    </fileDesc>
  </teiHeader>
  <text>
    <front>
      <div1><figure id="cover" entity="browncv"><head>Cover</head></figure></div1>
      <div1><figure id="frontis" entity="brownfp"><head>The arrival</head></figure></div1>
      <titlePage><docTitle><titlePart>A TEST NARRATIVE</titlePart></docTitle></titlePage>
    </front>
    <body>
      <div1>
        <head>CHAPTER I.</head>
        <p>The work was <sic corr="accomplished">accompished</sic> at last.<pb n="2"/></p>
        <lg><l>Some flowers <hi rend="italics">for others strew;</hi></l><l>And forget not &amp; more.</l></lg>
        <div2><head>A table</head>
          <table><row><cell>Year</cell><cell>Count</cell></row><row><cell>1870</cell><cell>43,404</cell></row></table>
        </div2>
      </div1>
    </body>
  </text>
</TEI.2>`;

describe('teiToXhtml (spec 008 FR-021, the DocSouth spike)', () => {
	const book = teiToXhtml(TEI);

	it('reads the title and year from the source header', () => {
		expect(book.title).toBe('A Test Narrative');
		expect(book.year).toBe('1851');
	});

	it('shows the correction for a printer error', () => {
		expect(book.xhtml).toContain('accomplished at last');
		expect(book.xhtml).not.toContain('accompished');
	});

	it('keeps a stanza line by line, with its emphasis and entities', () => {
		expect(book.xhtml).toContain(
			'<div class="lg"><p class="l">Some flowers <i>for others strew;</i></p><p class="l">And forget not &amp; more.</p></div>'
		);
	});

	it('keeps tables and nests headings by depth', () => {
		expect(book.xhtml).toContain('<h2>CHAPTER I.</h2>');
		expect(book.xhtml).toContain('<h3>A table</h3>');
		expect(book.xhtml).toContain('<td>43,404</td>');
	});

	it('takes the cover out of the pages, and lists every figure', () => {
		expect(book.cover).toBe('browncv');
		expect(book.figures).toEqual(['browncv', 'brownfp']);
		expect(book.xhtml).not.toContain('browncv.jpg');
	});

	it('shows a figure only when it was fetched', () => {
		expect(teiToXhtml(TEI, new Set()).xhtml).not.toContain('brownfp');
		expect(teiToXhtml(TEI, new Set(['brownfp'])).xhtml).toContain(
			'<img src="images/brownfp.jpg" alt="The arrival"/>'
		);
	});

	it('puts the UNC credit at the back, as the last thing in the book', () => {
		const end = book.xhtml.lastIndexOf('</body>');
		const credit = book.xhtml.lastIndexOf('CC BY 4.0');
		expect(credit).toBeGreaterThan(book.xhtml.indexOf('43,404'));
		expect(credit).toBeLessThan(end);
		expect(DOCSOUTH_CREDIT).toContain(
			'the University Library at the University of North Carolina at Chapel Hill'
		);
	});
});
