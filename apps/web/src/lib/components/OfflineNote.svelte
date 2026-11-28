<!--
	One line above the library while offline (spec 004 FR-005; spec 006 FR-017, approved mock
	design-mocks/offline-mode.html section 3). It says how many books open now and links to the
	Downloaded tab, so it never says what can't be done without saying what can.
	Offline means the same as the header's Offline: no connection, or a signal too weak to answer.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import CloudOff from '@lucide/svelte/icons/cloud-off';
	import { onDevice } from '#lib/offline/on-device.svelte.ts';
	import { connection } from '#lib/offline/connection.svelte.ts';

	const count = $derived(onDevice().size);
</script>

{#if connection().offline}
	<p class="note" role="status">
		<CloudOff class="size-5" aria-hidden="true" />
		<span
			><b>Offline.</b>
			{#if count}{count === 1 ? '1 book is' : `${count} books are`} on this device and open now.
				<a href="{resolve('/library')}?tab=downloaded">See downloaded books</a>{:else}Nothing is
				downloaded on this device yet, so books need a connection to open.{/if}</span
		>
	</p>
{/if}

<style>
	.note {
		display: flex;
		gap: 0.6rem;
		align-items: flex-start;
		max-width: 40rem;
		margin: 0 0 1rem;
		padding: 0.75rem 1rem;
		border: 1px solid var(--r-border);
		border-radius: var(--r-radius-md);
		font-size: var(--r-text-sm);
	}
	.note :global(svg) {
		margin-top: 0.1rem;
		color: var(--r-text-muted);
		flex: none;
	}
	b {
		color: var(--r-ink);
	}
	a {
		color: var(--r-accent);
		font-weight: var(--r-weight-strong);
		text-underline-offset: 0.15em;
		white-space: nowrap;
	}
</style>
