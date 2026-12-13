# Research: Drag the progress bar

2026-12-12, before the spec.

## R1. What others do

- **Kobo e-reader:** dragging shows a page preview in the middle of the screen. Tapping it goes there; "Back to page" and dots on the bar lead back ([Kobo help](https://help.kobo.com/hc/en-us/articles/360017639953-Skip-chapters-and-pages-on-your-Kobo-eReader)).
- **Kobo for iPhone:** a slider, no preview mentioned, and a back arrow that shows only after a move ([Kobo help](https://help.kobo.com/hc/en-us/articles/360017708194-Turn-pages-and-skip-chapters-in-your-book-on-the-Kobo-Books-app-iOS)).
- **Kindle Page Flip:** a separate skimming view that keeps your place marked ([Dummies](https://dummies.com/article/navigating-with-page-flip-on-your-kindle-paperwhite-157119)). Read as a search summary, not in full.
- **Readest**, on the same engine: the page follows about 100 ms behind. Later fixes: the number didn't update during the drag ([7110](https://github.com/readest/readest/pull/7110)), the slider shifted as the label changed ([6766](https://github.com/readest/readest/pull/6766)), and Back landed in the wrong place ([8289](https://github.com/readest/readest/pull/8289)).
- **Apple Books:** nothing reliable found.

## R2. Can the page follow the finger?

- **Decision:** no. The page stays still until you let go.
- **Measured** in Middlemarch (1,303 locations) at 360px, 24 moves each: a median 266 ms on the laptop, and 969 ms with the CPU slowed 4×. No real phone was measured.
- A preview of the page would need a second copy of the reading engine.

## R3. Words in the label

- **Decision:** show the first words there when the finger pauses.
- **Measured:** reading one chapter's text without showing it takes a median 11 ms, and 42 ms slowed 4× (91 chapters, worst 86 ms).
- The code that finds the words at a location or print page exists already, for Go to.

## R4. Council

Two rounds, five seats, two model families. Gemini 4 Neon: Contrarian, Executor. Claude: First-principles (Opus), Subtractor and ND/User (Haiku).

- **For the label with words:** First-principles and ND/User, both moved by R3.
- **For the label alone:** Executor (add words later) and Subtractor (extra code).
- **Against a draggable bar:** Contrarian (too coarse on a phone; more to maintain).
- **Agreed by all:** a taller bottom bar, not a touch area over the page. Several also insisted that Back keep the original place across moves.
- **Owner's choice:** the label with words, then the dot at rest.

## R5. Accessibility

- Tapping the track is an accepted alternative to dragging ([WCAG 2.5.7](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements)).
- W3C warns that sliders can be hard with touch screen readers ([slider pattern](https://www.w3.org/WAI/ARIA/apg/patterns/slider/)), so Go to stays.

## R6. Preview on hover (2026-12-13)

- **Decision (owner):** no change. Hovering only thickens the bar; press and drag previews, and dragging up or Escape cancels.
- **Council**, five seats, two model families: three for showing the label on hover (First-principles, ND/User, Executor), two against (Contrarian, Subtractor). None for a picture of the page (R2).
- **If it comes back:** the label must stay while the pointer moves onto it, and Escape must close it ([WCAG 1.4.13](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus)). It shouldn't reappear straight after a click.

## To check on a real phone

- Speed and thumb accuracy.
- The screen reader on the bar.
- Whether the ends of the bar clash with the system's edge gestures.

## R7. Thumbs (2026-12-13)

- **Owner, on a phone:** hard to hit without touching the location button, or setting off the browser's back swipe at early locations.
- **Cause:** the bar was 24px tall, touched the location button, and started 12px from the edge. Android reads a back swipe in the outer 20dp by default, and the owner of the phone can widen it ([Android](https://medium.com/androiddevelopers/gesture-navigation-handling-gesture-conflicts-8ee9c2665c69)). About 25px was measured on an iPhone ([gist](https://gist.github.com/MartijnHols/709965559cbdb6b241c12e5866941e69)).
- **Decision:** FR-016. The 28px it needs come from the 48px left blank under the text. The bar is about a fifth shorter, so a pixel is about five locations in Middlemarch, not four.
- **Found while building:** Chrome gives a touch near a control's edge to the nearest thing it counts as clickable. Svelte puts plain listeners on the root, so the bar didn't count, and touches near its edge went to the book. A capture listener on the bar itself fixes it.
