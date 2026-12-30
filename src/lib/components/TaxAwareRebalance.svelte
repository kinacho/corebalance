<script lang="ts">
	import { portfolio } from '$lib/stores/portfolio.svelte';
	import { formatCurrency, formatShares } from '$lib/utils';
	import { LL } from '$lib/i18n/i18n-svelte';
	import { SAVINGS_TAX_SINCE, SAVINGS_TAX_YEAR } from '$lib/fiscal';
	import type { MoveKind, TransferMove } from '$lib/traspaso';
	import { planificarTraspaso, meritaApuntar } from '$lib/traspaso-libro';
	import { ui } from '$lib/stores/ui.svelte';
	import LeccionDelPanel from './LeccionDelPanel.svelte';
	import { explicarImpedimento } from '$lib/impedimento';
	import { descriptiveAssetLabel } from '$lib/asset-label';

	/** El camino rápido: mover lo que ya se tiene. Solo se dibuja si hay algo que mover. */
	const plan = $derived(portfolio.taxAwareRebalance);
	/** El plan fiscal va en euros aunque la cartera se mire en otra divisa. */
	const enEuros = (valor: number) => formatCurrency(valor, 'EUR');
	const allMoves = $derived(plan.plans.flatMap((p) => p.moves));
	const freeMoves = $derived(allMoves.filter((m) => m.taxFree));
	const taxableMoves = $derived(allMoves.filter((m) => !m.taxFree));
	const blockedMoves = $derived(allMoves.filter((m) => m.lossBlocked !== null));
	const excludedTickers = $derived([...new Set(plan.plans.flatMap((p) => p.excludedTickers))]);

	/** La desviación que de verdad importa: la peor de todas las categorías. */
	const deviationBefore = $derived(
		plan.plans.reduce((max, p) => Math.max(max, p.maxDeviationBefore), 0)
	);
	const deviationAfter = $derived(
		plan.plans.reduce((max, p) => Math.max(max, p.maxDeviationAfter), 0)
	);

	/** Hay algo que vender y no se sabe por cuánto se compró: un 0 € aquí sería inventado. */
	const facturaDesconocida = $derived(plan.taxIsIncomplete && plan.totalEstimatedTax <= 0);
	const esGratis = $derived(!plan.taxIsIncomplete && plan.totalEstimatedTax <= 0);
	const factura = $derived(
		facturaDesconocida ? $LL.traspaso.sin_calcular() : enEuros(Math.max(0, plan.totalEstimatedTax))
	);

	function kindLabel(kind: MoveKind): string {
		if (kind === 'traspaso') return $LL.traspaso.kind_traspaso();
		if (kind === 'reembolso') return $LL.traspaso.kind_reembolso();
		if (kind === 'efectivo') return $LL.traspaso.kind_efectivo();
		return $LL.traspaso.kind_venta();
	}

	function kindHint(kind: MoveKind): string {
		if (kind === 'traspaso') return $LL.traspaso.kind_traspaso_hint();
		if (kind === 'reembolso') return $LL.traspaso.kind_reembolso_hint();
		if (kind === 'efectivo') return $LL.traspaso.kind_efectivo_hint();
		return $LL.traspaso.kind_venta_hint();
	}

	/**
	 * Apunta el traspaso con las dos patas enlazadas.
	 *
	 * ⚠️ El coste que hereda el destino sale de los lotes del origen, así que se planifica sobre el
	 * libro **ya sembrado**: con el origen en modo manual, su saldo inicial entra con el coste medio
	 * que el usuario puso. Sin ese coste no se apunta y se dice cuál falta.
	 */
	function apuntar(move: TransferMove) {
		const impedimento = portfolio.impedimentoParaApuntar(move.from.ticker, move.to.ticker);
		if (impedimento) {
			const nombreDe = (ticker: string) =>
				descriptiveAssetLabel(ticker === move.from.ticker ? move.from : move.to);
			ui.addToast(explicarImpedimento($LL, impedimento, nombreDe), 'error');
			return;
		}

		const fecha = Date.now();
		const plan = planificarTraspaso({
			origen: move.from,
			destino: move.to,
			transacciones: portfolio.libroConSiembra([move.from.ticker], fecha),
			participacionesOrigen: portfolio.effectiveHoldings[move.from.ticker]?.shares ?? 0,
			precioOrigen: portfolio.precioEnEuros(move.from.ticker),
			precioDestinoHoy: portfolio.precioEnEuros(move.to.ticker),
			// El plan viene expresado en euros, que es la forma en la que el usuario ya lo
			// está leyendo en esta tarjeta.
			cuanto: { modo: 'importe', importe: move.amount },
			/*
			 * Sin `destinoResultante`: aquí no hay nadie escribiendo el extracto, así que
			 * se estima. Quien quiera cuadrar al céntimo con lo que dice su banco lo hace
			 * desde el formulario del libro, que es donde están los dos campos.
			 */
			destinoAntes: {
				participaciones: portfolio.effectiveHoldings[move.to.ticker]?.shares ?? 0,
				costeTotalBase: portfolio.costeEnEuros(move.to.ticker)
			},
			fecha
		});

		if (!meritaApuntar(plan)) return;

		portfolio.registrarTraspaso(plan);
		ui.addToast($LL.ledger.toast_traspaso_hecho(), 'success');
		ui.hapticFeedback('medium');
	}
