<script lang="ts">
	import Icono from './Icono.svelte';
	import IconoActivo from './IconoActivo.svelte';
	import { portfolio } from '$lib/stores/portfolio.svelte';
	import type { PortfolioPosition, HoldingData } from '$lib/types';
	import { formatCurrency, isMarketOpen, simboloDivisa } from '$lib/utils';
	import { tickerLabel } from '$lib/asset-label';
	import LedgerModal from './LedgerModal.svelte';
	import EditReasonPrompt from './EditReasonPrompt.svelte';
	import { LL } from '$lib/i18n/i18n-svelte';

	interface Props {
		position: PortfolioPosition;
		onUpdateHolding: (ticker: string, data: Partial<HoldingData>) => void;
		onUpdatePrice: (ticker: string, price: number) => void;
	}

	let { position, onUpdateHolding, onUpdatePrice }: Props = $props();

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

	const isCash = $derived(position.asset.ticker.startsWith('CASH-'));

	const displayHoldings = $derived((Math.round(position.holdings * 100) / 100).toString());
	const displayAvgCost = $derived((Math.round(position.avgCost * 1000) / 1000).toString());

	const currentPerfValue = $derived(
		isCash ? position.asset.manualInterestRate : (
			perfFilter === 'YTD' ? position.ytdChangePercent 
			: perfFilter === 'MTD' ? position.mtdChangePercent 
			: position.oneMonthChangePercent
		)
	);


	const isCrypto = $derived(
		['btc', 'eth'].some(t => position.asset.ticker.toLowerCase().includes(t)) || 
		['bitcoin', 'ethereum'].some(n => position.asset.name.toLowerCase().includes(n))
	);

	// Determinar el nivel de desviación para el color de estado
	const deviationLevel = $derived(
		Math.abs(position.deviation) < 0.0001 
			? 'ok' 
			: (position.deviation > 0 ? 'above' : 'below')
	);

	const deviationSign = $derived(
		position.deviation > 0.001 ? '+' : ''
	);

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

