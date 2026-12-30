<script lang="ts">
	import Movil from '$lib/components/Movil.svelte';
	import { calculateRebalance } from '$lib/rebalance';
	import { formatCurrency, formatPercent } from '$lib/utils';
	import { LL } from '$lib/i18n/i18n-svelte';
	import type { Asset } from '$lib/types';

	/**
	 * La app en miniatura: una cartera descuadrada que se endereza aportando.
	 *
	 * Sustituye a tres secciones que explicaban el rebalanceo con palabras. ⚠️ El reparto lo
	 * hace `calculateRebalance()`, el mismo de la app: un ejemplo con cifras puestas a mano
	 * acabaría contando otra cosa.
	 */
	const APORTACION = 500;

	const fondos = $derived([
		{ clave: 'mundo', nombre: $LL.portada.fondo_mundo(), objetivo: 0.7, color: 'var(--movil-1)' },
		{ clave: 'emergentes', nombre: $LL.portada.fondo_emergentes(), objetivo: 0.2, color: 'var(--movil-2)' },
		{ clave: 'bonos', nombre: $LL.portada.fondo_bonos(), objetivo: 0.1, color: 'var(--movil-3)' }
	]);

	/** Lo que hace el mercado cada vez que se le deja moverse. En orden, no al azar. */
	const SACUDIDAS: Record<string, number>[] = [
		{ emergentes: 1.25 },
		{ mundo: 0.85 },
		{ mundo: 1.35 }
	];

	let valores = $state<Record<string, number>>({ mundo: 7800, emergentes: 1500, bonos: 700 });
	let meses = $state(0);
	let sacudidas = $state(0);
	let compras = $state<{ clave: string; importe: number }[]>([]);

	const total = $derived(Object.values(valores).reduce((a, b) => a + b, 0));
	const piezas = $derived(
		fondos.map((f) => ({
			...f,
			peso: valores[f.clave],
			cifra: formatPercent(valores[f.clave] / total, 0)
		}))
	);

	/** El que más se ha pasado: con dos que empatan, el que pesa de más es el que se nota. */
	const peor = $derived(
		[...piezas].sort((a, b) => b.peso / total - b.objetivo - (a.peso / total - a.objetivo))[0]
	);
	const cuadrada = $derived(piezas.every((p) => Math.abs(p.peso / total - p.objetivo) < 0.005));

	const euros = (v: number) => formatCurrency(v, 'EUR', 0);

	function aportar() {
		const activos = fondos.map((f) => ({ ticker: f.clave, targetWeight: f.objetivo }) as Asset);
		const uno = { price: 1, currency: 'EUR', change: 0 };
		const { allocations } = calculateRebalance(
			activos,
			Object.fromEntries(fondos.map((f) => [f.clave, { shares: valores[f.clave], avgCost: 1 }])),
			Object.fromEntries(fondos.map((f) => [f.clave, { ...uno, name: f.clave }])),
			APORTACION
		);
		// Euros enteros que suman lo aportado: el pico se lo queda la primera.
		const redondas = allocations.map((a) => ({
			clave: a.asset.ticker,
			importe: Math.round(a.amountToInvest)
		}));
		redondas[0].importe += APORTACION - redondas.reduce((n, c) => n + c.importe, 0);
		compras = redondas.filter((c) => c.importe > 0);
		for (const c of compras) valores[c.clave] += c.importe;
		meses += 1;
	}

	function moverMercado() {
		const golpe = SACUDIDAS[sacudidas % SACUDIDAS.length];
		for (const [clave, factor] of Object.entries(golpe)) valores[clave] *= factor;
		sacudidas += 1;
		meses = 0;
		compras = [];
	}

	const nombreDe = (clave: string) => fondos.find((f) => f.clave === clave)?.nombre ?? '';
</script>

<div class="hero-movil">
	<Movil {piezas} saludar />

	<div class="mando">
		<p aria-live="polite">
			{#if cuadrada}
				<strong>{$LL.portada.cuadrada()}</strong>
				{$LL.portada.cuadrada_porque()}
			{:else}
				<strong>
					{$LL.portada.descuadrada({
						nombre: peor.nombre,
						hay: formatPercent(peor.peso / total, 0),
						objetivo: formatPercent(peor.objetivo, 0)
					})}
				</strong>
				{#if meses === 0}
					{$LL.portada.descuadrada_que_hacer()}
				{/if}
			{/if}
			{#if compras.length > 0}
				<span class="compras">
					{$LL.portada.mes({ n: meses })}
					{#each compras as c, i (c.clave)}{i > 0 ? ' · ' : ''}{nombreDe(c.clave)} <b>{euros(c.importe)}</b>{/each}
				</span>
			{/if}
		</p>
		{#if cuadrada}
			<button type="button" class="se-invierte" onclick={moverMercado}>{$LL.portada.mover()}</button>
		{:else}
			<button type="button" class="se-invierte" onclick={aportar}>{$LL.portada.aportar({ importe: euros(APORTACION) })}</button>
		{/if}
	</div>
</div>

<style>
	.hero-movil {
		width: 100%;
		max-width: 640px;
		margin-inline: auto;
	}

	/* En un teléfono el texto está encima: cuelga de una línea y no de la cabecera. */
	@media (max-width: 1023px) {
		.hero-movil {
			padding-top: 1rem;
			border-top: 2px solid var(--text-primary);
			overflow-y: clip;
		}
	}

	.mando {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 1.25rem;
		margin-top: 1rem;
		padding-top: 1rem;
		border-top: 2px solid var(--text-primary);
	}

	p {
		margin: 0;
		/* Siempre cuatro líneas: al cambiar el texto, el botón no se mueve de debajo del dedo. */
		min-height: 6em;
		font-size: var(--texto-base);
		line-height: 1.5;
		color: var(--text-secondary);
	}

	strong {
		color: var(--text-primary);
	}

	.compras {
		display: block;
		font-variant-numeric: tabular-nums;
	}

	.compras b {
		color: var(--text-primary);
	}

	button {
		flex-shrink: 0;
		padding: 0.8rem 1.2rem;
		border: 2px solid var(--text-primary);
		border-radius: var(--radio-full);
		background: none;
		color: var(--text-primary);
		font: inherit;
		font-size: var(--texto-m);
		font-weight: 700;
		cursor: pointer;
	}

	button:hover {
		background: var(--text-primary);
		color: var(--bg-primary);
	}

	@media (max-width: 640px) {
		.mando {
			flex-direction: column;
			align-items: stretch;
			gap: 0.75rem;
		}
	}
</style>
