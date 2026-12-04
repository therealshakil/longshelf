# Research: Library as home

Question: drop the separate Home page and make Library the home,
with "continue reading" folded in.
Researched 2026-12-05.
Evidence quality is uneven; it's flagged inline.

## 1. Continue reading + full library

The big apps keep a separate Home, and it drifts toward selling.
Apple Books calls it Home on iPhone and Read Now on iPad and Mac, with Library a separate tab
([Apple: Home tab](https://support.apple.com/en-in/guide/books/explore-the-home-tab-in-books-ibks25f64b14/mac)).
Users report the Continue row shrinking to about a sixth of the screen under store rows,
and books dropping out of it while still in Library
([forum, anecdotal](https://discussions.apple.com/thread/255359393),
[forum, anecdotal](https://discussions-cn-prz.apple.com/thread/256173111)).
Kindle has had a Home and Library two-tab layout since 2021
([TechCrunch](https://techcrunch.com/2021/09/13/kindle-releases-a-software-redesign-to-make-navigation-easier)),
and a reviewer noted you can simply live on the Library tab
([the-ebook-reader](https://blog.the-ebook-reader.com/2022/03/25/new-updated-kindle-home-and-library-view-review-video)).

Self-hosted apps put "in progress" as one row among others.
Kavita's dashboard has On Deck (reading in the last 3 weeks) plus streams each user can reorder or hide
([Kavita wiki](https://wiki.kavitareader.com/guides/features/customization/),
[release notes](https://newreleases.io/project/github/Kareadita/Kavita/release/v0.7.5)).
Plex always shows Continue Watching first
([Plex forum](https://forums.plex.tv/t/customize-home-screen-chrome-browser-windows-10/711342));
Jellyfin rows are per-user and reorderable
([community docs](https://lucas-romanenko.github.io/jellyfin-tentacle/features/home-screen/)).
Libby has no hero row; the Shelf is the home
([Libby help](https://help.libbyapp.com/6096.htm)).

No source gave row heights or cover sizes; I couldn't verify those.
Kobo app, Readwise Reader, StoryGraph, Komga, Audiobookshelf and Calibre-Web layouts
weren't confirmable from docs, so they're left out rather than guessed.

Read: a single compact in-progress strip on top of Library is a reasonable synthesis,
and it avoids the drift Apple users complain about.
That's inference, not a tested pattern.

## 2. Recency vs A-Z

Recency is a sort option of one all-books view, not a separate tab, in every app I could check.
Apple Books: Recent, Title, Author, Manually
([Apple](https://support.apple.com/en-ie/guide/books/ibks4b6d6f7a/2.0/mac)).
Kindle: Recent, Title, Author
([MakeUseOf](https://www.makeuseof.com/tag/organize-kindle-minimal-effort/)).
Play Books: Recent, Title, Author
([Google help](https://support.google.com/googleplay/answer/9402600)).
"Recent" usually means last opened, sometimes blended with added
([Kobo, forum reverse-engineering](https://www.mobileread.com/forums/showthread.php?p=4225020)).

Default sort is rarely documented; Kindle and Apple appear to default to Recent (weak evidence).
On remembering: Libby lets you pin a sort so it sticks
([Libby help](https://help.libbyapp.com/6096.htm)),
and Kobo e-readers reopen Library in the last-used sort
([forum](https://www.mobileread.com/forums/showthread.php?p=4211901)).

## 3. Browsing a few hundred books

Baymard's testing: infinite scroll got people seeing the most items but scanning shallowly;
pagination was weakest; Load More sat between, with closer attention
([Smashing, 2016](https://smashingmagazine.com/2016/03/pagination-infinite-scrolling-load-more-buttons)).
NN/g: infinite scroll suits aimless browsing, not finding a known item,
and can make the footer unreachable; Load More fixes that at a click's cost
([NN/g, 2022](https://www.nngroup.com/articles/infinite-scrolling-tips/)).
GOV.UK reserves pagination for when one page would load too slowly or most people need only the first page
([GOV.UK](https://design-system.service.gov.uk/components/pagination)).

Scroll restoration matters more than the loading method.
13% of benchmarked sites dropped users at the top after Back, and that caused abandonment;
it's worst on mobile and with endless scroll; updating the URL per Load More fixes it
([Baymard, 2020](https://baymard.com/research-articles/return-same-place)).

Letter indexes: the clearest real-world rule is Play Books.
The A-Z index appears only above 25 books, only in list view, and hides when sorted by Recent
([Google help](https://support.google.com/googleplay/answer/9402600)).
Kavita's jump bar likewise disables itself under non-alphabetical sorts
([DeepWiki, secondary](https://deepwiki.com/Kareadita/Kavita/5-library-and-content-management)).
Jellyfin's letter picker filters instead of jumping, a recurring complaint
([Jellyfin forum](https://forum.jellyfin.org/t-jump-to-letter)).
NN/g cautions that A-Z only helps when people know the name they want
([NN/g](https://www.nngroup.com/articles/alphabetical-sorting-must-mostly-die/)).
That fits an owner who knows their shelf more than an anonymous visitor.
No controlled study of letter rails on mobile vs desktop turned up.

Grid/list toggle: Play Books offers both and ties the index to list view (above).

## 4. Low-noise sort controls

Segmented controls cap around five options; past that, a dropdown
([Apple HIG](https://developer.apple.com/design/human-interface-guidelines/segmented-controls),
[Primer](https://primer-2c7fa6ab7d-26441320.drafts.github.io/components/segmented-control)).
Some systems say two or three
([Iterable](https://aurora.iterable.com/latest/components/selected-control/design-yn1T9HpF)).
Three sorts (Recent, Title, Author) is the norm in every reading app above, so a segmented control fits.
Baymard: keep the sort/filter trigger sticky on mobile, since people adjust mid-scroll
([Baymard](https://baymard.com/blog/ecommerce-filter-ui)),
and warns that crowded horizontal toolbars confuse when filters multiply
([Baymard](https://baymard.com/blog/horizontal-filtering-sorting-design)).

## 5. Accessibility

- Infinite scroll can push the footer out of keyboard reach; some read that as a WCAG 2.1.1 failure, others disagree
  ([W3C discussion](https://github.com/w3c/wcag/discussions/3837),
  [WordPress a11y handbook](https://make.wordpress.org/accessibility/handbook/markup/design-patterns/infinite-scroll/)).
- If content keeps loading, the ARIA feed pattern uses `aria-posinset` and `aria-setsize`
  ([W3C APG](https://www.w3.org/WAI/ARIA/apg/patterns/feed)).
- Virtualised lists break browser find-in-page and can confuse screen readers about list size
  ([dnd docs](https://github.com/hufort/react-beautiful-dnd/blob/master/docs/patterns/virtual-lists.md),
  [WebKit bug](https://bugs.webkit.org/show_bug.cgi?id=236865)).
  At around 700 books, rendering everything with lazy images may sidestep this; unverified here.
- A letter rail on phones meets touch-target minimums (44pt iOS, 48dp Android) only with care
  ([MDN mobile checklist](https://developer.mozilla.org/en-US/docs/Web/Accessibility/Guides/Mobile_accessibility_checklist)).
  Letters ought to be real focusable links to headings, not drag-only.

## Gaps

No row-height or cover-size data from any vendor.
Baymard's pagination study is e-commerce and from 2016.
Several app claims rest on forums, marked above.
# Council round 1: the five takes, anonymised

## New evidence (measured 2026-12-05 on the live public library, All Books tab)

- 441 books render as 45,600 px on a 390px phone: 54 screens. 26 screens on a 1280px laptop.
- 3,700 DOM elements, 381 images; loads in ~5-7 s. No virtualisation needed at this size, but it is long.
- The private library (~700 books) would be about 86 phone screens.
- Search already exists in the header on every page (typo-tolerant, shows why a book matched).

## Takes

- **Take 1:** A1 (Writers row moves into the Writers tab) · B2 (cap 3, "2 more"; reuses the list row; Away pill keeps its home) · C2 (default Recent, remembered) · D2 minimal: scroll restore + letter rail only under Title/Author; D3 later if evidence says so. Medium.
- **Take 2:** A1, but the reading strip must stay small · B2 (fits two-device progress; chips crush it) · C1 (menu, remembered) · D2 + D3; fix scroll restore first. Steelmans a separate Home (short, finite, resets context) and pagination (fixed length, footer, a page to resume at). Low-medium.
- **Take 3:** A1 · B2 · C2 · D1 pages: footer reachable, a place you can name; D2 keeps the endless grid the owner finds hard. Low-medium on D.
- **Take 4:** A1 · B2 · C2 · D2 trimmed to scroll restore only; cut paging, density toggle and the rail unless A–Z stays. Medium.
- **Take 5:** A3 (each library leads with its reader's need: the owner's reading strip; the visitor's intro, writers, collections) · B2 · C2 remembered per device, with date groups under Recent · D2 with the rail only under Title/Author + scroll restore. The long scroll is a finding problem, not a length problem. Medium.