<div class="asset-card" style="--accent: {position.asset.color}">
	<div class="card-header">
		<div class="asset-identity">
			<!--
				⚠️ **El icono abre el libro, y no es un adorno nuevo: es lo que
				`CompactAssetRow` ya hacía.** Aquí el único abridor estaba dentro de
				`{#if useLedger}`, y el único interruptor para *activar* el modo libro
				vive dentro de ese mismo modal — o sea, un ciclo cerrado: no podías
				activarlo porque para llegar al interruptor hacía falta tenerlo ya
				activado. Y las dos vistas son intercambiables en el mismo sitio, así
				que la misma acción estaba o no estaba según el modo de vista elegido.
				`ManageAssets` tampoco lo condiciona (usa `class:active`, no `{#if}`),
				lo que confirma que la condición de aquí era el descuido.
			-->
			<button
				class="asset-icon-wrapper"
				onclick={() => showLedger = true}
				title={useLedger ? $LL.ledger.active() : $LL.ledger.title_open_ledger()}
			>
				<IconoActivo asset={position.asset} />
				{#if !isCash}

					<span class="market-dot" class:open={isMarketOpen(position.asset.ticker, position.marketState)} class:closed={!isMarketOpen(position.asset.ticker, position.marketState)} title={position.marketState || $LL.dashboard.market_state_unknown()}></span>
				{/if}
			</button>
			<div class="asset-info">
				<!--
					⚠️ Por `tickerLabel()` y no crudo. Para un ETF o una acción no cambia
					nada —devuelve el ticker, que es el mejor rótulo corto que hay—, pero
					el ticker de un **fondo** es su ISIN o su código `0P…` de Yahoo, así
					que el titular de la tarjeta era literalmente `0P0001XF40.F` con el
					nombre de verdad debajo en pequeño. La función existía, documentada y
					con tests, y solo la llamaba `DriftChart`: era invisible porque la
					cartera de ejemplo no tenía ni un fondo.
				-->
				<span class="ticker" title={position.asset.ticker}>{tickerLabel(position.asset)}</span>
				<h3 class="asset-name" title={position.asset.name}>{position.asset.name}</h3>
			</div>
		</div>
		<div class="header-right-info">
			{#if useLedger}
				<button class="ledger-badge active" onclick={() => showLedger = true} title="{$LL.ledger.active()} — {$LL.ledger.title_history()}">
					<Icono nombre="libro" />
				</button>
			{/if}
			<div class="target-badge">{$LL.dashboard.percent(position.asset.targetWeight)}</div>
		</div>
		<div class="asset-meta">
			{#if isCash}
				<span class="asset-ter" title={$LL.db.interest_tooltip()}>{$LL.dashboard.percent(position.asset.manualInterestRate ?? 0)} TIN</span>
			{:else}
				{#if position.asset.isin}<span class="asset-isin">{position.asset.isin}</span>{/if}
				<span class="asset-ter" title="Total Expense Ratio">{$LL.dashboard.percent(position.asset.ter)} TER</span>
			{/if}
			{#if position.lastUpdate && !isCash}
				<span class="asset-time">{$LL.dashboard.last_update({ date: new Date(position.lastUpdate) })}</span>
			{/if}
			{#if isCrypto && portfolio.btcPrice > 0}
				<span class="btc-spot-price">
					{position.asset.ticker.includes('ETH') ? 'ETH' : 'BTC'}
					<span class="btc-value">{$LL.dashboard.currency(position.asset.ticker.includes('ETH') ? portfolio.prices['ETH-EUR']?.price || 0 : portfolio.btcPrice)}</span>
				</span>
			{/if}
		</div>
	</div>

	<div class="card-body">
		<div class="inputs-grid" class:is-cash={isCash}>
			<div class="input-field">
				<label class="field-label" for="holdings-{position.asset.ticker}">
					{isCash ? $LL.dashboard.cash_balance() : $LL.dashboard.holdings()}
				</label>
				<div class="input-wrapper">
					<input
						id="holdings-{position.asset.ticker}"
						type="number"
						class="modern-input"
						value={isEditingHoldings ? editHoldingsValue : displayHoldings}
						oninput={handleHoldingsInput}
						onblur={handleHoldingsBlur}
						onfocus={handleHoldingsFocus}
						onwheel={(e) => e.preventDefault()}
						min="0"
						step={isCash ? "0.01" : "0.001"}
						placeholder="0"
						inputmode="decimal"
						readonly={useLedger}
					/>
					{#if isCash}<span class="input-suffix is-cash">€</span>{/if}
				</div>
			</div>
			
			{#if !isCash}
				<div class="input-field">
					<label class="field-label" for="avgcost-{position.asset.ticker}">{$LL.dashboard.avg_cost()}</label>
					<div class="input-wrapper">
						<input
							id="avgcost-{position.asset.ticker}"
							type="number"
							class="modern-input"
							value={isEditingAvgCost ? editAvgCostValue : displayAvgCost}
							oninput={handleAvgCostInput}
							onblur={() => (isEditingAvgCost = false)}
							onfocus={handleAvgCostFocus}
							onwheel={(e) => e.preventDefault()}
							min="0"
							step="0.01"
							placeholder="0.00"
							inputmode="decimal"
							readonly={useLedger}
						/>
						<span class="input-suffix">{currencySymbol}</span>
					</div>
				</div>
			{/if}
		</div>

		{#if pendingEdit}
			<EditReasonPrompt edit={pendingEdit} />
		{/if}

		<!-- Compact stats -->
		<div class="metrics-row">
			{#if !isCash}
				<div class="metric">
					<span class="metric-label">{$LL.dashboard.price()}</span>
					<div class="metric-content">
						{#if position.unitPrice > 0}
							<!-- El precio está en la divisa del activo, así que se etiqueta con
							     la suya y no con la base, igual que hace CompactAssetRow. -->
							<span class="metric-value">{formatCurrency(portfolio.prices[position.asset.ticker]?.price || 0, assetCurrency, 2)}</span>
						{:else}
							<input 
								type="number" 
								class="price-ghost-input" 
								placeholder={`0.00 ${currencySymbol}`} 
								onwheel={(e) => e.preventDefault()}
								oninput={(e) => {
									const val = parseFloat((e.target as HTMLInputElement).value);
									if (!isNaN(val)) onUpdatePrice(position.asset.ticker, val);
								}}
							/>
						{/if}
					</div>
				</div>
			{/if}
			<div class="metric">
				<span class="metric-label">{$LL.dashboard.value_total()}</span>
				<div class="metric-content">
					<span class="metric-value highlight privacy-blur">{$LL.dashboard.currency(position.totalValue)}</span>
				</div>
			</div>
			<button 
				class="metric pnl-metric clickable-metric" 
				class:positive={(currentPerfValue ?? 0) > 0} 
				class:negative={(currentPerfValue ?? 0) < 0}
				onclick={() => {
					if (isCash) return;
					if (perfFilter === 'YTD') perfFilter = 'MTD';
					else if (perfFilter === 'MTD') perfFilter = '1M';
					else perfFilter = 'YTD';
				}}
				style={isCash ? 'cursor: default' : ''}
				title={isCash ? $LL.db.interest_tooltip() : $LL.db.perf_tooltip()}
			>
				<span class="metric-label">
					{isCash ? $LL.db.cash_yield() : perfFilter}
					{#if !isCash}
						<svg class="perf-icon" viewBox="0 0 24 24" width="10" height="10" fill="none" stroke="currentColor" stroke-width="3">
							<path d="M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
						</svg>
					{/if}
				</span>
				<div class="metric-content">
					<span class="profit-tag">
						{currentPerfValue !== undefined 
							? ((currentPerfValue ?? 0) > 0 ? '+' : '') + $LL.dashboard.percent(currentPerfValue ?? 0) 
							: '--'}
					</span>
				</div>
			</button>
			{#if !isCash}
				<div class="metric pnl-metric" class:positive={position.profit > 0} class:negative={position.profit < 0}>
					<span class="metric-label">{$LL.dashboard.total()}</span>
					<div class="metric-content">
						{#if position.costMissing}
							<span class="cost-period">{$LL.dashboard.cost_missing()}</span>
						{:else}
							<span class="metric-value privacy-blur">
								{position.profit > 0 ? '+' : ''}{$LL.dashboard.currency(position.profit)}
							</span>
							<span class="profit-tag">
								{position.profit > 0 ? '+' : ''}{$LL.dashboard.percent(position.profitPercent)}
							</span>
						{/if}
					</div>
				</div>
			{/if}
			{#if position.asset.ter > 0 && !isCash && position.asset.manualInterestRate === undefined}
				<div class="metric cost-metric">
					<span class="metric-label">{$LL.dashboard.estimated_cost()}</span>
					<div class="metric-content">
						<span class="metric-value privacy-blur">{$LL.dashboard.currency(position.totalValue * position.asset.ter)}</span>
						<span class="cost-period">{$LL.dashboard.per_year()}</span>
					</div>
				</div>
			{/if}
		</div>

		<!-- Weight progress -->
		<div class="weight-track-wrapper">
			<div class="weight-info">
				<span class="current-weight">
					{$LL.dashboard.percent(position.currentWeight)}
				</span>
				{#if position.asset.targetWeight > 0}
					<span class="deviation-tag" data-level={deviationLevel}>
						{deviationSign}{$LL.dashboard.percent(position.deviation)}
					</span>
				{/if}
			</div>
			<div class="progress-container">
				<div class="progress-bg">
					<div
						class="progress-fill"
						style="width: {Math.min(position.currentWeight * 100, 100)}%"
					></div>
					<div
						class="target-marker"
						style="left: {(position.asset.targetWeight > 0 ? position.asset.targetWeight : position.currentWeight) * 100}%"
						title={position.asset.targetWeight > 0
							? $LL.db.target_tooltip_value({ target: $LL.dashboard.percent(position.asset.targetWeight) })
							: $LL.db.target_tooltip_none()}
					></div>
				</div>
			</div>
		</div>
	</div>
</div>

<style>
	.asset-card {
		display: flex;
		flex-direction: column;
		gap: 1.1rem;
		padding: 1.25rem;
		background: var(--bg-card);
		border: 1px solid var(--border-subtle);
		border-radius: var(--radio-l);
	}

	.card-header {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: start;
		gap: 0.75rem;
	}

	.asset-identity {
		display: flex;
		align-items: center;
		gap: 0.85rem;
		min-width: 0;
	}

	.asset-info {
		flex: 1;
		min-width: 0;
	}

	.asset-icon-wrapper {
		width: 44px;
		height: 44px;
		background: none;
		border: 0;
		border-radius: var(--radio-m);
		position: relative;
		flex-shrink: 0;
		/* Es un <button> desde que abre el libro: hay que soltar lo que el agente
		   de usuario le pone por serlo. El anillo de foco es global y no se toca. */
		padding: 0;
		font: inherit;
		font-size: calc(44px / 2.1);
		color: inherit;
		cursor: pointer;
	}

	.asset-icon-wrapper :global(.market-dot) {
		position: absolute;
		bottom: -2px;
		right: -2px;
		margin: 0;
		border: 2px solid var(--bg-overlay);
		width: 12px;
		height: 12px;
	}

	.ticker,
	.asset-name {
		display: block;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.ticker {
		font-weight: 700;
		color: var(--text-primary);
	}

	.asset-name {
		margin: 0;
		font-size: var(--texto-s);
		font-weight: 500;
		color: var(--text-muted);
	}

	.header-right-info {
		display: flex;
		align-items: center;
		gap: 0.4rem;
	}

	.asset-meta {
		grid-column: 1 / -1;
		display: flex;
		flex-wrap: wrap;
		gap: 0.1rem 0.9rem;
		font-size: var(--texto-xs);
		color: var(--text-muted);
	}

	.asset-meta > span {
		white-space: nowrap;
	}

	.btc-value {
		font-weight: 700;
		color: var(--text-primary);
	}

	.target-badge {
		/*
		 * ⚠️ **`--accent` es el color del activo —de `ASSET_COLORS`— y eso es una
		 * MARCA, no tinta.** Esos tonos están validados para pintar un arco o una
		 * barra sobre `#0d0d12`, donde les basta con 3:1; como texto necesitan 4,5 y
		 * medido daban **3,35:1**. Se deriva la tinta mezclando con el color de
		 * texto del tema, igual que `--card-ink` en la portada de herramientas: en
		 * oscuro aclara y en claro oscurece, conservando el tono que identifica al
		 * activo.
		 *
		 * Solo lo cazó el e2e con cartera sembrada: sin objetivos esta insignia no
		 * se pinta.
		 */
		background: color-mix(in srgb, var(--accent) 15%, transparent);
		color: color-mix(in srgb, var(--accent) 62%, var(--text-primary));
		padding: 0.25rem 0.5rem;
		border-radius: var(--radio-s);
		font-size: var(--texto-xs);
		font-weight: 800;
		line-height: 1;
	}

	.ledger-badge {
		display: grid;
		place-items: center;
		padding: 0.25rem;
		background: none;
		border: 1px solid var(--border-subtle);
		border-radius: var(--radio-m);
		color: var(--text-secondary);
		font-size: var(--texto-m);
		cursor: pointer;
	}

	.ledger-badge:hover {
		background: var(--bg-card-hover);
		border-color: var(--border-strong);
	}

	.card-body {
		display: flex;
		flex-direction: column;
		gap: 1.1rem;
	}

	.inputs-grid {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.75rem;
	}

	.inputs-grid.is-cash {
		grid-template-columns: 1fr;
	}

	.input-field {
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
	}

	.field-label,
	.metric-label {
		font-size: var(--texto-xs);
		font-weight: 600;
		color: var(--text-muted);
	}

	.input-wrapper {
		position: relative;
		display: flex;
		align-items: center;
	}

	.modern-input {
		width: 100%;
		background: var(--bg-card);
		border: 1px solid var(--border-strong);
		border-radius: var(--radio-m);
		padding: 0.6rem 0.8rem;
		color: var(--text-primary);
		font-size: var(--texto-base);
		font-weight: 600;
		outline: none;
	}

	.modern-input:focus {
		border-color: var(--accent-blue);
		box-shadow: 0 0 0 1px var(--accent-blue);
	}

	/* Lo que manda el libro se lee, no se escribe: pierde la caja. */
	.modern-input[readonly] {
		width: auto;
		min-width: 0;
		field-sizing: content;
		appearance: textfield;
		padding-inline: 0;
		background: none;
		border-color: transparent;
		cursor: default;
	}

	.input-suffix {
		position: absolute;
		right: 0.85rem;
		font-size: var(--texto-m);
		color: var(--text-muted);
		font-weight: 700;
		pointer-events: none;
	}

	.modern-input[readonly] + .input-suffix {
		position: static;
		margin-left: 0.3rem;
	}

	.input-suffix.is-cash {
		color: var(--text-primary);
	}

	.metrics-row {
		display: grid;
		grid-template-columns: repeat(2, 1fr);
	}

	.metric {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.15rem;
		min-width: 0;
		padding: 0.6rem 0.5rem 0.6rem 0;
		border: 0;
		border-top: 1px solid var(--border-subtle);
	}

	.metric:last-child:nth-child(odd) {
		grid-column: 1 / -1;
	}

	.metric-label {
		display: flex;
		align-items: center;
		gap: 0.3rem;
	}

	.metric-content {
		display: flex;
		align-items: baseline;
		flex-wrap: wrap;
		gap: 0 0.4rem;
	}

	.clickable-metric {
		background: none;
		cursor: pointer;
		text-align: left;
		color: inherit;
		font: inherit;
	}

	.clickable-metric:hover .metric-label {
		color: var(--text-primary);
	}

	.metric-value {
		font-size: var(--texto-m);
		font-weight: 700;
		color: var(--text-primary);
		white-space: nowrap;
	}

	.profit-tag {
		font-size: var(--texto-s);
		font-weight: 700;
	}

	.pnl-metric.positive :is(.metric-value, .profit-tag) { color: var(--state-positive); }
	.pnl-metric.negative :is(.metric-value, .profit-tag) { color: var(--state-negative); }

	.cost-period {
		font-size: var(--texto-xs);
		color: var(--text-muted);
	}

	.price-ghost-input {
		background: transparent;
		border: none;
		border-bottom: 1px dashed var(--border-strong);
		width: 100%;
		color: var(--text-primary);
		font-size: var(--texto-m);
		padding: 0;
		outline: none;
	}

	.price-ghost-input:focus {
		border-bottom-color: var(--accent-blue);
	}

	.weight-track-wrapper {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	.weight-info {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
	}

	.current-weight {
		font-weight: 800;
		color: var(--text-primary);
	}

	.deviation-tag {
		font-size: var(--texto-s);
		font-weight: 700;
	}

	/* Los mismos tonos que la desviación en Composición: pesar de más no es ganar. */
	[data-level='ok'] { color: var(--text-muted); }
	[data-level='above'] { color: var(--accent-orange-ink); }
	[data-level='below'] { color: var(--accent-blue-ink); }

	.progress-bg {
		position: relative;
		height: 8px;
		background: var(--bg-card-hover);
		border-radius: var(--radio-s);
	}

	.progress-fill {
		height: 100%;
		background: var(--accent);
		border-radius: var(--radio-s);
		transition: width 0.4s ease;
	}

	.target-marker {
		position: absolute;
		top: -4px;
		width: 3px;
		height: 16px;
		background: var(--text-primary);
		border-radius: 2px;
		transform: translateX(-50%);
	}

	@media (min-width: 1024px) {
		.asset-card {
			padding: 1.5rem;
		}
	}
</style>
