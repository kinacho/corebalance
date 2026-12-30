<script lang="ts">
	import { explicarDescuadre } from '$lib/cuadrar';
	import { LL, locale } from '$lib/i18n/i18n-svelte';
	import { portfolio } from '$lib/stores/portfolio.svelte';
	import type { Asset, Transaction } from '$lib/types';
	import { formatCurrency, formatShares, simboloDivisa } from '$lib/utils';

	/**
	 * Cuánto tienes de este fondo y a qué precio, en la fila donde se da de alta.
	 *
	 * Con libro las dos cifras salen de las operaciones y no se teclean: lo que se teclea es lo que
	 * dice el banco, para ver si coincide.
	 */
	interface Props {
		asset: Asset;
		onAbrirLibro: (proponer?: Partial<Transaction>) => void;
	}
	let { asset, onAbrirLibro }: Props = $props();

	const esCuenta = $derived(asset.manualInterestRate !== undefined || asset.ticker.startsWith('CASH-'));
	const posicion = $derived(portfolio.effectiveHoldings[asset.ticker]);
	const conLibro = $derived(portfolio.holdings[asset.ticker]?.useLedger ?? false);
	const precio = $derived(portfolio.prices[asset.ticker]);
	const divisa = $derived(precio?.currency || 'EUR');

	/** Lo que se está tecleando, para no reescribir «12.» como «12» a mitad. */
	let editando = $state<{ campo: 'shares' | 'avgCost'; texto: string } | null>(null);
	const valorDe = (campo: 'shares' | 'avgCost') =>
		editando?.campo === campo ? editando.texto : posicion?.[campo] ? String(posicion[campo]) : '';

	function teclear(campo: 'shares' | 'avgCost', texto: string) {
		editando = { campo, texto };
		const valor = texto === '' ? 0 : parseFloat(texto);
		if (Number.isFinite(valor) && valor >= 0) portfolio.updateHolding(asset.ticker, { [campo]: valor });
	}

	let cuadrando = $state(false);
	let delBanco = $state('');
	const veredicto = $derived(
		explicarDescuadre(
			portfolio.transactions.filter((t) => t.ticker === asset.ticker),
			posicion?.shares ?? 0,
			delBanco
		)
	);

	const fecha = (ms: number) => new Date(ms).toLocaleDateString($locale === 'es' ? 'es-ES' : 'en-US');

	const explicacion = $derived.by(() => {
		const v = veredicto;
		if (!v) return '';
		const t = $LL.cuadrar;
		if (v.tipo === 'cuadra') return t.cuadra();
		const n = formatShares(v.diferencia);
		switch (v.tipo) {
			case 'al-reves':
				return t.al_reves({ n, suyas: formatShares(v.operacion.shares), fecha: fecha(v.operacion.date) });
			case 'repetida':
				return t.repetida({ n, fecha: fecha(v.operacion.date) });
			case 'de-mas':
				return t.de_mas({ n, fecha: fecha(v.operacion.date) });
			case 'falta-salida':
				return t.falta_salida({ n });
			case 'falta-entrada':
				return precio?.price
					? t.falta_entrada_importe({ n, importe: formatCurrency(v.diferencia * precio.price, divisa, 0) })
					: t.falta_entrada({ n });
		}
	});

	/** Lo que falta se lleva puesto al libro; la fecha y el precio los tiene el extracto. */
	function resolver() {
		if (veredicto?.tipo === 'falta-entrada') onAbrirLibro({ type: 'buy', shares: veredicto.diferencia });
		else if (veredicto?.tipo === 'falta-salida') onAbrirLibro({ type: 'sell', shares: veredicto.diferencia });
		else onAbrirLibro();
	}
</script>

