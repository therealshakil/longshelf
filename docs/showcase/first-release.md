# Showcase first release

The books for the first public release of the showcase (spec 008, FR-014).
Built 2026-11-28 from [`african-descent-candidates.csv`](african-descent-candidates.csv)
with [`scripts/first_release.py`](scripts/first_release.py).
Every book: [`first-release.csv`](first-release.csv).

## The rule

As many books as possible (owner, 2026-11-28), both as a resource and to test the platform.
So the first release takes every cleared book that is ready to read,
not a hand-picked few.
Notable works are flagged so they can be featured, and none is left out for being obscure.

- **Cleared** means public domain in the US under [DR-0011](../decisions/DR-0011-showcase-copyright-rule.md).
- **Ready to read** means a text edition: Standard Ebooks, Project Gutenberg or DocSouth.
- **One edition per work**, best first: Standard Ebooks, then DocSouth, then Gutenberg.
  A translation and its original are both kept, and so is each volume of a long novel.
- **Author only** (owner, 2026-11-25): no books the person only edited, translated or introduced.

## The numbers

- **451 books** in the first batch, by 123 authors.
  - 62 from Standard Ebooks, 34 from DocSouth, 355 from Gutenberg.
  - Two DocSouth reports were taken out on 2026-11-29: Du Bois edited them (author-only rule).
  - 135 are notable works named by the canons below.
- **Nine languages**, which tests the reader and search beyond English:
  English 319, French 61, Finnish 33, Italian 17, Portuguese 14, Spanish 3, Esperanto 2,
  Russian 1, Dutch 1.
