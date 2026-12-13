<script lang="ts">
	import EntryPage from '#lib/catalogue/EntryPage.svelte';
	import ReaderChrome from '#lib/components/ReaderChrome.svelte';
	import { meta } from './meta';
</script>

<EntryPage {meta}>
	<div
		class="relative h-48 [transform:translateZ(0)] overflow-hidden rounded-md border border-border"
	>
		<ReaderChrome
			title="Middlemarch"
			chapter="Book IV · Chapter 40"
			at={0.307}
			place={{
				kind: 'location',
				before: 'Location',
				number: '412',
				total: '1,340',
				margin: '412'
			}}
			turnsLeft={6}
			bookTotal="1,340"
			backHref="#"
			onContents={() => {}}
			onText={() => {}}
			onBookmark={() => {}}
			onGo={async () => true}
			onScrub={async () => {}}
			onBack={() => {}}
		/>
	</div>
</EntryPage>
