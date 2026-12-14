<!--
	Keep a book on this device (spec 004 US1), as one quiet round icon beside Continue reading, like
	music apps (spec 006 US3, approved mock design-mocks/offline-mode.html section 1):
	an outline arrow; while downloading, an oxblood ring that follows real progress, with a stop
	square; once kept, a filled tick whose menu shows the size and offers Remove (one tap never
	removes); a small oxblood dot when a newer copy is ready; offline, a greyed cloud mark.
	Messages sit on their own line under the book page's actions: the component renders the button
	and the message side by side, so in the page's wrapping action row the message takes a full line.
-->
<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { resolve } from '$app/paths';
	import CircleArrowDown from '@lucide/svelte/icons/circle-arrow-down';
	import Check from '@lucide/svelte/icons/check';
	import CloudOff from '@lucide/svelte/icons/cloud-off';
	import {
		DownloadError,
		download,
		downloads,
		entryFor,
		remove,
		status,
		update,
		type DownloadEntry,
		type DownloadStatus
	} from '#lib/offline/downloads.ts';
	import { connection } from '#lib/offline/connection.svelte.ts';
	import { fileSize } from '#lib/library/format.ts';
	import { IS_PUBLIC } from '#lib/library/index.ts';

	let {
		book,
		file,
		downloaded = $bindable(false),
		preview
	}: {
		book: { id: string; title: string; cover?: { url: string } | null };
		/** The file the reader opens, or null when the book has none it can read. */
		file: { url: string; format: string; size?: number } | null;
		downloaded?: boolean;
		/** Design catalogue only: show one state without touching storage. */
		preview?: {
			state: DownloadStatus;
			online?: boolean;
			progress?: { received: number; total?: number };
			failure?: DownloadError;
			size?: number;
			menu?: boolean;
		};
	} = $props();

	let current = $state<DownloadStatus | 'loading'>('loading');
	let entry = $state<DownloadEntry | undefined>();
	let previewOnline = $state<boolean | null>(null);
	let progress = $state<{ received: number; total?: number } | null>(null);
	let failure = $state<DownloadError | null>(null);
	let menuOpen = $state(false);
	let button = $state<HTMLButtonElement>();
	let menu = $state<HTMLElement>();
	let controller: AbortController | null = null;

	const online = $derived(previewOnline ?? !connection().offline);
	const menuId = $derived(`dl-menu-${book.id}`);

	async function refresh() {
		current = await status(book.id, file?.url ?? null);
		entry = await entryFor(book.id);
		downloaded = current !== 'none';
	}

	onMount(() => {
		if (preview) {
			current = preview.state;
			previewOnline = preview.online ?? true;
			progress = preview.progress ?? null;
			failure = preview.failure ?? null;
			menuOpen = preview.menu ?? false;
			entry = preview.size
				? {
						bookId: book.id,
						title: book.title,
						format: 'EPUB',
						size: preview.size,
						savedAt: '',
						fileUrl: ''
					}
				: undefined;
			return;
		}
		void refresh();
		downloads.addEventListener('change', refresh);
		return () => {
			downloads.removeEventListener('change', refresh);
			controller?.abort();
		};
	});

	async function start() {
		if (!file || preview) return;
		closeMenu(false);
		failure = null;
		controller = new AbortController();
		progress = { received: 0, total: file.size };
		try {
			const run = current === 'update' ? update : download;
			await run(
				{
					bookId: book.id,
					title: book.title,
					format: file.format,
					fileUrl: file.url,
					size: file.size,
					coverUrl: book.cover?.url
				},
				{
					signal: controller.signal,
					onProgress: (received, total) => (progress = { received, total })
				}
			);
		} catch (err) {
			const e = err instanceof DownloadError ? err : new DownloadError('failed');
			if (e.kind !== 'cancelled') failure = e;
		} finally {
			controller = null;
			progress = null;
			await refresh();
		}
	}

	async function removeIt() {
		closeMenu(true);
		if (entry && !preview) await remove(entry.fileUrl);
	}

	function closeMenu(focus: boolean) {
		if (!menuOpen) return;
		menuOpen = false;
		if (focus) void tick().then(() => button?.focus());
	}

	function press() {
		if (progress) controller?.abort();
		else if (current === 'none') void start();
		else menuOpen = !menuOpen;
	}

	// Escape and a click outside close the menu.
	$effect(() => {
		if (!menuOpen || preview) return;
		const key = (e: KeyboardEvent) => e.key === 'Escape' && closeMenu(true);
		const outside = (e: PointerEvent) => {
			const t = e.target as Node;
			if (!menu?.contains(t) && !button?.contains(t)) closeMenu(false);
		};
		addEventListener('keydown', key);
		addEventListener('pointerdown', outside);
		return () => {
			removeEventListener('keydown', key);
			removeEventListener('pointerdown', outside);
		};
	});

	const size = $derived(entry?.size ?? file?.size);
	const sizeText = (n?: number) => (n ? `, ${fileSize(n)}` : '');
	const pct = $derived(
		progress?.total
			? Math.min(100, Math.round((progress.received / progress.total) * 100))
			: undefined
	);
	/** The ring's circumference for r = 10, and how much of it is still empty. */
	const RING = 2 * Math.PI * 10;
	const gap = $derived(RING * (1 - (pct ?? 8) / 100));

	const label = $derived.by(() => {
		if (progress) return `Downloading ${book.title}${pct != null ? `, ${pct}%` : ''}. Tap to stop`;
		if (current === 'downloaded') return 'On this device. Options';
		if (current === 'update') return 'On this device. A newer copy is ready. Options';
		if (!online) return 'Download when you’re online';
		return `Download ${book.title}${sizeText(file?.size)}`;
	});
	const hint = $derived.by(() => {
		if (progress) return `Downloading${pct != null ? ` · ${pct}%` : ''} · tap to stop`;
		if (current === 'downloaded') return `On this device${size ? ` · ${fileSize(size)}` : ''}`;
		if (current === 'update') return 'Newer copy ready';
		if (!online) return 'Download when you’re online';
		return `Download${file?.size ? ` · ${fileSize(file.size)}` : ''}`;
	});
	const disabled = $derived(!progress && current === 'none' && !online);
