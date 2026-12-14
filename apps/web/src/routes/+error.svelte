<!-- Any page that can't open: what happened, that nothing was lost, and one way back (FR-016). -->
<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import ErrorState from '#lib/components/ErrorState.svelte';
	import { IS_PUBLIC, pageTitle, siteName } from '#lib/library/index.ts';

	const missing = $derived(page.status === 404);
	const name = siteName();
	const what = $derived(
		missing
			? page.error?.message && page.error.message.toLowerCase() !== 'not found'
				? page.error.message
				: `That page isn’t in ${name}.`
			: `${name} couldn’t open this page.`
	);
</script>

<svelte:head>
	<title>{pageTitle(missing ? 'Not found' : 'Something went wrong')}</title>
</svelte:head>

<main class="page">
	<h1>{missing ? 'Not found' : 'Something went wrong'}</h1>
	<ErrorState
		{what}
		lost={IS_PUBLIC
			? 'Your reading places and downloaded books on this device are safe.'
			: 'Your books and reading places are safe.'}
		next={{ label: IS_PUBLIC ? 'Go to the library' : 'Go to your library', href: resolve('/') }}
	/>
</main>

<style>
	.page {
		max-width: 40rem;
		padding: 2rem 0 4rem;
	}
	h1 {
		font-size: var(--r-text-2xl);
		font-weight: var(--r-weight-title);
		margin-bottom: 1rem;
	}
</style>
