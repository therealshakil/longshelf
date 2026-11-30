"""Build the showcase first-release list from the candidate CSV.

Usage: python3 -I first_release.py african-descent-candidates.csv first-release.csv

Keeps every cleared book that is ready to read (Standard Ebooks, Gutenberg, DocSouth), one
edition per work, best edition first. Volumes and languages are kept apart, so a French original
and its English translation are both kept, and so is each volume of a multi-volume novel.
HathiTrust page scans are listed as a later batch (they need OCR or an EPUB first).
Notable works (CANON) are flagged, with the diaspora-curated source that names them.
"""
import csv, re, sys, unicodedata

SRC_RANK = {"Standard Ebooks": 0, "DocSouth": 1, "Project Gutenberg": 2, "HathiTrust": 3}

# Canon sources (tags):
#   N  Norton Anthology of African American Literature (Gates & McKay; 3rd ed. Gates & Smith, 2014)
#   S  Schomburg Library of Nineteenth-Century Black Women Writers (Gates, gen. ed., OUP 1988-91)
#   B  Black British writing (Equiano, Sancho, Prince, Seacole: the "Black Britain" canon)
#   C  Caribbean canon (Thomas, McKay, Walrond, Maran)
#   A  African canon in English (Casely Hayford, Plaatje, Blyden, Horton)
#   L  Afro-Latin American canon, incl. Literafro (UFMG) for Afro-Brazilian writers
#   E  Writers of African descent in Europe (Pushkin, Dumas, Capitein, Juan Latino)
#   D  Black-press and Black-studies classics (Woodson, Harrison, Garvey, Henson)
CANON = [
    ("wheatley", "poems on various", "N S"), ("equiano", "interesting narrative", "N B"),
    ("cugoano", "thoughts", "B"), ("sancho", "letters", "B"), ("walker", "appeal", "N"),
    ("douglass", "narrative of the life", "N"), ("douglass", "my bondage", "N"),
    ("douglass", "heroic slave", "N"), ("douglass", "life and times", "N"),
    ("jacobs", "incidents", "N S"), ("northup", "twelve years", "N"), ("brown", "clotel", "N"),
    ("brown", "narrative of william", "N"), ("wilson", "our nig", "N S"), ("delany", "condition", "N"),
    ("delany", "blake", "N"), ("craft", "thousand miles", "N"), ("prince", "history of mary prince", "B"),
    ("truth", "narrative of sojourner", "N S"), ("henson", "life of josiah", "N"),
    ("pennington", "fugitive blacksmith", "N"), ("horton", "hope of liberty", "N"),
    ("lee", "religious experience", "N S"), ("seacole", "wonderful adventures", "B S"),
    ("keckley", "behind the scenes", "N S"), ("still", "underground", "N"),
    ("harper", "iola leroy", "N S"), ("harper", "poems", "N S"), ("cooper", "voice from the south", "N S"),
    ("wells", "southern horrors", "N"), ("wells", "red record", "N"), ("taylor", "reminiscences", "S"),
    ("hopkins", "contending forces", "N S"), ("hopkins", "of one blood", "N S"),
    ("hopkins", "hagar", "S"), ("hopkins", "winona", "S"), ("bibb", "narrative", "N"),
    ("washington", "up from slavery", "N"), ("du bois", "souls of black folk", "N"),
    ("du bois", "darkwater", "N"), ("du bois", "quest of the silver", "N"),
    ("du bois", "suppression", "D"), ("du bois", "philadelphia negro", "D"),
    ("chesnutt", "conjure woman", "N"), ("chesnutt", "marrow", "N"), ("chesnutt", "wife of his youth", "N"),
    ("chesnutt", "house behind", "N"), ("chesnutt", "colonel", "N"),
    ("dunbar", "lyrics of lowly", "N"), ("dunbar", "sport of the gods", "N"), ("dunbar", "majors and minors", "N"),
    ("dunbar", "folks from dixie", "N"), ("griggs", "imperium", "N"),
    ("johnson", "autobiography of an ex", "N"), ("johnson", "fifty years", "N"),
    ("dunbar nelson", "violets", "N S"), ("dunbar nelson", "goodness of st", "N S"),
    ("braithwaite", "lyrics of life", "N"), ("harrison", "when africa awakes", "D"),
    ("woodson", "education of the negro", "D"), ("woodson", "century of negro migration", "D"),
    ("toomer", "cane", "N"), ("mckay", "harlem shadows", "N C"), ("mckay", "home to harlem", "N C"),
    ("mckay", "banjo", "N C"), ("mckay", "constab ballads", "C"), ("larsen", "quicksand", "N"),
    ("larsen", "passing", "N"), ("fauset", "there is confusion", "N"), ("fauset", "plum bun", "N"),
    ("cullen", "color", "N"), ("cullen", "copper sun", "N"), ("cullen", "black christ", "N"),
    ("hughes", "weary blues", "N"), ("hughes", "fine clothes", "N"), ("hughes", "not without laughter", "N"),
    ("thurman", "blacker the berry", "N"), ("fisher", "walls of jericho", "N"),
    ("white", "fire in the flint", "N"), ("white", "flight", "N"), ("walrond", "tropic death", "N C"),
    ("hurston", "their eyes", "N"), ("hurston", "mule bone", "N"), ("grimke", "rachel", "N"),
    ("georgia douglas johnson", "bronze", "N"), ("henson", "negro explorer", "D"),
    ("thomas", "froudacity", "C"), ("maran", "batouala", "C"), ("placido", "", "L"),
    ("plaatje", "native life", "A"), ("plaatje", "mhudi", "A"), ("horton", "west african countries", "A"),
    ("machado", "", "L"), ("barreto", "", "L"), ("pushkin", "", "E"),
    ("dumas", "monte cristo", "E"), ("dumas", "trois mousquetaires", "E"),
    ("dumas", "three musketeers", "E"), ("dumas", "vingt ans", "E"), ("dumas", "twenty years", "E"),
    ("dumas", "vicomte de bragelonne", "E"), ("dumas", "reine margot", "E"),
    ("dumas", "queen margot", "E"), ("dumas", "tulipe noire", "E"), ("dumas", "black tulip", "E"),
    ("dumas", "georges", "E"),
]

