<script lang="ts">
	import Icono from './Icono.svelte';
	import IconoActivo from './IconoActivo.svelte';
	import { portfolio } from '$lib/stores/portfolio.svelte';
	import type { PortfolioPosition, HoldingData } from '$lib/types';
	import { formatEUR, formatPrice, formatPercent, isMarketOpen, simboloDivisa } from '$lib/utils';
	import { tickerLabel } from '$lib/asset-label';
	import LedgerModal from './LedgerModal.svelte';
	import EditReasonPrompt from './EditReasonPrompt.svelte';
	import { LL } from '$lib/i18n/i18n-svelte';

	interface Props {
		position: PortfolioPosition;
		onUpdateHolding: (ticker: string, data: Partial<HoldingData>) => void;
	}

	let { position, onUpdateHolding }: Props = $props();

	let isEditingHoldings = $state(false);
	let editHoldingsValue = $state('');
	
	let isEditingAvgCost = $state(false);
	let editAvgCostValue = $state('');
	let showLedger = $state(false);

	const useLedger = $derived(portfolio.holdings[position.asset.ticker]?.useLedger ?? false);

	/** Participaciones al entrar en el campo, para calcular el delta al salir. */
	let sharesAtFocus: number | null = null;
	const pendingEdit = $derived(portfolio.pendingEditByTicker[position.asset.ticker]);

	// Filtro de rendimiento seleccionado
	let perfFilter = $state<'YTD' | 'MTD' | '1M'>('YTD');

	const displayHoldings = $derived((Math.round(position.holdings * 1000) / 1000).toString());
	const displayAvgCost = $derived((Math.round(position.avgCost * 1000) / 1000).toString());

	const assetCurrency = $derived(portfolio.prices[position.asset.ticker]?.currency || 'EUR');
	const currencySymbol = $derived(simboloDivisa(assetCurrency));

	function handleHoldingsInput(e: Event) {
		if (useLedger) return;
		const target = e.target as HTMLInputElement;
		editHoldingsValue = target.value;
		isEditingHoldings = true;
		const parsed = parseFloat(target.value);
		if (!isNaN(parsed) && parsed >= 0) {
			onUpdateHolding(position.asset.ticker, { shares: parsed });
		} else if (target.value === '' || target.value === '0') {
			onUpdateHolding(position.asset.ticker, { shares: 0 });
		}
	}

	function handleAvgCostInput(e: Event) {
		if (useLedger) return;
		const target = e.target as HTMLInputElement;
		editAvgCostValue = target.value;
		isEditingAvgCost = true;
		const parsed = parseFloat(target.value);
		if (!isNaN(parsed) && parsed >= 0) {
			onUpdateHolding(position.asset.ticker, { avgCost: parsed });
		} else if (target.value === '' || target.value === '0') {
			onUpdateHolding(position.asset.ticker, { avgCost: 0 });
		}
	}

	function handleHoldingsFocus(e: Event) {
		if (useLedger) return;
		const target = e.target as HTMLInputElement;
		editHoldingsValue = target.value;
		isEditingHoldings = true;
		sharesAtFocus = position.holdings;
	}

	/**
	 * El cambio se registra al salir del campo, nunca en cada tecla: teclear "200"
	 * sobre "500" pasa por los estados 2 y 20, y anotarlos generaría ventas que
	 * nunca ocurrieron.
	 */
	function handleHoldingsBlur() {
		isEditingHoldings = false;
		if (useLedger || sharesAtFocus === null) return;
		portfolio.commitHoldingEdit(position.asset.ticker, sharesAtFocus, position.holdings);
		sharesAtFocus = null;
	}

	function handleAvgCostFocus(e: Event) {
		if (useLedger) return;
		const target = e.target as HTMLInputElement;
		editAvgCostValue = target.value;
		isEditingAvgCost = true;
	}
</script>

