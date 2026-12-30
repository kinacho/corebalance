<script lang="ts">
	import { portfolio } from '$lib/stores/portfolio.svelte';
	import { senales } from '$lib/stores/senal.svelte';
	import { leerSenal, type ModoDeExposicion } from '$lib/senal';
	import { etiquetasDeRegion, etiquetasDeSector } from '$lib/etiquetas-indice';
	import { formatPercent } from '$lib/utils';
	import { LL } from '$lib/i18n/i18n-svelte';

	/**
	 * Lo señalado, en una frase, debajo de cada dibujo.
	 *
	 * El hueco está siempre reservado: si apareciera al señalar, empujaría lo de abajo y
	 * el ratón se quedaría encima de otra cosa.
	 */
	interface Props {
		modo?: ModoDeExposicion;
	}

	let { modo = 'regions' }: Props = $props();

	const lectura = $derived(leerSenal(senales.activa, portfolio.allPositions, modo));
	const rotulos = $derived({ ...etiquetasDeRegion($LL), ...etiquetasDeSector($LL) });
</script>

<div class="lectura" class:vacia={!lectura}>
	<p>
		{#if !lectura}
			{$LL.senal.pista()}
		{:else if lectura.tipo === 'activo'}
			{$LL.senal.activo({
				nombre: lectura.nombre,
				franja: rotulos[lectura.franja] ?? lectura.franja,
				parte: formatPercent(lectura.parte, 0)
			})}
		{:else if lectura.tipo === 'franja'}
			{$LL.senal.franja({
				nombre: lectura.nombre,
				franja: rotulos[lectura.franja] ?? lectura.franja,
				parte: formatPercent(lectura.parte, 0)
			})}
		{:else}
			{$LL.senal.sin_interior({ nombre: lectura.nombre })}
		{/if}
	</p>
	{#if senales.marcada}
		<button type="button" onclick={() => senales.quitar()}>{$LL.senal.quitar()}</button>
	{/if}
</div>

<style>
	.lectura {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 0.75rem;
		min-height: 2.9em;
		font-size: var(--texto-s);
		line-height: 1.45;
		color: var(--text-primary);
	}

	.lectura p {
		margin: 0;
	}

	.vacia {
		color: var(--text-muted);
	}

	button {
		flex-shrink: 0;
		padding: 0.1rem 0;
		border: none;
		background: none;
		font: inherit;
		font-weight: 600;
		color: var(--accent-blue-ink);
		text-decoration: underline;
		text-underline-offset: 3px;
		cursor: pointer;
	}

	@media (max-width: 640px) {
		button {
			/* El dedo necesita sitio; el margen negativo evita que la fila crezca. */
			padding: 0.75rem 0.5rem;
			margin: -0.6rem -0.5rem;
		}
	}
</style>
