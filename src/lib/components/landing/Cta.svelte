<script lang="ts">
	import { portfolio } from '$lib/stores/portfolio.svelte';
	import { goto } from '$app/navigation';
	import { LL } from '$lib/i18n/i18n-svelte';
	import Cierre from '$lib/components/publico/Cierre.svelte';

	let { onStart = () => {} } = $props();
</script>

<Cierre titulo={$LL.cta.title()} nota={$LL.landing.cta_note()}>
	<button class="principal se-invierte" onclick={() => onStart()} aria-label={$LL.nav.aria_start_free()}>
		{$LL.landing.cta_primary()}
	</button>
	<button
		class="ejemplo se-invierte"
		onclick={() => {
			portfolio.loadDemoData();
			goto('/dashboard');
		}}
	>
		{$LL.landing.cta_demo()}
	</button>
</Cierre>
