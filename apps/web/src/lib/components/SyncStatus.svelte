<!--
	The update icon in the header (spec 011 FR-010): an icon with a tooltip below it, "Updated 4 min
	ago". It shows only after an update in the last 7 days, so a quiet library never looks stale.
	Offline shows the same way, always. A sign-in problem stays a visible link, because it asks
	something of the owner. Never animated; never floats over content.
-->
<script lang="ts">
	import { tick } from 'svelte';
	import { resolve } from '$app/paths';
	import RefreshCw from '@lucide/svelte/icons/refresh-cw';
	import CloudOff from '@lucide/svelte/icons/cloud-off';
	import CircleAlert from '@lucide/svelte/icons/circle-alert';
	import type { SyncState } from '@longshelf/shared/library';

	let {
		sync,
		now = new Date(),
		publicOnly = false
	}: { sync: SyncState; now?: Date; publicOnly?: boolean } = $props();

	let open = $state(false);
	let wrap = $state<HTMLSpanElement>();
	let trigger = $state<HTMLButtonElement>();

	function close(focus: boolean) {
		if (!open) return;
		open = false;
		if (focus) void tick().then(() => trigger?.focus());
	}

	$effect(() => {
		if (!open) return;
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape') close(true);
		};
		const onOutside = (e: PointerEvent) => {
			if (!wrap?.contains(e.target as Node)) close(false);
		};
		addEventListener('keydown', onKey);
		addEventListener('pointerdown', onOutside);
		return () => {
			removeEventListener('keydown', onKey);
			removeEventListener('pointerdown', onOutside);
		};
	});

	const RECENT_DAYS = 7;
	const minutes = $derived(
		sync.lastSync
			? Math.max(0, Math.round((now.getTime() - Date.parse(sync.lastSync)) / 60_000))
			: null
	);
	const label = $derived.by(() => {
		if (sync.state === 'syncing') return 'Updating';
		if (sync.state === 'offline') return 'Offline';
		if (minutes === null) return 'Updated';
		if (minutes < 1) return 'Updated just now';
		if (minutes < 60) return `Updated ${minutes} min ago`;
		if (minutes < 60 * 24) return `Updated ${Math.round(minutes / 60)} h ago`;
		const days = Math.round(minutes / (60 * 24));
		return `Updated ${days} ${days === 1 ? 'day' : 'days'} ago`;
	});
	const shown = $derived(
		sync.state === 'offline' ||
			(!publicOnly &&
				(sync.state === 'syncing' || (minutes !== null && minutes < RECENT_DAYS * 24 * 60)))
	);
</script>

{#if !publicOnly && sync.state === 'attention'}
	<span class="attn">
		<CircleAlert class="size-4 shrink-0" aria-hidden="true" />
		{#if sync.reason === 'sign-in'}
			<!-- A full page load, so Cloudflare Access can show its sign-in page. -->
			<a href={resolve('/')} data-sveltekit-reload>Sign in again</a>
		{:else}
			<span>Sync needs attention</span>
		{/if}
	</span>
{:else if shown}
	<span class="upd" class:open bind:this={wrap}>
		{#if sync.state === 'offline'}
			<span class="offline-pill" role="status">
				<CloudOff class="size-4 shrink-0" aria-hidden="true" />
				<span>Offline</span>
			</span>
		{:else}
			<button
				bind:this={trigger}
				type="button"
				aria-label={label}
				aria-expanded={open}
				aria-describedby="upd-tip"
				onclick={() => (open = !open)}
			>
				<RefreshCw class="size-5" aria-hidden="true" />
			</button>
			<span class="tip" role="tooltip" id="upd-tip">{label}</span>
		{/if}
	</span>
{/if}

<style>
	.attn {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		font-size: var(--r-text-sm);
		color: var(--r-text);
	}
	.upd {
		position: relative;
		margin-left: -1rem;
	}
	.offline-pill {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		min-height: var(--r-target);
		padding: 0 0.5rem;
		font-size: var(--r-text-sm);
		font-weight: var(--r-weight-strong);
		color: var(--r-text-muted);
		white-space: nowrap;
	}
	button {
		display: grid;
		place-items: center;
		width: 2.75rem;
		height: 2.75rem;
		border-radius: var(--r-radius-pill);
		color: var(--r-text-muted);
		cursor: pointer;
	}
	button:hover,
	button:focus-visible {
		color: var(--r-ink);
	}
	button:focus-visible {
		outline: var(--r-focus-width) solid var(--r-focus);
		outline-offset: var(--r-focus-offset);
	}
	.tip {
		position: absolute;
		z-index: 25;
		top: calc(100% + 0.35rem);
		right: 0;
		padding: 0.35rem 0.6rem;
		border-radius: var(--r-radius-sm);
		background: var(--r-ink);
		color: var(--r-bg);
		font-size: var(--r-text-xs);
		white-space: nowrap;
		visibility: hidden;
		pointer-events: none;
	}
	.upd:hover .tip,
	.upd:focus-within .tip,
	.upd.open .tip {
		visibility: visible;
	}
	/* On a phone the search drops to its own line, so the icon goes to the right of the wordmark's row. */
	@media (max-width: 40rem) {
		.upd,
		.attn {
			margin-left: auto;
		}
	}
</style>
