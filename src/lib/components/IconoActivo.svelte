<script lang="ts">
	import { iconoDelActivo } from '$lib/iconos';
	import type { Asset } from '$lib/types';
	import Icono from './Icono.svelte';

	/** La ficha del activo: su color de fondo y su dibujo. El tamaño lo pone `font-size`. */
	let { asset }: { asset: Pick<Asset, 'ticker' | 'name' | 'icon' | 'color' | 'instrumentType'> } =
		$props();
	const icono = $derived(iconoDelActivo(asset));
</script>

<span class="ficha-icono" style="--suyo: {asset.color}" aria-hidden="true">
	{#if 'trazo' in icono}<Icono nombre={icono.trazo} />{:else}{icono.letra}{/if}
</span>

<style>
	.ficha-icono {
		display: inline-grid;
		place-items: center;
		flex-shrink: 0;
		width: 2.1em;
		height: 2.1em;
		border-radius: var(--radio-m);
		background: color-mix(in srgb, var(--suyo) 22%, var(--bg-overlay));
		color: var(--text-primary);
		font-weight: 700;
		line-height: 1;
	}
</style>
