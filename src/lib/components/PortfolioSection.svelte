<script lang="ts">
	import { untrack } from 'svelte';
	import AssetCard from './AssetCard.svelte';
	import CompactAssetRow from './CompactAssetRow.svelte';
	import Sparkline from './Sparkline.svelte';
	import { portfolio } from '$lib/stores/portfolio.svelte';
	import type { PortfolioState } from '$lib/types';
	import { formatEUR, formatPercent } from '$lib/utils';
	import { LL } from '$lib/i18n/i18n-svelte';

	interface Props {
		title: string;
		portfolioState: PortfolioState;
		defaultOpen?: boolean;
		loading?: boolean;
		skeletonCount?: number;
	}

	let { 
		title, 
		portfolioState, 
		defaultOpen = false, 
		loading = false, 
		skeletonCount = 3
	}: Props = $props();

	/**
	 * ⚠️ **`defaultOpen` es un valor inicial, no un efecto.** Era un `$effect.pre`
	 * que escribía `isOpen = defaultOpen`, es decir un prop mandando sobre el
	 * «abierto/cerrado» que el usuario controla con la cabecera de aquí abajo.
	 * Hoy no hacía daño porque **ningún llamante pasa `defaultOpen`**, así que
	 * corría una vez y escribía `false` sobre `false`. Pero este componente recibe
	 * `portfolioState`, que es justo el derivado que se recalcula en cada sondeo
	 * de precios: el día que alguien pasara `defaultOpen={algoDerivado}`, la
	 * sección se habría cerrado sola cada 30 s, por la misma cadena de props que
	 * cerraba el formulario del libro. Como inicialización eso no puede pasar.
	 */
	let isOpen = $state(untrack(() => defaultOpen));
	let isCompactView = $state(false);
</script>

<button 
	class="section-header-btn" 
	onclick={() => isOpen = !isOpen} 
	aria-expanded={isOpen}