- **Forms** the platform hasn't been tried on much: poetry collections, plays
  (Grimké's *Rachel*, Hughes and Hurston's *The Mule-Bone*, Pushkin's *Boris Godunov*)
  and multi-volume novels (Dumas in French, in four tomes).
- **1,232 more** are HathiTrust page scans of cleared books.
  They wait for a later batch, because each needs OCR text or an EPUB first.

## DocSouth editions

DocSouth has no EPUBs, so its 34 books are made from its TEI/XML (checked 2026-11-29,
`docs/PLAN.md` spike log).
Only three have another clean edition (Gutenberg): Chesnutt's *Frederick Douglass*, Flipper's
*The Colored Cadet at West Point* and W. W. Brown's *Three Years in Europe*.

- **Text:** high quality. Half were double-keyed, half OCR'd and then proofread against the print.
  A scan for OCR errors found almost none (for example "wouId" in Loguen).
- **Printer's errors** are marked with corrections, so the EPUB shows the corrected word.
- **Structure** survives: chapters, letters, poems line by line, and tables.
- **Illustrations and original covers** aren't in the data, but the Wayback Machine has them.
- **Licence:** the 2014 data readme says CC BY 4.0, crediting the UNC University Library.
  Each file still carries an older 2004 notice ("free for research, teaching and personal use").
  The newer, explicit licence is the one followed.

## How notable works were chosen

A book is flagged notable when diaspora scholarship or a diaspora-run institution names it.
The tags in `first-release.csv`:

| Tag | Source |
|---|---|
| N | *The Norton Anthology of African American Literature*, eds. Gates and McKay; 3rd ed. Gates and Smith, 2014 ([contents](https://masonlibraries.gmu.edu/dscff/s/aaaw/item/2050)) |
| S | The Schomburg Library of Nineteenth-Century Black Women Writers, gen. ed. Gates, Oxford and the Schomburg Center, 1988 ([NYPL guide](https://libguides.nypl.org/african-american-women-writers-of-the-19th-Century/JBH-research-and-reference-division)) |
| B | Black British writing before 1900: Equiano, Sancho, Prince, Seacole |
| C | The Caribbean canon: J. J. Thomas, McKay, Walrond, Maran |
| A | Early African writing in English: Casely Hayford, Plaatje, Africanus Horton ([Ethiopia Unbound](https://en.wikipedia.org/wiki/Ethiopia_Unbound)) |
| L | Afro-Latin American writing, including [Literafro](https://www.letras.ufmg.br/literafro/) (UFMG) for Afro-Brazilian writers |
| E | Writers of African descent in Europe: Pushkin, Dumas |
| D | Black studies and Black press classics: Woodson, Harrison, Henson, Du Bois's histories |

ASSUMPTION: neither the Norton nor the Schomburg series publishes a full contents list online.
The N and S flags come from the partial lists found (linked above) and from their well-known
contents, so a few may be missed or wrong. Check against a library copy when convenient.

## Highlights, by region

**North America.**
The slave narratives (Douglass, Jacobs, Northup, Bibb, Pennington, Henson, the Crafts,
Sojourner Truth), the first novels (Brown's *Clotel*, Wilson's *Our Nig*, Harper's *Iola Leroy*,
Griggs's *Imperium in Imperio*, Hopkins's three novels), Cooper, Wells, Du Bois, Chesnutt, Dunbar,
and the Harlem Renaissance (Toomer, McKay, Larsen, Fauset, Cullen, Hughes, Thurman, Fisher,
White, Hurston).
Obscure but important: Jarena Lee's *Religious Experience*, Susie King Taylor's
*Reminiscences*, George Moses Horton's *The Hope of Liberty*, David Walker's *Appeal*,
Hubert Harrison's *When Africa Awakes*.

**Britain and the Caribbean.**
Equiano, Sancho, Mary Prince, Mary Seacole, J. J. Thomas's *Froudacity*, Walrond's *Tropic Death*.

**Latin America.**
Machado de Assis in Portuguese (*Dom Casmurro*, *Memórias Póstumas de Brás Cubas*,
*Quincas Borba* and more), Lima Barreto's *Triste Fim de Policarpo Quaresma*.

**Europe.**
Pushkin in six languages (Russian, English, French, Italian, Finnish, Esperanto),
Dumas in French, English, Italian and Finnish.

**Africa.**
Sol Plaatje's *Native Life in South Africa*. This is the thinnest region by far.

## Balance

Dumas and Pushkin make up most of the 186 European books.
That's fine for a test of size and languages, but it tilts the shelf.
The library page can feature notable works first, so the collection reads as intended.
That's a design question for the mocks.

## Still to find

Notable works not in the candidate list, or only as leads.
Gutenberg was down for maintenance on 2026-11-28, so these weren't rechecked there.

- **Africa:** Casely Hayford, *Ethiopia Unbound* (1911); Edward Blyden, *Christianity, Islam
  and the Negro Race* (1887); Samuel Ajayi Crowther's journals; Plaatje's *Mhudi* (1930, scan only).
  Try archive.org and Wikisource.
- **Caribbean:** Anténor Firmin, *De l'égalité des races humaines* (1885, try Gallica);
  McKay, *Songs of Jamaica* (1912); René Maran, *Batouala* (1921, scan only).
- **Latin America:** Maria Firmina dos Reis, *Úrsula* (1859); Luiz Gama,
  *Primeiras Trovas Burlescas* (1859); Cruz e Sousa, *Broquéis* (1893, a lead);
  Juan Francisco Manzano, *Poems by a Slave* (1840, a lead).
  Try Brazil's [Domínio Público](http://www.dominiopublico.gov.br) and the Biblioteca Nacional Digital.
- **North America:** Martin Delany, *Blake* (1859); Maria W. Stewart's *Productions* (1835);
  Woodson, *The Negro in Our History* (1922); Larsen, *Passing* (1929);
  James Weldon Johnson, *God's Trombones* (1927, a lead); Garvey, *Philosophy and Opinions*
  (1923, a lead); Fenton Johnson and Georgia Douglas Johnson's early poems (leads).
- **Europe:** Ottobah Cugoano, *Thoughts and Sentiments* (1787, a lead); Juan Latino (a lead);
  Jacobus Capitein.
- **1 January 2027:** books first published in 1931 join, including Schuyler's *Black No More*
  and Mofolo's *Chaka* in English.