{#if showLedger}
	<LedgerModal asset={position.asset} onClose={() => showLedger = false} />
{/if}

<div class="compact-row" class:ledger-active={useLedger}>
	<div class="cell-identity">
		<button class="asset-icon" onclick={() => showLedger = true} title={useLedger ? $LL.ledger.active() : $LL.ledger.title_open_ledger()}>
			<IconoActivo asset={position.asset} />
			<span class="market-dot" class:open={isMarketOpen(position.asset.ticker, position.marketState)} class:closed={!isMarketOpen(position.asset.ticker, position.marketState)} title={position.marketState || $LL.dashboard.market_state_unknown()}></span>

			{#if useLedger}
				<span class="ledger-indicator"><Icono nombre="libro" /></span>
			{/if}
		</button>
		<div class="asset-names">
		<!--
				⚠️ `tickerLabel()`, no el ticker partido por el punto. Ese `split` dejaba
				`0P0001XF40` —el código de Yahoo **sin** su sufijo— como rótulo de un fondo.
				Para un ETF sigue quitando el mercado (`IWDA.AS` → `IWDA`), que es lo que se
				quería; para un fondo cae al nombre, que es lo que informa.
			-->
			<span class="asset-ticker" title={position.asset.ticker}>
				{tickerLabel(position.asset).split('.')[0]}
			</span>
			<span class="asset-name" title={position.asset.name}>{position.asset.name}</span>
		</div>
	</div>

	<div class="cell-inputs">
		<div class="input-mini">
			<label for="c-holdings-{position.asset.ticker}">{$LL.db.shares_short()}</label>
			<input
				id="c-holdings-{position.asset.ticker}"
				type="number"
				value={isEditingHoldings ? editHoldingsValue : displayHoldings}
				oninput={handleHoldingsInput}
				onblur={handleHoldingsBlur}
				onfocus={handleHoldingsFocus}
				onwheel={(e) => e.preventDefault()}
				min="0" step="0.001" placeholder="0" inputmode="decimal"
				readonly={useLedger}
			/>
		</div>
		<div class="input-mini">
			<label for="c-avgcost-{position.asset.ticker}">{$LL.db.cost_short()}</label>
			<div class="input-with-symbol">
				<input
					id="c-avgcost-{position.asset.ticker}"
					type="number"
					value={isEditingAvgCost ? editAvgCostValue : displayAvgCost}
					oninput={handleAvgCostInput}
					onblur={() => (isEditingAvgCost = false)}
					onfocus={handleAvgCostFocus}
					onwheel={(e) => e.preventDefault()}
					min="0" step="0.01" placeholder="0.00" inputmode="decimal"
					readonly={useLedger}
				/>
			</div>
		</div>
	</div>

	<div class="cell-metrics">
		<div class="metric-pair">
			<span class="m-label">{$LL.dashboard.price()}</span>
			<span class="m-value">{formatPrice(portfolio.prices[position.asset.ticker]?.price || 0, assetCurrency)}</span>
		</div>
		<div class="metric-pair">
			<span class="m-label">{$LL.dashboard.total()}</span>
			<span class="m-value highlight privacy-blur">{formatEUR(position.totalValue)}</span>
		</div>
	</div>

	<div class="cell-performance">
		<button 
			class="perf-row clickable-perf" 
			class:positive={((perfFilter === 'YTD' ? position.ytdChangePercent : perfFilter === 'MTD' ? position.mtdChangePercent : position.oneMonthChangePercent) ?? 0) > 0} 
			class:negative={((perfFilter === 'YTD' ? position.ytdChangePercent : perfFilter === 'MTD' ? position.mtdChangePercent : position.oneMonthChangePercent) ?? 0) < 0}
			onclick={() => {
				if (position.asset.manualInterestRate !== undefined) return;
				if (perfFilter === 'YTD') perfFilter = 'MTD';
				else if (perfFilter === 'MTD') perfFilter = '1M';
				else perfFilter = 'YTD';
			}}
			style={position.asset.manualInterestRate !== undefined ? 'cursor: default' : ''}
		>
			<span class="perf-label">
				{position.asset.manualInterestRate !== undefined ? 'TIN' : perfFilter}
				{#if position.asset.manualInterestRate === undefined}
					<svg class="perf-icon" viewBox="0 0 24 24" width="10" height="10" fill="none" stroke="currentColor" stroke-width="3">
						<path d="M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
					</svg>
				{/if}
			</span>
			<div class="perf-values">
				<span class="perf-pct">
					{#if position.asset.manualInterestRate !== undefined}
						{formatPercent(position.asset.manualInterestRate)}
					{:else}
						{((perfFilter === 'YTD' ? position.ytdChangePercent : perfFilter === 'MTD' ? position.mtdChangePercent : position.oneMonthChangePercent) !== undefined) 
							? (((perfFilter === 'YTD' ? position.ytdChangePercent : perfFilter === 'MTD' ? position.mtdChangePercent : position.oneMonthChangePercent) ?? 0) > 0 ? '+' : '') + formatPercent((perfFilter === 'YTD' ? position.ytdChangePercent : perfFilter === 'MTD' ? position.mtdChangePercent : position.oneMonthChangePercent) ?? 0) 
							: '--'}
					{/if}
				</span>
			</div>
		</button>
		<div class="perf-row total" class:positive={position.profit > 0} class:negative={position.profit < 0}>
			<span class="perf-label">Total</span>
			<div class="perf-values">
				{#if position.costMissing}
					<span class="perf-pct">{$LL.dashboard.cost_missing()}</span>
				{:else}
					<span class="perf-val privacy-blur">{position.profit > 0 ? '+' : ''}{formatEUR(position.profit)}</span>
					<span class="perf-pct">({position.profit > 0 ? '+' : ''}{formatPercent(position.profitPercent)})</span>
				{/if}
			</div>
		</div>
		<!--
			⚠️ **Lo que te cuesta el activo al año, que aquí no estaba.** La tarjeta
			grande lo lleva desde siempre y esta fila no, así que cambiar de vista hacía
			desaparecer una cifra sin que nada lo dijera — y la vista compacta es
			precisamente la que se usa para comparar posiciones entre sí, que es cuando
			el coste importa. Misma condición y mismas claves que la tarjeta, para que
			las dos vistas no puedan divergir en cuándo lo enseñan.
		-->
		{#if position.asset.ter > 0 && position.asset.manualInterestRate === undefined}
			<div class="perf-row coste">
				<span class="perf-label">{$LL.dashboard.estimated_cost()}</span>
				<div class="perf-values">
					<span class="perf-val privacy-blur">
						{$LL.dashboard.currency(position.totalValue * position.asset.ter)}
					</span>
					<span class="perf-pct">{$LL.dashboard.per_year()}</span>
				</div>
			</div>
		{/if}
	</div>

	<div class="cell-weight">
		<span class="w-current">{formatPercent(position.currentWeight)}</span>
		{#if position.asset.targetWeight > 0}
			<span class="w-target">/ {position.asset.targetWeight * 100 % 1 === 0 ? formatPercent(position.asset.targetWeight, 0) : formatPercent(position.asset.targetWeight, 1)}</span>
		{/if}
	</div>

	{#if pendingEdit}
		<div class="cell-prompt">
			<EditReasonPrompt edit={pendingEdit} compact />
		</div>
	{/if}
</div>

<style>
	.cell-prompt {
		grid-column: 1 / -1;
	}

	.compact-row {
		display: grid;
		grid-template-columns: 2fr 1.8fr 1.3fr 1.9fr 0.8fr;
		gap: 1rem;
		padding: 0.85rem 0;
		border-bottom: 1px solid var(--border-subtle);
		align-items: center;
	}

	.cell-identity {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		min-width: 0;
	}

	.asset-icon {
		font-size: calc(36px / 2.1);
		width: 36px;
		height: 36px;
		background: none;
		border: 0;
		border-radius: var(--radio-m);
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		position: relative;
		cursor: pointer;
		padding: 0;
		color: inherit;
		line-height: 1;
	}

	.ledger-indicator {
		position: absolute;
		top: -6px;
		right: -6px;
		display: grid;
		padding: 1px;
		border-radius: var(--radio-s);
		background: var(--bg-overlay);
		color: var(--text-secondary);
		font-size: var(--texto-xs);
	}

	.asset-icon :global(.market-dot) {
		position: absolute;
		bottom: -2px;
		right: -2px;
		margin: 0;
		border: 2px solid var(--bg-primary);
		width: 10px;
		height: 10px;
	}

	.asset-names {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}

	.asset-ticker {
		font-size: var(--texto-m);
		font-weight: 700;
		color: var(--text-primary);
	}

	.asset-name {
		font-size: var(--texto-xs);
		color: var(--text-muted);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.cell-inputs {
		display: flex;
		gap: 0.5rem;
	}

	.input-mini {
		display: flex;
		flex-direction: column;
		gap: 0.2rem;
		flex: 1;
	}

	.input-mini label {
		font-size: var(--texto-xs);
		color: var(--text-muted);
	}

	.input-mini input {
		width: 100%;
		background: var(--bg-card);
		border: 1px solid var(--border-strong);
		border-radius: var(--radio-m);
		padding: 0.35rem 0.5rem;
		color: var(--text-primary);
		font-size: var(--texto-s);
		outline: none;
	}

	/* Lo que manda el libro se lee, no se escribe: pierde la caja. */
	.ledger-active .input-mini input {
		padding-inline: 0;
		background: none;
		border-color: transparent;
	}

	.input-mini input:focus {
		border-color: var(--accent-blue);
	}

	.cell-metrics {
		display: flex;
		flex-direction: column;
		gap: 0.2rem;
	}

	.metric-pair {
		display: flex;
		justify-content: space-between;
		font-size: var(--texto-s);
	}

	.m-label {
		color: var(--text-muted);
		margin-right: 0.5rem;
	}

	.m-value {
		font-weight: 600;
	}

	.cell-performance {
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
		align-items: flex-end;
	}

	.perf-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		width: 100%;
		font-size: var(--texto-s);
		font-weight: 700;
	}

	/*
	 * El coste va en tono apagado: es un dato de contexto, no un resultado. Si
	 * llevara el mismo peso que el «Total» competiría con la cifra que se viene a
	 * mirar, y el proyecto ya tiene esa distinción hecha en la columna de
	 * herramientas entre una cifra de la cartera y un supuesto.
	 */
	.perf-row.coste .perf-label,
	.perf-row.coste .perf-val,
	.perf-row.coste .perf-pct {
		color: var(--text-muted);
		font-weight: 600;
	}

	.perf-label {
		display: flex;
		align-items: center;
		gap: 0.25rem;
		margin-right: 0.5rem;
		font-size: var(--texto-xs);
		font-weight: 500;
		color: var(--text-muted);
	}

	.perf-values {
		display: flex;
		align-items: baseline;
		gap: 0.4rem;
	}

	.perf-row.positive { color: var(--state-positive); }
	.perf-row.negative { color: var(--state-negative); }
	.perf-row:not(.positive):not(.negative) { color: var(--text-muted); }

	.clickable-perf {
		background: none;
		border: 0;
		padding: 0;
		cursor: pointer;
		font-family: inherit;
	}

	.clickable-perf:hover .perf-label {
		color: var(--text-primary);
	}

	.perf-pct {
		font-size: var(--texto-xs);
	}

	.cell-weight {
		text-align: right;
		display: flex;
		flex-direction: column;
	}

	.w-current {
		font-size: var(--texto-m);
		font-weight: 800;
		color: var(--text-primary);
	}

	.w-target {
		font-size: var(--texto-xs);
		color: var(--text-muted);
	}

	@media (max-width: 1024px) {
		.compact-row {
			grid-template-columns: 1fr;
			grid-template-rows: auto;
			gap: 0.5rem;
		}

		.cell-identity {
			margin-bottom: 0.5rem;
		}

		.cell-metrics, .cell-performance, .cell-weight {
			flex-direction: row;
			justify-content: space-between;
			align-items: center;
		}

		.cell-performance {
			flex-direction: column;
			gap: 0.3rem;
			align-items: stretch;
		}

		.cell-weight {
			flex-direction: row;
			gap: 0.5rem;
		}
	}
</style>