# Books the person edited rather than wrote (owner rule, 2026-11-25), found after the candidate list was
# built. Matched on the start of the source URL's path.
EXCLUDE = {
    "docsouth.unc.edu/church/morals/": "edited by Du Bois and Dill (TEI <editor>), 2026-11-29",
    "docsouth.unc.edu/church/duboisau/": "edited by Du Bois (TEI <editor>), 2026-11-29",
}

VOLUME = re.compile(r"\b(tome|volume|vol|part|partie|book|livre|band)\.?\s*([0-9ivxlc]+)\b", re.I)


def fold(s):
    s = (s or "").replace("’", "'")
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9 ]+", " ", s)


def work_key(r):
    t = fold(re.split(r"[:;(]|, or\b|\bor,", r["title"])[0])
    words = [w for w in t.split() if w not in ("the", "a", "an", "le", "la", "les", "l")][:5]
    vol = VOLUME.search(fold(r["title"]))
    return (fold(r["author"]).strip(), " ".join(words), r["lang"], vol.group(2) if vol else "")


def source(r):
    return r["source"].split(" (")[0]


def canon_tag(r):
    a, t = fold(r["author"]), fold(r["title"])
    tags = {tag for skey, tkey, tags_ in CANON if skey in a and (not tkey or tkey in t) for tag in tags_.split()}
    return " ".join(sorted(tags))


def form(r):
    t = fold(r["title"])
    if re.search(r"\b(poems|poesies|poesias|lyrics|ballads|songs|verses|rhymes|sonnets)\b", t):
        return "poetry"
    if re.search(r"\b(drama|play|comedie|tragedie|theatre)\b", t):
        return "drama"
    return ""


def main(src, out):
    rows = [
        r for r in csv.DictReader(open(src, encoding="utf-8"))
        if r["status"].startswith("cleared") and not fold(r["title"]).startswith("index of the project gutenberg")
        and not any(k in r["url"] for k in EXCLUDE)
    ]
    best = {}
    for r in rows:
        k = work_key(r)
        if k not in best or SRC_RANK[source(r)] < SRC_RANK[source(best[k])]:
            best[k] = r
    # Merge a short title into a longer one for the same work ("Twelve Years a Slave" and
    # "Twelve Years a Slave, Narrative of Solomon Northup..."), keeping the better source.
    keys = sorted(best, key=lambda k: len(k[1]))
    for i, short in enumerate(keys):
        if short not in best or len(short[1].split()) < 2:
            continue
        for long_ in keys[i + 1:]:
            same = long_ in best and long_[0] == short[0] and long_[2:] == short[2:]
            if same and (long_[1] + " ").startswith(short[1] + " "):
                a, b = best[short], best.pop(long_)
                best[short] = a if SRC_RANK[source(a)] <= SRC_RANK[source(b)] else b
    picked = sorted(
        best.values(),
        key=lambda r: (source(r) == "HathiTrust", not canon_tag(r), r["region"], r["author"], r["title"]),
    )
    with open(out, "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["batch", "notable", "author", "title", "lang", "form", "source", "region", "url"])
        for r in picked:
            batch = "later (scan)" if source(r) == "HathiTrust" else "first"
            w.writerow([batch, canon_tag(r), r["author"], r["title"], r["lang"], form(r), source(r), r["region"], r["url"]])

    first = [r for r in picked if source(r) != "HathiTrust"]
    print("cleared rows:", len(rows), "works:", len(picked))
    print("first batch:", len(first), "notable:", sum(1 for r in first if canon_tag(r)))
    print("later (scans):", len(picked) - len(first))
    for k in ("Standard Ebooks", "DocSouth", "Project Gutenberg"):
        print(" ", k, sum(1 for r in first if source(r) == k))
    langs = {}
    for r in first:
        langs[r["lang"]] = langs.get(r["lang"], 0) + 1
    print("languages:", sorted(langs.items(), key=lambda x: -x[1]))
    print("authors:", len({r["author"] for r in first}))
    print("poetry:", sum(1 for r in first if form(r) == "poetry"), "drama:", sum(1 for r in first if form(r) == "drama"))
    regions = {}
    for r in first:
        regions[r["region"]] = regions.get(r["region"], 0) + 1
    print("regions:", regions)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