</script>

{#if plan.hasAnythingToDo}
	<section id="tour-tax" class="camino">
		<h3 class="camino-titulo">{$LL.traspaso.title()}</h3>

		{#if freeMoves.length > 0}
			<div class="moves">
				<h4 class="section-heading">
					<span class="dot free"></span>
					{$LL.traspaso.free_heading()}
					<span class="heading-amount privacy-blur">{enEuros(plan.taxFreeAmount)}</span>
				</h4>
				{#each freeMoves as move (move.from.ticker + move.to.ticker)}
					{@render moveRow(move)}
				{/each}
			</div>
		{/if}

		{#if taxableMoves.length > 0}
			<div class="moves">
				<h4 class="section-heading">
					<span class="dot taxed"></span>
					{$LL.traspaso.taxable_heading()}
					<span class="heading-amount privacy-blur">{enEuros(plan.taxableAmount)}</span>
				</h4>
				{#each taxableMoves as move (move.from.ticker + move.to.ticker)}
					{@render moveRow(move)}
				{/each}
			</div>
		{/if}

		{#each blockedMoves as move (move.from.ticker + move.to.ticker)}
			<div class="warning">
				<strong>{$LL.traspaso.loss_blocked_title()}</strong>
				<p>
					{$LL.traspaso.loss_blocked_desc({
						ticker: move.from.name,
						months: move.lossBlocked!.windowMonths,
						days: move.lossBlocked!.daysUntilSafeRepurchase ?? 0
					})}
				</p>
				<p class="warning-note">{$LL.traspaso.loss_blocked_window()}</p>
			</div>
		{/each}

		<div class="summary">
			<div class="summary-row">
				<span class="summary-label">{$LL.traspaso.summary_tax()}</span>
				<span class="summary-figure" class:privacy-blur={!facturaDesconocida} class:zero={esGratis}>
					{factura}
				</span>
			</div>
			{#if plan.taxIsIncomplete}
				<p class="footnote">{$LL.traspaso.tax_incomplete()}</p>
			{/if}
			<p class="footnote">
				{$LL.traspaso.summary_deviation({
					before: $LL.dashboard.percent(deviationBefore),
					after: $LL.dashboard.percent(deviationAfter)
				})}
			</p>
		</div>

		{#if plan.contributionUsed > 0 && plan.monthsToConvergeByContribution}
			<p class="verdict" class:free={esGratis}>
				{#if plan.taxIsIncomplete}
					{$LL.traspaso.comparison_unknown_verdict()}
				{:else if esGratis}
					{$LL.traspaso.comparison_free_verdict()}
				{:else}
					{$LL.traspaso.comparison_cost_verdict({
						tax: enEuros(plan.totalEstimatedTax),
						months: plan.monthsToConvergeByContribution
					})}
				{/if}
			</p>
		{/if}

		{#if excludedTickers.length > 0}
			<p class="footnote">{$LL.traspaso.excluded({ tickers: excludedTickers.join(', ') })}</p>
		{/if}

		<p class="footnote">
			<!-- eslint-disable-next-line svelte/no-at-html-tags -->
			{@html $LL.traspaso.disclaimer({ since: SAVINGS_TAX_SINCE, year: SAVINGS_TAX_YEAR })}
		</p>
		<details class="fuentes">
			<summary>{$LL.traspaso.sources_label()}</summary>
			<p class="footnote">{$LL.traspaso.sources_body()}</p>
		</details>

		<LeccionDelPanel panel="tax" />
	</section>
{/if}

{#snippet moveRow(move: TransferMove)}
	<div class="move" class:taxed={!move.taxFree}>
		<div class="move-flow">
			<div class="move-side">
				<span class="punto" style="--accent: {move.from.color}" aria-hidden="true"></span>
				<div class="move-meta">
					<span class="move-name">{descriptiveAssetLabel(move.from)}</span>
					<span class="move-shares privacy-blur">
						{$LL.traspaso.sell_shares({ shares: formatShares(move.sharesToSell) })}
					</span>
				</div>
			</div>
			<span class="move-arrow" aria-hidden="true">→</span>
			<div class="move-side">
				<span class="punto" style="--accent: {move.to.color}" aria-hidden="true"></span>
				<div class="move-meta">
					<span class="move-name">{descriptiveAssetLabel(move.to)}</span>
					<span class="move-shares privacy-blur">
						{$LL.traspaso.buy_shares({ shares: formatShares(move.sharesToBuy) })}
					</span>
				</div>
			</div>
		</div>

		<div class="move-numbers">
			<span class="move-amount privacy-blur">{enEuros(move.amount)}</span>
			<span class="move-kind" title={kindHint(move.kind)}>{kindLabel(move.kind)}</span>
		</div>

		{#if move.costeDesconocido}
			<p class="footnote">{$LL.traspaso.unknown_cost()}</p>
		{:else if !move.taxFree}
			<div class="move-tax">
				<span class="tax-item">
					{move.realizedGain >= 0 ? $LL.traspaso.gain_label() : $LL.traspaso.loss_label()}
					<strong class="privacy-blur" class:negative={move.realizedGain < 0}>
						{enEuros(Math.abs(move.realizedGain))}
					</strong>
				</span>
				<span class="tax-item">
					{$LL.traspaso.tax_label()}
					<strong class="privacy-blur">{enEuros(move.estimatedTax)}</strong>
				</span>
			</div>
			{#if move.gainIsPartial}
				<p class="footnote">{$LL.traspaso.partial_gain()}</p>
			{/if}
		{/if}

		<!-- Solo los traspasos: un reembolso o una venta son dos operaciones sueltas, sin coste heredado. -->
		{#if move.kind === 'traspaso'}
			<button class="apuntar-btn" onclick={() => apuntar(move)}>
				{$LL.traspaso.btn_apuntar()}
			</button>
		{/if}
	</div>
{/snippet}

<style>
	/* La caja del camino la pone `QueHagoAhora.svelte`; aquí solo el contenido. */

	.section-heading {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		font-size: var(--texto-xs);
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: var(--text-faint);
		margin: 0 0 0.75rem 0;
	}

	.heading-amount {
		margin-left: auto;
		font-size: var(--texto-s);
		text-transform: none;
		letter-spacing: normal;
		color: var(--text-primary);
	}

	.dot {
		width: 8px;
		height: 8px;
		border-radius: 50%;
		flex-shrink: 0;
	}

	.dot.free {
		background: var(--accent-green);
	}

	.dot.taxed {
		background: var(--accent-orange);
	}

	.moves {
		display: flex;
		flex-direction: column;
	}

	.move {
		padding: 0.85rem;
		background: var(--bg-card-hover);
		border: 1px solid rgba(16, 185, 129, 0.2);
		border-radius: var(--radio-m);
		margin-bottom: 0.5rem;
	}

	.move.taxed {
		border-color: rgba(245, 158, 11, 0.25);
	}

	.move-flow {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	.move-side {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		min-width: 0;
		flex: 1;
	}

	.punto {
		flex-shrink: 0;
		width: 0.6rem;
		height: 0.6rem;
		border-radius: 50%;
		background: var(--accent);
	}

	.fuentes summary {
		width: fit-content;
		font-size: var(--texto-xs);
		color: var(--text-muted);
		cursor: pointer;
	}

	.fuentes p {
		margin-top: 0.4rem;
	}

	.move-meta {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}

	.move-name {
		font-size: var(--texto-m);
		font-weight: 600;
		color: var(--text-primary);
	}

	.move-shares {
		font-size: var(--texto-xs);
		color: var(--text-muted);
	}

	.move-arrow {
		color: var(--text-faint);
		font-size: var(--texto-base);
		flex-shrink: 0;
	}

	.move-numbers {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-top: 0.6rem;
		padding-top: 0.6rem;
		border-top: 1px solid var(--border-subtle);
	}

	.move-amount {
		font-size: var(--texto-base);
		font-weight: 700;
		color: var(--text-primary);
	}

	.move-kind {
		font-size: var(--texto-xs);
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		color: var(--text-muted);
		cursor: help;
		border-bottom: 1px dotted rgba(255, 255, 255, 0.2);
	}

	.move-tax {
		display: flex;
		gap: 1rem;
		margin-top: 0.5rem;
		flex-wrap: wrap;
	}

	/* `align-self` porque en una columna flex el hijo se estira, y sin él el botón
	   mide todo el ancho de la tarjeta — la lección de `LeccionDelPanel`. */
	.apuntar-btn {
		align-self: flex-start;
		margin-top: 0.6rem;
		background: var(--bg-card-hover);
		border: 1px solid var(--border-subtle);
		color: var(--text-primary);
		border-radius: var(--radio-m);
		padding: 0.4rem 0.7rem;
		font-size: var(--texto-s);
		font-weight: 600;
		cursor: pointer;
	}

	.apuntar-btn:hover {
		border-color: var(--border-strong);
	}

	.tax-item {
		font-size: var(--texto-xs);
		color: var(--text-muted);
		display: flex;
		gap: 0.35rem;
	}

	.tax-item strong {
		color: var(--text-primary);
		font-weight: 700;
	}

	.tax-item strong.negative {
		color: var(--accent-green-ink);
	}

	.warning {
		padding: 0.85rem;
		background: rgba(244, 63, 94, 0.08);
		border: 1px solid rgba(244, 63, 94, 0.25);
		border-radius: var(--radio-m);
	}

	.warning strong {
		font-size: var(--texto-s);
		color: var(--state-negative);
		display: block;
		margin-bottom: 0.35rem;
	}

	.warning p {
		font-size: var(--texto-s);
		color: var(--text-muted);
		margin: 0;
		line-height: 1.5;
	}

	.warning-note {
		margin-top: 0.4rem !important;
		font-size: var(--texto-xs) !important;
		color: var(--text-muted) !important;
	}

	.summary {
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
	}

	.summary-row {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 0.75rem;
	}

	.summary-label {
		font-size: var(--texto-s);
		color: var(--text-muted);
	}

	.summary-figure {
		font-size: var(--texto-l);
		font-weight: 700;
		color: var(--accent-orange-ink);
	}

	.summary-figure.zero {
		color: var(--accent-green-ink);
	}

	.verdict {
		font-size: var(--texto-s);
		font-weight: 600;
		color: var(--accent-orange-ink);
		margin: 0.5rem 0 0 0;
		line-height: 1.55;
	}

	.verdict.free {
		color: var(--accent-green-ink);
	}

	.footnote {
		font-size: var(--texto-xs);
		color: var(--text-muted);
		margin: 0;
		line-height: 1.5;
	}

	@media (max-width: 480px) {
		.move-flow {
			flex-direction: column;
			align-items: stretch;
			gap: 0.35rem;
		}

		.move-arrow {
			transform: rotate(90deg);
			align-self: center;
		}
	}
</style>
