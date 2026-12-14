<!--
	The scrubber rail for long lists (spec 011 FR-006, approved in the live review): press and drag
	along it to move through the groups, and a bubble names where you are. Each mark is also an
	ordinary link for keyboard and single taps. Under Recent, a year is named once and its months
	are small marks. It waits until `clearOf` (the tab row) has scrolled away, so it never sits
	over the tabs or the page above them.
-->
<script lang="ts">
	interface Mark {
		key: string;
		label: string;
		short: string;
		year?: string;
	}
	let { groups, idPrefix, clearOf }: { groups: Mark[]; idPrefix: string; clearOf?: string } =
		$props();

	const marks = $derived(
		groups.map((g, i) => ({
			...g,
			yearMark: g.year !== undefined && g.year !== groups[i - 1]?.year
		}))
	);
	const dated = $derived(groups.some((g) => g.year !== undefined));
	let viewportHeight = $state(900);
	$effect(() => {
		const update = () => (viewportHeight = window.innerHeight);
		update();
		addEventListener('resize', update);
		return () => removeEventListener('resize', update);
	});
	// Keep every link at or above the 1.5rem WCAG target floor on short screens by thinning
	// displayed marks while pointer scrubbing still maps smoothly over every group.
	const visibleMarks = $derived.by(() => {
		const maxMarks = Math.max(6, Math.floor((viewportHeight * 0.72) / 24));
		if (marks.length <= maxMarks) return marks;
		const out: typeof marks = [];
		for (let i = 0; i < maxMarks; i++) {
			const idx = Math.round((i * (marks.length - 1)) / (maxMarks - 1));
			if (out.at(-1)?.key !== marks[idx].key) out.push(marks[idx]);
		}
		return out;
	});

	let covering = $state(true);
	const hidden = $derived(Boolean(clearOf) && covering);
	$effect(() => {
		const target = clearOf ? document.querySelector(clearOf) : null;
		if (!target) {
			covering = false;
			return;
		}
		covering = true;
		const io = new IntersectionObserver(
			([e]) => (covering = e.isIntersecting || e.boundingClientRect.top > 0)
		);
		io.observe(target);
		return () => io.disconnect();
	});

	let rail: HTMLElement | undefined = $state();
	let scrubbing = $state(false);
	let shown = $state<string | null>(null);

	function jump(key: string) {
		document.getElementById(`${idPrefix}${key}`)?.scrollIntoView({ block: 'start' });
	}

	function pick(e: PointerEvent) {
		if (!rail || !groups.length) return;
		const r = rail.getBoundingClientRect();
		const i = Math.max(
			0,
			Math.min(groups.length - 1, Math.floor(((e.clientY - r.top) / r.height) * groups.length))
		);
		shown = dated ? groups[i].label : groups[i].short;
		jump(groups[i].key);
	}
</script>

<nav
	class="rail"
	class:scrubbing
	class:covering={hidden}
	class:dated
	inert={hidden}
	aria-label="Jump to"
	bind:this={rail}
	onpointerdown={(e) => {
		e.preventDefault();
		rail?.setPointerCapture(e.pointerId);
		scrubbing = true;
		pick(e);
	}}
	onpointermove={(e) => scrubbing && pick(e)}
	onpointerup={() => ((scrubbing = false), (shown = null))}
	onpointercancel={() => ((scrubbing = false), (shown = null))}
>
	{#each visibleMarks as m (m.key)}
		<a
			href="#{idPrefix}{m.key}"
			class:y={dated && m.yearMark}
			class:m={dated && !m.yearMark}
			aria-label={dated && m.yearMark && !m.label.includes(m.year ?? '')
				? `${m.label}, ${m.year}`
				: m.label}
			onclick={(e) => (e.preventDefault(), jump(m.key))}
			>{dated ? (m.yearMark ? m.year : '') : m.short}</a
		>
	{/each}
</nav>
{#if shown}<div class="bubble" class:wide={dated} aria-hidden="true">{shown}</div>{/if}

<style>
	.rail {
		position: fixed;
		right: max(0.5rem, calc((100vw - 90rem) / 2 + 0.5rem));
		top: 50%;
		transform: translateY(-50%);
		z-index: 20;
		display: flex;
		flex-direction: column;
		max-height: 80vh;
		padding: 0.4rem 0.2rem;
		border-radius: var(--r-radius-md);
		background: color-mix(in oklab, var(--r-bg) 85%, transparent);
		touch-action: none;
		user-select: none;
		cursor: ns-resize;
	}
	.rail.covering {
		visibility: hidden;
	}
	.rail.scrubbing {
		background: color-mix(in oklab, var(--r-bg), var(--r-ink) 6%);
	}
	a {
		display: grid;
		place-items: center;
		min-width: 2.25rem;
		min-height: 1.5rem; /* minimum target size (WCAG 2.5.8) */
		flex: 0 0 1.5rem;
		font-size: var(--r-text-xs);
		font-weight: var(--r-weight-strong);
		color: var(--r-text-muted);
		border-radius: var(--r-radius-sm);
		text-decoration: none;
	}
	a:hover {
		color: var(--r-ink);
	}
	/* Under Recent: the year once, then a short mark per month. */
	a.y {
		color: var(--r-text);
	}
	a.m::after {
		content: '';
		width: 0.375rem;
		height: 1px;
		background: var(--r-control);
	}
	.bubble {
		position: fixed;
		top: 50%;
		right: 4.5rem;
		transform: translateY(-50%);
		z-index: 21;
		display: grid;
		place-items: center;
		min-width: 4.5rem;
		height: 4.5rem;
		padding: 0 1rem;
		border-radius: var(--r-radius-pill);
		background: var(--r-ink);
		color: var(--r-bg);
		font-family: var(--r-font-reading);
		font-size: var(--r-text-2xl);
		font-weight: var(--r-weight-title);
		pointer-events: none;
	}
	.bubble.wide {
		font-size: var(--r-text-lg);
	}
</style>
