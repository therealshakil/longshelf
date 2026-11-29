<!--
	Spec 007 US3, approved 2026-11-28 (tasks T030): how the author service is doing, plain counts
	with no progress pressure, its switch, and what it sends where. Turning it off asks first, in
	place, and removes what it fetched.
-->
<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { DetailsStatusSchema, type DetailsStatus } from '@longshelf/shared/details';
	import { agoLabel, restingNote } from '#lib/library/format.ts';

	/** The design catalogue passes a status: then nothing is fetched or changed. */
	let { preview }: { preview?: DetailsStatus } = $props();

	let status = $state<DetailsStatus | null>(null);
	let failed = $state(false);
	let saving = $state(false);
	let confirming = $state(false);
	let question = $state<HTMLElement | null>(null);
	let toggleButton = $state<HTMLButtonElement | null>(null);

	async function load() {
		try {
			const r = await fetch('/api/details/status');
			if (!r.ok) throw new Error(String(r.status));
			status = DetailsStatusSchema.parse(await r.json());
		} catch {
			failed = true;
		}
	}

	async function setEnabled(enabled: boolean) {
		if (preview && status) {
			status = { ...status, enabled };
			confirming = false;
			return;
		}
		saving = true;
		const r = await fetch('/api/details/enabled', {
			method: 'PUT',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ enabled })
		}).catch(() => null);
		saving = false;
		confirming = false;
		if (r?.ok && !enabled) {
			// The details leave the app too: drop the cached copy, then load the library afresh.
			await caches?.delete('details-v1').catch(() => false);
			location.reload();
			return;
		}
		await load();
		await tick();
		toggleButton?.focus();
	}

	async function onToggle() {
		if (!status) return;
		if (status.enabled) {
			confirming = true;
			await tick();
			question?.focus();
		} else await setEnabled(true);
	}

	async function keepOn() {
		confirming = false;
		await tick();
		toggleButton?.focus();
	}

	const note = $derived(status ? restingNote(status.resting) : null);

	onMount(() => {
		if (preview) status = preview;
		else void load();
	});
</script>

<section class="flex flex-col gap-3" aria-labelledby="details-h">
	<h2 id="details-h" class="text-xl font-title">Author details</h2>
	{#if failed}
		<p class="text-text-muted">The author service can’t be reached just now. Nothing is lost.</p>
	{:else if status}
		{#if status.enabled}
			<p>
				{status.authorsWithDetails} of {status.authorsTotal} authors have details{#if status.booksWaiting}
					· {status.booksWaiting} {status.booksWaiting === 1 ? 'book' : 'books'} waiting{/if}
			</p>
			<p class="text-sm text-text-muted">
				{status.lastRunAt ? `Last checked ${agoLabel(status.lastRunAt)}` : 'Not checked yet'}
			</p>
			{#if note}<p class="text-sm text-text-muted">{note}</p>{/if}
		{:else}
			<p>Author details are off.</p>
		{/if}

		<button
			bind:this={toggleButton}
			type="button"
			role="switch"
			class="switch"
			aria-checked={status.enabled}
			disabled={saving || confirming}
			onclick={onToggle}
		>
			<span class="track" aria-hidden="true"><span class="knob"></span></span>
			Look up author details
		</button>
		<p class="text-sm text-text-muted">
			Your library’s cloud copy sends ISBNs and author IDs to Open Library, Wikidata and Wikipedia.
			Nothing about your reading is sent.
		</p>

		{#if confirming}
			<div class="confirm" role="group" aria-labelledby="off-q" aria-describedby="off-d">
				<p id="off-q" class="question" tabindex="-1" bind:this={question}>
					Turn off author details?
				</p>
				<p id="off-d">
					The details and photos it fetched are removed. You can turn it on again any time.
				</p>
				<div class="flex flex-wrap gap-3">
					<button type="button" class="out" onclick={keepOn}>Keep on</button>
					<button type="button" class="out" disabled={saving} onclick={() => setEnabled(false)}
						>Turn off</button
					>
				</div>
			</div>
		{/if}
	{:else}
		<p class="text-text-muted" role="status">Loading…</p>
	{/if}
</section>

<style>
	.switch {
		align-self: flex-start;
		display: inline-flex;
		align-items: center;
		gap: 0.75rem;
		min-height: var(--r-target);
		padding: 0;
		border: 0;
		background: transparent;
		font: inherit;
		color: var(--r-ink);
		cursor: pointer;
	}
	.track {
		position: relative;
		width: 2.75rem;
		height: 1.5rem;
		border-radius: var(--r-radius-pill);
		border: 1px solid var(--r-control);
		background: var(--r-surface);
	}
	.knob {
		position: absolute;
		top: 50%;
		left: 0.1875rem;
		width: 1.0625rem;
		height: 1.0625rem;
		border-radius: 50%;
		background: var(--r-ink);
		transform: translateY(-50%);
	}
	.switch[aria-checked='true'] .track {
		background: var(--r-action);
		border-color: var(--r-action);
	}
	.switch[aria-checked='true'] .knob {
		background: var(--r-on-accent);
		transform: translate(1.1875rem, -50%);
	}
	.switch:disabled {
		cursor: default;
	}
	.confirm {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		padding: 1rem 1.25rem;
		border: 1px solid var(--r-border);
		border-radius: var(--r-radius-md);
		background: var(--r-surface);
	}
	.question {
		font-weight: var(--r-weight-strong);
	}
	.question:focus {
		outline: none;
	}
	.out {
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
	.out:hover {
		border-color: var(--r-ink);
	}
</style>