{#if conLibro}
	<div class="del-libro">
		<span class="resumen">
			<span class="privacy-blur">
				{#if esCuenta}
					{formatCurrency(posicion?.shares ?? 0, divisa)}
				{:else}
					{$LL.cuadrar.resumen({
						shares: formatShares(posicion?.shares ?? 0),
						coste: formatCurrency(posicion?.avgCost ?? 0, divisa)
					})}
				{/if}
			</span>
			{$LL.cuadrar.del_libro()}
		</span>
		{#if !cuadrando}
			<button class="enlace" onclick={() => (cuadrando = true)}>{$LL.cuadrar.abrir()}</button>
		{/if}
	</div>
	{#if cuadrando}
		<div class="cuadrar">
			<label>
				{$LL.cuadrar.pregunta()}
				<!-- svelte-ignore a11y_autofocus — lo acaba de pedir quien ha pulsado. -->
				<input type="text" inputmode="decimal" autocomplete="off" autofocus bind:value={delBanco} />
			</label>
			{#if veredicto}
				<p class="veredicto" class:bien={veredicto.tipo === 'cuadra'} role="status">{explicacion}</p>
				{#if veredicto.tipo !== 'cuadra'}
					<button class="enlace" onclick={resolver}>
						{veredicto.tipo === 'falta-entrada' || veredicto.tipo === 'falta-salida'
							? $LL.cuadrar.apuntar()
							: $LL.cuadrar.ver_libro()}
					</button>
				{/if}
			{/if}
		</div>
	{/if}
{:else}
	<div class="campos">
		<label>
			{esCuenta ? $LL.dashboard.cash_balance() : $LL.dashboard.holdings()}
			<input
				type="number"
				data-participaciones={asset.ticker}
				min="0"
				step="any"
				inputmode="decimal"
				placeholder="0"
				value={valorDe('shares')}
				oninput={(e) => teclear('shares', e.currentTarget.value)}
				onblur={() => (editando = null)}
				onwheel={(e) => e.preventDefault()}
			/>
		</label>
		{#if !esCuenta}
			<label>
				{$LL.cuadrar.coste({ divisa: simboloDivisa(divisa) })}
				<input
					type="number"
					min="0"
					step="any"
					inputmode="decimal"
					placeholder={precio?.price ? String(Math.round(precio.price * 100) / 100) : '0'}
					value={valorDe('avgCost')}
					oninput={(e) => teclear('avgCost', e.currentTarget.value)}
					onblur={() => (editando = null)}
					onwheel={(e) => e.preventDefault()}
				/>
			</label>
		{/if}
	</div>
{/if}

<style>
	.campos {
		display: flex;
		gap: 0.6rem;
	}

	label {
		display: grid;
		gap: 0.25rem;
		flex: 1;
		min-width: 0;
		font-size: var(--texto-xs);
		font-weight: 600;
		color: var(--text-muted);
	}

	input {
		width: 100%;
		min-height: 2.5rem;
		padding: 0 0.7rem;
		border: 1px solid var(--border-strong);
		border-radius: var(--radio-m);
		background: var(--bg-primary);
		color: var(--text-primary);
		font: inherit;
		font-size: var(--texto-m);
		font-variant-numeric: tabular-nums;
		appearance: textfield;
		-moz-appearance: textfield;
	}

	input::-webkit-outer-spin-button,
	input::-webkit-inner-spin-button {
		appearance: none;
		margin: 0;
	}

	input::placeholder {
		color: var(--text-faint);
	}

	.del-libro {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.25rem 1rem;
		font-size: var(--texto-s);
		color: var(--text-secondary);
	}

	.cuadrar {
		display: grid;
		justify-items: start;
		gap: 0.6rem;
	}

	.cuadrar label {
		width: 100%;
		max-width: 16rem;
	}

	.veredicto {
		margin: 0;
		font-size: var(--texto-s);
		line-height: 1.5;
		color: var(--text-primary);
	}

	.veredicto.bien {
		color: var(--state-positive);
	}

	.enlace {
		min-height: 2.5rem;
		padding: 0;
		border: 0;
		background: none;
		font: inherit;
		font-size: var(--texto-s);
		font-weight: 600;
		color: var(--accent-blue-ink);
		text-decoration: underline;
		text-underline-offset: 0.2em;
		cursor: pointer;
	}
</style>