>
	<div class="header-left-group">
		<h3 class="section-title">{title}</h3>
		{#if portfolioState.sparkline}
			<div class="header-sparkline" title={$LL.db.trend_7days_tooltip()}>
				<Sparkline data={portfolioState.sparkline} />
			</div>
		{/if}
		{#if portfolioState.totalCapital > 0}
			<div class="header-badge total" class:positive={portfolioState.totalProfit > 0} class:negative={portfolioState.totalProfit < 0} title={$LL.dashboard.total()}>
				<span class="badge-label">{$LL.dashboard.total()}</span>
				<span class="daily-percent">{portfolioState.totalProfit > 0 ? '+' : ''}{formatPercent(portfolioState.totalProfitPercent)}</span>
				<span class="daily-value privacy-blur">{portfolioState.totalProfit > 0 ? '+' : ''}{formatEUR(portfolioState.totalProfit)}</span>
			</div>
		{/if}
	</div>
	<span class="chevron-icon" class:rotated={!isOpen}>
		<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5">
			<path d="M6 9l6 6 6-6" />
		</svg>
	</span>
</button>

<div class="collapsible-wrapper" class:collapsed={!isOpen}>
	<div class="collapsible-inner">
		{#if loading && Object.keys(portfolio.prices).length === 0}
			<div class="cards-grid">
				{#each Array(skeletonCount) as _}
					<div class="skeleton-card shimmer"></div>
				{/each}
			</div>
		{:else if portfolioState.positions.length === 0}
			<div class="empty-state">
				<h4 class="empty-title">{$LL.db.empty_state_title()}</h4>
				<p class="empty-desc">{$LL.db.empty_state_desc()}</p>
			</div>
		{:else}
			<div class="section-controls">
				<button class="view-toggle-btn" onclick={(e) => { e.stopPropagation(); isCompactView = !isCompactView; }} title={$LL.db.view_toggle_tooltip()}>
			{#if isCompactView}
						<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2">
							<rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect>
						</svg>
						{$LL.db.view_cards()}
					{:else}
						<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2">
							<line x1="8" y1="6" x2="21" y2="6"></line><line x1="8" y1="12" x2="21" y2="12"></line><line x1="8" y1="18" x2="21" y2="18"></line><line x1="3" y1="6" x2="3.01" y2="6"></line><line x1="3" y1="12" x2="3.01" y2="12"></line><line x1="3" y1="18" x2="3.01" y2="18"></line>
						</svg>
						{$LL.db.view_compact()}
					{/if}
				</button>
			</div>
			
			{#if isCompactView}
				<div class="compact-list">
					{#each portfolioState.positions as position (position.asset.ticker)}
						<CompactAssetRow
							{position}
							onUpdateHolding={(ticker, data) => portfolio.updateHolding(ticker, data)}
						/>
					{/each}
				</div>
			{:else}
				<div class="cards-grid">
					{#each portfolioState.positions as position (position.asset.ticker)}
						<AssetCard 
							{position} 
							onUpdateHolding={(ticker, data) => portfolio.updateHolding(ticker, data)} 
							onUpdatePrice={(ticker, price) => {
								portfolio.prices = {
									...portfolio.prices,
									[ticker]: { ...portfolio.prices[ticker], price }
								};
							}} 
						/>
					{/each}
				</div>
			{/if}
		{/if}
	</div>
</div>

<style>
	.section-header-btn {
		width: 100%;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		padding: 1rem 0 0.5rem;
		background: none;
		border: 0;
		border-top: 2px solid var(--text-primary);
		color: var(--text-primary);
		cursor: pointer;
		text-align: left;
	}

	.section-title {
		margin: 0;
		font-family: var(--fuente-titular);
		font-stretch: 75%;
		font-size: var(--titulo-s);
		font-weight: 700;
		line-height: 1.1;
		letter-spacing: -0.02em;
	}

	.section-header-btn:hover .section-title {
		text-decoration: underline;
		text-decoration-thickness: 2px;
		text-underline-offset: 0.2em;
	}

	.header-left-group {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.35rem 1rem;
		min-width: 0;
	}

	.header-badge {
		display: flex;
		align-items: baseline;
		gap: 0.4rem;
		font-size: var(--texto-s);
		font-weight: 700;
		color: var(--text-muted);
		white-space: nowrap;
	}

	.header-badge.positive {
		color: var(--state-positive);
	}

	.header-badge.negative {
		color: var(--state-negative);
	}

	.badge-label {
		font-weight: 500;
		color: var(--text-muted);
	}

	.chevron-icon {
		display: flex;
		flex-shrink: 0;
		transition: transform 0.3s ease;
	}

	.chevron-icon.rotated {
		transform: rotate(-90deg);
	}

	.collapsible-wrapper {
		display: grid;
		grid-template-rows: 1fr;
		transition: grid-template-rows 0.4s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.3s ease, margin 0.4s ease;
		opacity: 1;
		margin-top: 0.5rem;
	}

	.collapsible-wrapper.collapsed {
		grid-template-rows: 0fr;
		opacity: 0;
		margin-top: 0;
		pointer-events: none;
	}

	.collapsible-inner {
		overflow: hidden;
	}

	.section-controls {
		display: flex;
		justify-content: flex-end;
		margin-bottom: 1rem;
	}

	.view-toggle-btn {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		padding: 0.5rem 1rem;
		background: none;
		border: 1px solid var(--border-strong);
		border-radius: var(--radio-full);
		color: var(--text-primary);
		font-size: var(--texto-s);
		font-weight: 600;
		cursor: pointer;
	}

	.view-toggle-btn:hover {
		background: var(--bg-card-hover);
	}

	.compact-list {
		border-top: 1px solid var(--border-strong);
	}

	.cards-grid {
		display: grid;
		gap: 1rem;
	}

	.skeleton-card {
		background: var(--bg-card);
		border-radius: var(--radio-l);
		min-height: 200px;
	}

	.empty-state {
		padding-bottom: 1rem;
	}

	.empty-title {
		margin: 0 0 0.25rem;
		font-size: var(--texto-base);
		font-weight: 700;
		color: var(--text-primary);
	}

	.empty-desc {
		margin: 0;
		max-width: 42rem;
		font-size: var(--texto-m);
		line-height: 1.5;
		color: var(--text-muted);
	}

	@media (max-width: 767px) {
		.header-sparkline {
			display: none;
		}
	}

	@media (min-width: 1024px) {
		.cards-grid {
			grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
			gap: 1.5rem;
		}
	}
</style>
