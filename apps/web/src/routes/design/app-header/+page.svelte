<script lang="ts">
	import EntryPage from '#lib/catalogue/EntryPage.svelte';
	import StatesGrid from '#lib/catalogue/StatesGrid.svelte';
	import AppHeader from '#lib/components/AppHeader.svelte';
	import { meta } from './meta';
</script>

<EntryPage {meta}>
	<StatesGrid
		states={[
			{ name: 'Home current' },
			{ name: 'Library current' },
			{ name: 'Offline' },
			{ name: 'Public library, About current' }
		]}
		wide
	>
		{#snippet children(s)}
			<AppHeader
				current={s.name === 'Library current'
					? 'library'
					: s.name.startsWith('Public')
						? 'about'
						: 'library'}
				info={s.name.startsWith('Public')
					? {
							name: 'Longshelf Diaspora',
							tagline: 'Writers of African descent, in the public domain',
							takedown: 'takedown@longshelf.org'
						}
					: null}
				sync={s.name === 'Offline'
					? { state: 'offline' }
					: { state: 'up-to-date', lastSync: new Date(Date.now() - 240000).toISOString() }}
			/>
		{/snippet}
	</StatesGrid>
</EntryPage>
