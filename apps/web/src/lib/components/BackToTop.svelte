<!--
	Back to the top of the books (spec 011 FR-007): a round button in the corner, shown once
	`target` (the tab row) has scrolled out of view. It returns to the tabs, not the top of the
	page, and puts keyboard focus on the chosen tab.
-->
<script lang="ts">
	import ArrowUp from '@lucide/svelte/icons/arrow-up';

	let { target, label = 'Back to the top of the books' }: { target: string; label?: string } =
		$props();

	let away = $state(false);
	$effect(() => {
		const el = document.querySelector(target);
		if (!el) return;
		const io = new IntersectionObserver(([e]) => {
			away = !e.isIntersecting && e.boundingClientRect.top < 0;
		});
		io.observe(el);
		return () => io.disconnect();
	});

	function back() {
		const el = document.querySelector<HTMLElement>(target);
		if (!el) return;
		el.scrollIntoView({ block: 'start' });
		el.querySelector<HTMLElement>('[aria-selected="true"]')?.focus({ preventScroll: true });
	}
</script>

{#if away}
	<button class="top" type="button" aria-label={label} title={label} onclick={back}>
		<ArrowUp class="size-5" aria-hidden="true" />
	</button>
{/if}

<style>
	.top {
		position: fixed;
		right: max(1.25rem, calc((100vw - 90rem) / 2 + 1.25rem));
		bottom: 1.25rem;
		z-index: 22;
		display: grid;
		place-items: center;
		width: 2.75rem;
		height: 2.75rem;
		border-radius: var(--r-radius-pill);
		border: 1px solid var(--r-border);
		background: var(--r-raised);
		color: var(--r-ink);
		box-shadow: var(--r-shadow-tile);
		cursor: pointer;
	}
	.top:hover {
		border-color: var(--r-control);
	}
	.top:focus-visible {
		outline: var(--r-focus-width) solid var(--r-focus);
		outline-offset: var(--r-focus-offset);
	}
</style>
