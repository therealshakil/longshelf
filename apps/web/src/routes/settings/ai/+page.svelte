<!--
	Settings (operator view, constitution III). AI: today's use against the daily ceiling, the
	on/off switch for every AI feature, and where your content goes. Author details (spec 007),
	on a mirror deployment only. Plain words, no gauges.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import type { Usage } from '@longshelf/shared/ai';
	import ErrorState from '#lib/components/ErrorState.svelte';
	import AuthorDetailsSettings from '#lib/components/AuthorDetailsSettings.svelte';
	import { LIBRARY_MODE } from '#lib/library/index.ts';
	import localCalibre from 'virtual:longshelf/calibre';

	/** The author service runs only beside a mirror; sample and dev:calibre have none. */
	const detailsService = LIBRARY_MODE === 'mirror' && !localCalibre;
	import { resolve } from '$app/paths';

	let usage = $state<Usage | null>(null);
	let failed = $state(false);
	let saving = $state(false);

	async function load() {
		try {
			const r = await fetch('/api/ai/usage');
			if (!r.ok) throw new Error(String(r.status));
			usage = (await r.json()) as Usage;
		} catch {
			failed = true;
		}
	}

	async function toggle() {
		if (!usage) return;
		saving = true;
		await fetch('/api/ai/enabled', {
			method: 'PUT',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ enabled: !usage.enabled })
		});
		saving = false;
		await load();
	}

	onMount(load);
</script>

<svelte:head>
	<title>Settings · Longshelf</title>
</svelte:head>

<main class="flex max-w-[40rem] flex-col gap-6 pt-4 pb-16">
	<nav class="crumbs" aria-label="Breadcrumb">
		<a href={resolve('/')}>Library</a><span aria-hidden="true">/</span><span>Settings</span>
	</nav>
	<nav class="subnav" aria-label="Settings">
		<a href={resolve('/settings/storage')}>Storage</a>
		<a href={resolve('/settings/ai')} aria-current="page">AI &amp; details</a>
	</nav>
	<h1 class="text-2xl font-title">Settings</h1>

	{#if failed}
		<ErrorState
			what="AI settings aren’t available here."
			lost="Nothing is lost. Longshelf works without AI; the AI parts stay hidden."
			next={{ label: 'Back to Home', href: resolve('/') }}
		/>
	{:else if usage}
		<section class="flex flex-col gap-3 border-b border-border pb-6" aria-labelledby="switch-h">
			<h2 id="switch-h" class="text-xl font-title">AI features</h2>
			<p>
				AI features are <b>{usage.enabled ? 'on' : 'off'}</b>. With them off, every screen still
				works: suggestions, recaps and genre suggestions are hidden, and search matches titles and
				authors only.
			</p>
			<button
				type="button"
				class="switch"
				onclick={toggle}
				disabled={saving}
				aria-pressed={usage.enabled}
			>
				{usage.enabled ? 'Switch AI off' : 'Switch AI on'}
			</button>
		</section>

		<section class="flex flex-col gap-2 border-b border-border pb-6" aria-labelledby="use-h">
			<h2 id="use-h" class="text-xl font-title">Today’s use</h2>
			<p>
				About {usage.today.neuronsEst.toLocaleString('en-GB')} of {usage.today.ceiling.toLocaleString(
					'en-GB'
				)}
				units today, across {usage.today.calls}
				{usage.today.calls === 1 ? 'request' : 'requests'}.
			</p>
			<p class="text-sm text-text-muted">
				Cloudflare includes 10,000 units a day free. Longshelf stops at the limit above and starts
				again the next day (UTC), so it costs nothing.
			</p>
		</section>

		<section class="flex flex-col gap-2" aria-labelledby="data-h">
			<h2 id="data-h" class="text-xl font-title">Where your books go</h2>
			<p>
				AI runs on Cloudflare Workers AI in your own Cloudflare account. While AI is on, book
				details (titles, authors, descriptions) and some book text are sent to it. Chapter text is
				used once to write a summary and isn’t kept; Cloudflare says it doesn’t train models on it.
				No other AI company receives your books.
			</p>
		</section>
	{:else}
		<p class="text-text-muted" role="status">Loading…</p>
	{/if}

	{#if detailsService}
		<div class="border-t border-border pt-6">
			<AuthorDetailsSettings />
		</div>
	{/if}
</main>

<style>
	.crumbs {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		margin-bottom: -0.75rem;
		font-size: var(--r-text-sm);
		color: var(--r-text-muted);
	}
	.crumbs a {
		display: inline-flex;
		align-items: center;
		min-height: 1.75rem;
		color: var(--r-text-muted);
		text-decoration: none;
	}
	.crumbs a:hover {
		color: var(--r-ink);
		text-decoration: underline;
	}
	.subnav {
		display: flex;
		gap: 1.5rem;
		border-bottom: 1px solid var(--r-border);
	}
	.subnav a {
		display: inline-flex;
		align-items: center;
		min-height: var(--r-target);
		margin-bottom: -1px;
		border-bottom: 0.125rem solid transparent;
		font-size: var(--r-text-sm);
		font-weight: var(--r-weight-strong);
		color: var(--r-text-muted);
		text-decoration: none;
	}
	.subnav a:hover {
		color: var(--r-ink);
	}
	.subnav a[aria-current='page'] {
		color: var(--r-ink);
		border-bottom-color: var(--r-accent);
	}
	.switch {
		align-self: flex-start;
		min-height: var(--r-target);
		padding: 0 1.25rem;
		border: 1px solid var(--r-control);
		border-radius: var(--r-radius-pill);
		background: transparent;
		font: inherit;
		font-weight: var(--r-weight-strong);
		color: var(--r-ink);
		cursor: pointer;
	}
	.switch:hover {
		border-color: var(--r-ink);
	}
</style>
