<script lang="ts">
	import { portfolio } from '$lib/stores/portfolio.svelte';
	import type { Asset } from '$lib/types';
	import { LL } from '$lib/i18n/i18n-svelte';
	import LedgerModal from './LedgerModal.svelte';

	/**
	 * Lo que se vendió o se traspasó entero: fuera de la cartera de hoy, dentro del histórico.
	 *
	 * Tiene que poder encontrarse aunque valga cero, porque sigue pesando en el gráfico y en
	 * Hacienda: una operación mal apuntada ahí solo se corrige abriendo su libro.
	 */
	interface Props {
		/** Si quien la monta abre el libro por su cuenta. Si no, lo abre ella. */
		onLibro?: (asset: Asset) => void;
		/** Sin esto no se ofrece borrar. */
		onBorrar?: (asset: Asset) => void;
	}
	let { onLibro, onBorrar }: Props = $props();

	let abierto = $state<Asset | null>(null);
	const abrir = (asset: Asset) => (onLibro ? onLibro(asset) : (abierto = asset));
</script>

{#if abierto}
	<LedgerModal asset={abierto} onClose={() => (abierto = null)} />
{/if}

<details class="cerradas">
	<summary>{$LL.db.closed_title({ count: portfolio.activosCerrados.length })}</summary>
	<p class="nota">{$LL.db.closed_note()}</p>
	<ul>
		{#each portfolio.activosCerrados as asset (asset.ticker)}
			<li>
				<span class="nombre">{asset.name}</span>
				<button type="button" onclick={() => abrir(asset)}>{$LL.db.closed_ledger()}</button>
				{#if onBorrar}
					<button type="button" class="borrar" onclick={() => onBorrar(asset)}>{$LL.common.delete()}</button>
				{/if}
			</li>
		{/each}
	</ul>
</details>

<style>
	.cerradas {
		margin-top: 1.25rem;
		padding: 0.9rem 1.1rem;
		border: 1px solid var(--border-subtle);
		border-radius: var(--radio-m);
		color: var(--text-secondary);
		font-size: var(--texto-s);
	}
	summary {
		cursor: pointer;
		font-weight: 600;
		padding: 0.35rem 0;
	}
	.nota {
		margin: 0.35rem 0 0.6rem;
		color: var(--text-muted);
		font-size: var(--texto-s);
		line-height: 1.5;
	}
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.3rem 0;
	}
	.nombre {
		flex: 1;
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	button {
		min-height: 40px;
		padding: 0 0.7rem;
		border: 1px solid var(--border-subtle);
		border-radius: var(--radio-m);
		background: none;
		color: var(--text-secondary);
		font: inherit;
		font-size: var(--texto-s);
		cursor: pointer;
	}
	button:hover {
		background: var(--bg-card-hover);
	}
	.borrar {
		color: var(--state-negative);
	}
</style>
