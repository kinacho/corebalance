<script lang="ts">
	import { compararAcumulacionDistribucion } from '$lib/acumulacion-vs-distribucion';
	import { formatPercent } from '$lib/utils';
	import Respuesta from './Respuesta.svelte';

	/**
	 * La calculadora de acumulación vs distribución, embebible.
	 *
	 * ⚠️ Existe como componente y no como copia dentro de la lección por el motivo que este
	 * repo documenta media docena de veces: una funcionalidad escrita dos veces se arregla
	 * en una copia. La página `/herramientas/acumulacion-vs-distribucion` y la lección 5 del
	 * primer curso pintan **esto mismo**; si mañana cambia la escala del ahorro, cambia en
	 * un sitio.
	 *
	 * `compacta` quita el desglose y deja solo el resultado: dentro de una lección el
	 * lector viene leyendo, y una tabla de cuatro filas le rompe el hilo. En la página de
	 * la herramienta sí interesa el detalle, porque ahí el objetivo es el número.
	 */
	let { compacta = false }: { compacta?: boolean } = $props();

	let capital = $state(50_000);
	let anios = $state(20);
	let rentabilidad = $state(7);
	let dividendo = $state(2);

	const r = $derived(
		compararAcumulacionDistribucion({
			capital,
			anios,
			rentabilidad: rentabilidad / 100,
			dividendo: dividendo / 100
		})
	);

	const eur = (n: number) =>
		n.toLocaleString('es-ES', {
			style: 'currency',
			currency: 'EUR',
			maximumFractionDigits: 0,
			useGrouping: 'always'
		});
</script>

<div class="calc">
	<div class="campos">
		<label>
			<span>Capital</span>
			<input type="number" bind:value={capital} min="0" step="1000" />
		</label>
		<label>
			<span>Años</span>
			<input type="number" bind:value={anios} min="0" max="60" step="1" />
		</label>
		<label>
			<span>Rentabilidad %</span>
			<input type="number" bind:value={rentabilidad} min="-20" max="20" step="0.1" />
		</label>
		<label>
			<span>Dividendo %</span>
			<input
				type="number"
				bind:value={dividendo}
				min="0"
				max={Math.max(0, rentabilidad)}
				step="0.1"
			/>
		</label>
	</div>

	<Respuesta etiqueta="Ventaja de acumular" valor={eur(r.diferencia)}>
		<p>
			{formatPercent(r.diferenciaPct, 1)} más en el bolsillo, tras vender y pagar. Escala del
			ahorro vigente desde {r.escalaDesde}.
		</p>
	</Respuesta>

	{#if !compacta}
		<table>
			<thead>
				<tr><th></th><th>Acumulación</th><th>Distribución</th></tr>
			</thead>
			<tbody>
				<tr>
					<th scope="row">Valor a los {anios} años</th>
					<td>{eur(r.acumulacion.valorFinal)}</td>
					<td>{eur(r.distribucion.valorFinal)}</td>
				</tr>
				<tr>
					<th scope="row">Impuestos por el camino</th>
					<td>{eur(r.acumulacion.impuestoPorDividendos)}</td>
					<td>{eur(r.distribucion.impuestoPorDividendos)}</td>
				</tr>
				<tr>
					<th scope="row">Impuestos al vender</th>
					<td>{eur(r.acumulacion.impuestoAlVender)}</td>
					<td>{eur(r.distribucion.impuestoAlVender)}</td>
				</tr>
				<tr class="total">
					<th scope="row">Neto final</th>
					<td>{eur(r.acumulacion.neto)}</td>
					<td>{eur(r.distribucion.neto)}</td>
				</tr>
			</tbody>
		</table>
	{/if}
</div>

<style>
	.calc {
		margin: 2.5rem 0;
		padding-top: 1.25rem;
		border-top: 2px solid var(--text-primary);
	}
	.campos {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
		gap: 0.8rem;
		margin-bottom: 1.25rem;
	}
	label {
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
	}
	label > span {
		font-size: var(--texto-m);
		color: var(--text-secondary);
	}
	input {
		width: 100%;
		padding: 0.6rem 0.75rem;
		border: 1px solid var(--border-strong);
		border-radius: var(--radio-m);
		background: var(--bg-card);
		color: var(--text-primary);
		font-size: var(--texto-base);
		font-variant-numeric: tabular-nums;
	}
	table {
		width: 100%;
		border-collapse: collapse;
		margin-top: 1.5rem;
		font-variant-numeric: tabular-nums;
	}
	th,
	td {
		padding: 0.7rem 0 0.7rem 0.5rem;
		border-bottom: 1px solid var(--border-subtle);
		font-size: var(--texto-m);
		text-align: right;
	}
	tbody th {
		padding-left: 0;
		font-weight: 400;
		text-align: left;
		color: var(--text-secondary);
	}
	thead th {
		border-bottom: 2px solid var(--text-primary);
	}
	tr.total > * {
		border-bottom: none;
		font-weight: 700;
		color: var(--text-primary);
	}
</style>