</script>

{#if file && current === 'loading'}
	<span class="dl-slot" aria-hidden="true"></span>
{:else if file}
	<div class="dl">
		<button
			bind:this={button}
			type="button"
			class="ib"
			aria-label={label}
			title={hint}
			aria-disabled={disabled || undefined}
			aria-haspopup={current === 'downloaded' || current === 'update' ? 'true' : undefined}
			aria-expanded={current === 'downloaded' || current === 'update' ? menuOpen : undefined}
			aria-controls={menuOpen ? menuId : undefined}
			onclick={() => !disabled && press()}
		>
			{#if progress}
				<span
					class="meter"
					role="progressbar"
					aria-label="Downloading {book.title}"
					aria-valuemin="0"
					aria-valuemax="100"
					aria-valuenow={pct}
				>
					<svg viewBox="0 0 24 24" aria-hidden="true">
						<circle class="track" cx="12" cy="12" r="10" />
						<circle
							class="arc"
							cx="12"
							cy="12"
							r="10"
							stroke-dasharray={RING}
							stroke-dashoffset={gap}
						/>
					</svg>
					<span class="stop"></span>
				</span>
			{:else if current === 'downloaded' || current === 'update'}
				<span class="done"><Check class="size-3.5" strokeWidth={3} aria-hidden="true" /></span>
				{#if current === 'update'}<span class="newer"></span>{/if}
			{:else if !online}
				<CloudOff class="size-6" aria-hidden="true" />
			{:else}
				<CircleArrowDown class="size-6" aria-hidden="true" />
			{/if}
		</button>
		{#if menuOpen}
			<div class="menu" id={menuId} bind:this={menu}>
				<p class="here"><b>On this device</b>{size ? ` · ${fileSize(size)}` : ''}</p>
				<ul>
					{#if current === 'update' && online}
						<li>
							<button type="button" onclick={start}
								>Update{file?.size ? ` · ${fileSize(file.size)}` : ''}</button
							>
						</li>
					{/if}
					<li><button type="button" onclick={removeIt}>Remove from this device</button></li>
					<li>
						<a href="{resolve('/')}?tab=downloaded" onclick={() => closeMenu(false)}
							>All downloads</a
						>
					</li>
				</ul>
				{#if current === 'update'}
					<p class="note">
						{IS_PUBLIC
							? 'A newer edition of this book is ready. Your copy still opens until you update.'
							: 'The book changed in Calibre. Your copy still opens until you update.'}
					</p>
				{/if}
			</div>
		{/if}
	</div>
	{#if failure && !progress}
		<p class="msg" role="status">
			{#if failure.kind === 'no-space'}
				<b>Not enough space.</b>
				It needs {fileSize(failure.needed ?? file.size ?? 0)}.
				<a href={resolve('/settings/storage')}>Free some space</a>
			{:else if failure.kind === 'offline'}
				You’re offline, so nothing was saved. Tap the arrow when you’re connected.
			{:else}
				The connection dropped, so nothing was saved. Tap the arrow to try again.
			{/if}
		</p>
	{/if}
{/if}

<style>
	.dl {
		position: relative;
		display: inline-flex;
	}
	.dl-slot {
		display: inline-block;
		width: var(--r-target);
		height: var(--r-target);
		flex: none;
	}
	.ib {
		position: relative;
		display: grid;
		place-items: center;
		width: var(--r-target);
		height: var(--r-target);
		border: 0;
		border-radius: 50%;
		background: transparent;
		color: var(--r-text);
		cursor: pointer;
	}
	.ib:hover {
		background: var(--r-surface);
	}
	.ib[aria-disabled='true'] {
		color: var(--r-control);
		cursor: default;
	}
	.ib[aria-disabled='true']:hover {
		background: transparent;
	}
	.done {
		display: grid;
		place-items: center;
		width: 1.5rem;
		height: 1.5rem;
		border-radius: 50%;
		background: var(--r-ink);
		color: var(--r-bg);
	}
	.newer {
		position: absolute;
		top: 0.45rem;
		right: 0.45rem;
		width: 0.55rem;
		height: 0.55rem;
		border-radius: 50%;
		background: var(--r-accent);
		box-shadow: 0 0 0 0.125rem var(--r-bg);
	}
	.meter {
		position: relative;
		display: grid;
		place-items: center;
		width: 1.6rem;
		height: 1.6rem;
	}
	.meter svg {
		position: absolute;
		inset: 0;
		transform: rotate(-90deg);
	}
	.meter circle {
		fill: none;
		stroke-width: 2.5;
	}
	.track {
		stroke: var(--r-border);
	}
	.arc {
		stroke: var(--r-accent);
		stroke-linecap: round;
	}
	.stop {
		width: 0.5rem;
		height: 0.5rem;
		border-radius: 1px;
		background: var(--r-ink);
	}
	.menu {
		position: absolute;
		top: calc(100% + 0.35rem);
		left: 0;
		z-index: 20;
		width: 16rem;
		padding: 0.35rem;
		border: 1px solid var(--r-border);
		border-radius: var(--r-radius-md);
		background: var(--r-raised);
		box-shadow: var(--r-shadow-tile);
	}
	.menu ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.menu li {
		max-inline-size: none;
	}
	.menu .here {
		padding: 0.5rem 0.75rem;
		margin-bottom: 0.25rem;
		border-bottom: 1px solid var(--r-border);
		font-size: var(--r-text-sm);
		color: var(--r-text-muted);
		font-variant-numeric: tabular-nums;
	}
	.menu .here b {
		color: var(--r-ink);
	}
	.menu button,
	.menu a {
		display: flex;
		align-items: center;
		width: 100%;
		min-height: var(--r-target);
		padding: 0 0.75rem;
		border: 0;
		border-radius: var(--r-radius-sm);
		background: transparent;
		font: inherit;
		color: var(--r-ink);
		text-align: left;
		text-decoration: none;
		cursor: pointer;
	}
	.menu button:hover,
	.menu a:hover {
		background: var(--r-surface);
	}
	.menu .note {
		padding: 0.5rem 0.75rem 0.35rem;
		font-size: var(--r-text-xs);
		color: var(--r-text-muted);
	}
	.msg {
		flex: 1 1 100%;
		order: 10;
		max-width: 30rem;
		font-size: var(--r-text-sm);
		color: var(--r-text-muted);
	}
	.msg b {
		color: var(--r-ink);
	}
	.msg a {
		color: var(--r-accent);
		font-weight: var(--r-weight-strong);
	}
</style>
