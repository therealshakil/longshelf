<script lang="ts">
	import '../app.css';
	import { onMount } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import AppHeader from '#lib/components/AppHeader.svelte';
	import SiteFooter from '#lib/components/SiteFooter.svelte';
	import { IS_PUBLIC, SYNCS_PLACES } from '#lib/library/index.ts';
	import { libraryInfo } from '#lib/library/info.ts';
	import { flush, flushNow, onSendResult } from '#lib/reader/outbox.ts';
	import { setOffline } from '#lib/offline/connection.svelte.ts';
	import type { LayoutProps } from './$types';

	let { children, data }: LayoutProps = $props();

	// The server's plain text of the first page gives way to the app (spec 016 R1).
	onMount(() => document.getElementById('page-text')?.remove());
	// Its address and preview describe that page only. After moving on, or offline, where the start
	// page stands in for every other, they'd be wrong, and phones share the address they name.
	afterNavigate(() => {
		const own = document.querySelector<HTMLLinkElement>('link[data-page][rel="canonical"]');
		if (own && new URL(own.href).pathname !== location.pathname)
			document.querySelectorAll('[data-page]').forEach((el) => el.remove());
	});

	// The header says "Offline" as soon as the connection drops, not only at the next load.
	let online = $state(typeof navigator === 'undefined' ? true : navigator.onLine);
	$effect(() => {
		const update = () => (online = navigator.onLine);
		addEventListener('online', update);
		addEventListener('offline', update);
		return () => {
			removeEventListener('online', update);
			removeEventListener('offline', update);
		};
	});
	// Reading places go to the mirror on start, when back online, and as the page is hidden
	// (spec 004 FR-010). A refused send means the sign-in ran out: places wait for it.
	let signIn = $state(false);
	$effect(() => {
		if (!SYNCS_PLACES) return;
		const off = onSendResult((r) => {
			if (r === 'sign-in') signIn = true;
			else if (r === 'sent' || r === 'nothing') signIn = false;
		});
		const send = () => void flush();
		const hide = () => {
			if (document.visibilityState === 'hidden') void flushNow({ keepalive: true });
		};
		send();
		addEventListener('online', send);
		document.addEventListener('visibilitychange', hide);
		return () => {
			off();
			removeEventListener('online', send);
			document.removeEventListener('visibilitychange', hide);
		};
	});

	const sync = $derived(
		!online
			? { ...data.sync, state: 'offline' as const, reason: undefined }
			: signIn
				? { ...data.sync, state: 'attention' as const, reason: 'sign-in' as const }
				: data.sync
	);

	// Shelves, search and the Download control mark books by the same state the header shows
	// (spec 006 R1).
	$effect(() => setOffline(sync.state === 'offline'));

	const path = $derived(page.url.pathname);
	// The reader and the design catalogue have their own frames.
	const framed = $derived(!path.startsWith('/read/') && !path.startsWith('/design'));
	const current = $derived(
		path === '/' || path.startsWith('/library') || path.startsWith('/book')
			? 'library'
			: path === '/about'
				? 'about'
				: null
	);
	// A public library's name, line and takedown address (spec 008 FR-013).
	const info = IS_PUBLIC ? libraryInfo() : null;
</script>

<svelte:head>
	{#if IS_PUBLIC}
		<!-- Lets reading apps and browser add-ons find the feed from any page (spec 009 R7). -->
		<link
			rel="alternate"
			type="application/atom+xml;profile=opds-catalog;kind=navigation"
			href="/opds"
			title="{info?.name ?? 'Longshelf'} (OPDS feed)"
		/>
	{/if}
</svelte:head>

{#if framed}
	<div class="mx-auto max-w-[90rem] px-[clamp(1rem,4vw,3.5rem)]">
		<AppHeader {current} {sync} {info} query={page.url.searchParams.get('q') ?? ''} />
		{@render children()}
		<SiteFooter {info} />
	</div>
{:else}
	{@render children()}
{/if}
