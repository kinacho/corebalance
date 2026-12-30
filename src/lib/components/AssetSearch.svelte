<script lang="ts">
	import Icono from './Icono.svelte';
	import IconoActivo from './IconoActivo.svelte';
	import { onMount, onDestroy } from 'svelte';
	import { bloquearScroll, desbloquearScroll } from '$lib/modal-lock';
	import { portfolio } from '$lib/stores/portfolio.svelte';
	import { ui } from '$lib/stores/ui.svelte';
	import { focusTrap } from '$lib/actions/focusTrap';
	import { LL } from '$lib/i18n/i18n-svelte';
	import { nextAssetColor } from '$lib/asset-colors';
	import type { Asset, AssetCategory, SearchResult } from '$lib/types';
	import { resolveAssetIcon } from '$lib/asset-icon';
	import { resolveInstrumentType } from '$lib/instrument-type';
	import { resolveIndexKey } from '$lib/lookthrough';

	interface Props {
		category: AssetCategory;
		onClose: () => void;
	}

	let { category, onClose }: Props = $props();

	let query = $state('');
	let results = $state<SearchResult[]>([]);
	let searching = $state(false);
	let searchError = $state<string | null>(null);
	let debounceTimer: ReturnType<typeof setTimeout> | null = null;
	let searchInputEl: HTMLInputElement;

	/**
	 * ⚠️ Este modal no bloqueaba el scroll, y la razón por la que se veía bien es
	 * la equivocada: solo se abre desde dentro de `ManageAssets`, que sí lo
	 * bloquea. Es exactamente el razonamiento que el docblock de `modal-lock.ts`
	 * documenta como defectuoso —«ningún modal debería tener que saber qué hay
	 * detrás de él»—, y es el que dejó a `LedgerModal` sin soltar el bloqueo. Con
	 * el contador puesto, tomarlo aquí es gratis y deja de depender del padre.
	 */
	onMount(() => bloquearScroll());
	onDestroy(() => desbloquearScroll());

	onMount(() => {
		if (searchInputEl) searchInputEl.focus();
	});

	const categoryLabels = $derived<Record<AssetCategory, string>>({
		core: $LL.manage.title_core(),
		satellite: $LL.manage.title_satellite(),
		stocks: $LL.manage.title_stocks()
	});

	function handleInput(e: Event) {
		const value = (e.target as HTMLInputElement).value;
		query = value;
		searchError = null;

		if (debounceTimer) clearTimeout(debounceTimer);

		if (value.trim().length < 2) {
			results = [];
			searching = false;
			return;
		}

		searching = true;
		debounceTimer = setTimeout(() => searchAssets(value), 350);
	}

	async function searchAssets(q: string) {
		try {
			const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
			const data = await res.json();
			if (data.error) {
				searchError = data.error;
				results = [];
			} else {
				results = data.results || [];
			}
		} catch (e) {
			searchError = $LL.common.error_generic();
			results = [];
		} finally {
			searching = false;
		}
	}

	/** La regla vive en `$lib/asset-colors`, compartida con la importación de CSV. */
	function getNextColor(): string {
		return nextAssetColor([
			...portfolio.coreAssets,
			...portfolio.satelliteAssets,
			...portfolio.stockAssets
		]);
	}

	function addResult(result: SearchResult) {
		if (portfolio.hasAsset(result.ticker)) return;

		const asset: Asset = {
			ticker: result.ticker,
			name: result.name,
			isin: '', // Yahoo no suele devolver ISIN directamente
			targetWeight: category === 'core' ? 0 : 0,
			color: getNextColor(),
			icon: resolveAssetIcon(result.ticker, result.name, result.type),
			ter: 0,
			category,
			// El `type` de Yahoo es la señal más fiable que vamos a tener de si esto
			// es un fondo traspasable o un ETF que tributa, y solo la tenemos aquí:
			// después ya no vuelve. Guardarla ahora ahorra adivinarla luego.
			instrumentType: resolveInstrumentType(result.ticker, result.name, result.quoteType ?? result.type),
			// Una cuenta sin interés sigue siendo una cuenta: sin esto se trataba como un título
			// comprado a cero y el saldo entero salía como beneficio.
			...(result.type === 'CASH' ? { manualInterestRate: 0 } : {}),
			indexKey: resolveIndexKey(result.ticker, result.name)
		};

		portfolio.addAsset(asset);
		ui.addToast($LL.toasts.asset_added({ assetName: result.name }), 'success');
		ui.hapticFeedback('medium');
		// Eliminado el onClose() para permitir añadir varios
	}

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'Escape') onClose();
	}
</script>

<!-- También sin resultados: es cuando hace falta, y ahí no salía. -->
{#snippet altaManual()}
	{@const nombre = query.trim() || $LL.search.manual_name()}
	<button
		class="btn-manual-add"
		onclick={() =>
			addResult({
				ticker: 'CASH-' + Math.random().toString(36).substring(2, 7).toUpperCase(),
				name: nombre,
				type: 'CASH',
				exchange: 'Manual'
			})}
	>
		{$LL.search.btn_manual({ query: nombre })}
	</button>
{/snippet}

<svelte:window onkeydown={handleKeydown} />

<div class="search-overlay" role="dialog" aria-modal="true" aria-label={$LL.search.title()}>
	<button class="search-backdrop" onclick={onClose} aria-label={$LL.common.cancel()}></button>
	<div class="search-panel" use:focusTrap>
		<div class="search-header">
			<div>
				<h2 class="search-title">{$LL.search.title()}</h2>
				<p class="search-subtitle">{$LL.search.subtitle({ category: categoryLabels[category] })}</p>
			</div>
			<button class="close-btn" onclick={onClose} aria-label={$LL.common.cancel()}>
				<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5">
					<path d="M18 6L6 18M6 6l12 12" />
				</svg>
			</button>
		</div>

		<div class="search-input-wrapper">
			<svg class="input-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">
				<circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
			</svg>
			<input
				type="text"
				class="search-input"
				placeholder={$LL.search.placeholder()}
				value={query}
				oninput={handleInput}
				bind:this={searchInputEl}
			/>
			{#if searching}
				<div class="search-spinner"></div>
			{/if}
		</div>

		<div class="search-results">
			{#if searchError}
				<div class="search-error">
					<Icono nombre="aviso" /> {searchError}
				</div>
			{:else if results.length > 0}
				{#each results as result (result.ticker)}
					{@const alreadyAdded = portfolio.hasAsset(result.ticker)}
					<button
						class="result-row"
						class:disabled={alreadyAdded}
						onclick={() => !alreadyAdded && addResult(result)}
						disabled={alreadyAdded}
					>
						<div class="result-icon">
							<IconoActivo
								asset={{
									ticker: result.ticker,
									name: result.name,
									icon: resolveAssetIcon(result.ticker, result.name, result.type),
									color: 'var(--text-muted)',
									instrumentType: resolveInstrumentType(
										result.ticker,
										result.name,
										result.quoteType ?? result.type
									)
								}}
							/>
						</div>
						<div class="result-info">
							<span class="result-name">{result.name}</span>
							<span class="result-meta">
								<span class="result-ticker">{result.ticker}</span>
								<span class="result-dot">•</span>
								<span>{result.type}</span>
								<span class="result-dot">•</span>
								<span>{result.exchange}</span>
								{#if result.currency}
									<span class="result-dot">•</span>
									<span>{result.currency}</span>
								{/if}
							</span>
						</div>
						<div class="result-action">
							{#if alreadyAdded}
								<span class="already-badge">
									{#if portfolio.activosCerrados.some((a) => a.ticker === result.ticker)}
										{$LL.search.badge_closed()}
									{:else}
										<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12" /></svg>
										{$LL.search.badge_added()}
									{/if}
								</span>
							{:else}
								<span class="add-badge">+ {$LL.search.badge_add()}</span>
							{/if}
						</div>
					</button>
				{/each}
			{:else if query.length >= 2 && !searching}
				<div class="search-empty">
					<p>{$LL.search.no_results({ query })}</p>
					<p class="empty-hint">{$LL.search.no_results_hint()}</p>
					{@render altaManual()}
				</div>
			{:else}
				<div class="search-hint">
					<p>{$LL.search.hint_chars()}</p>
					<p class="hint-examples">{$LL.search.hint_examples()}</p>

					{@render altaManual()}
				</div>
			{/if}
		</div>

		<div class="search-footer">
			<button class="btn-done" onclick={onClose}>
				{$LL.search.btn_done()}
			</button>
		</div>
	</div>
</div>

<style>
	.search-overlay {
		position: fixed;
		inset: 0;
		z-index: 200;
		display: flex;
		align-items: flex-start;
		justify-content: center;
		padding-top: 8vh;
		animation: aparecer 0.15s ease;
	}

	@keyframes aparecer {
		from { opacity: 0; }
	}

	.search-backdrop {
		position: fixed;
		inset: 0;
		background: var(--bg-scrim);
		border: none;
		cursor: default;
	}

	.search-panel {
		position: relative;
		width: 92%;
		max-width: 560px;
		max-height: 75vh;
		background: var(--bg-overlay);
		border: 1px solid var(--border-strong);
		border-radius: var(--radio-l);
		overflow: hidden;
		display: flex;
		flex-direction: column;
		box-shadow: var(--card-shadow);
	}

	.search-header {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 1rem;
		padding: 1.25rem 1.5rem 1rem;
		border-bottom: 1px solid var(--border-subtle);
	}

	.search-title {
		margin: 0;
		font-family: var(--fuente-titular);
		font-stretch: 75%;
		font-size: var(--titulo-m);
		font-weight: 700;
		line-height: 1;
		letter-spacing: -0.02em;
		color: var(--text-primary);
	}

	.search-subtitle {
		margin: 0.4rem 0 0;
		font-size: var(--texto-s);
		color: var(--text-muted);
	}

	.close-btn {
		flex-shrink: 0;
		width: 36px;
		height: 36px;
		border-radius: var(--radio-m);
		border: 1px solid var(--border-subtle);
		background: none;
		color: var(--text-muted);
		cursor: pointer;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.close-btn:hover {
		background: var(--bg-card-hover);
		color: var(--text-primary);
	}

	.search-input-wrapper {
		position: relative;
		display: flex;
		align-items: center;
		padding: 1rem 1.5rem;
		border-bottom: 1px solid var(--border-subtle);
	}

	.input-icon {
		position: absolute;
		left: 2.3rem;
		color: var(--text-muted);
		pointer-events: none;
	}

	.search-input {
		width: 100%;
		min-height: 2.75rem;
		padding: 0 2.5rem;
		background: var(--bg-card);
		border: 1px solid var(--border-strong);
		border-radius: var(--radio-m);
		color: var(--text-primary);
		font-size: var(--texto-base);
		font-weight: 500;
		outline: none;
	}

	.search-input:focus {
		border-color: var(--accent-blue-ink);
	}

	.search-input::placeholder {
		color: var(--text-faint);
	}

	.search-spinner {
		position: absolute;
		right: 2.3rem;
		width: 18px;
		height: 18px;
		border: 2px solid var(--track);
		border-top-color: var(--accent-blue-ink);
		border-radius: 50%;
		animation: spin 0.8s linear infinite;
	}

	@keyframes spin {
		to { transform: rotate(360deg); }
	}

	.search-results {
		flex: 1;
		overflow-y: auto;
		max-height: 45vh;
	}

	.search-results::-webkit-scrollbar {
		width: 6px;
	}

	.search-results::-webkit-scrollbar-thumb {
		background: var(--track);
		border-radius: var(--radio-s);
	}

	.result-row {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		width: 100%;
		padding: 0.85rem 1.5rem;
		background: none;
		border: 0;
		cursor: pointer;
		text-align: left;
		color: inherit;
	}

	.result-row + .result-row {
		border-top: 1px solid var(--border-subtle);
	}

	.result-row:hover:not(.disabled) {
		background: var(--bg-card-hover);
	}

	.result-row.disabled {
		cursor: default;
	}

	.result-row.disabled .result-name {
		color: var(--text-muted);
	}

	.result-icon {
		flex-shrink: 0;
		font-size: var(--texto-l);
	}

	.result-info {
		flex: 1;
		min-width: 0;
	}

	.result-name {
		display: block;
		font-size: var(--texto-m);
		font-weight: 600;
		color: var(--text-primary);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.result-meta {
		display: flex;
		align-items: center;
		gap: 0.35rem;
		font-size: var(--texto-xs);
		color: var(--text-muted);
		margin-top: 0.15rem;
		flex-wrap: wrap;
	}

	.result-ticker {
		font-weight: 600;
		color: var(--text-secondary);
	}

	.result-dot {
		color: var(--text-faint);
	}

	.result-action {
		flex-shrink: 0;
	}

	.add-badge,
	.already-badge {
		display: flex;
		align-items: center;
		gap: 0.3rem;
		min-height: 2rem;
		font-size: var(--texto-xs);
		font-weight: 700;
		white-space: nowrap;
	}

	.add-badge {
		padding: 0 0.85rem;
		border: 1px solid var(--border-strong);
		border-radius: var(--radio-full);
		color: var(--text-primary);
	}

	.already-badge {
		color: var(--text-muted);
	}

	.search-footer {
		padding: 1rem 1.5rem;
		border-top: 1px solid var(--border-subtle);
	}

	.btn-done {
		width: 100%;
		min-height: 2.75rem;
		padding: 0 1.25rem;
		background: var(--accent-blue);
		border: 0;
		border-radius: var(--radio-full);
		color: var(--text-on-accent);
		font: inherit;
		font-size: var(--texto-m);
		font-weight: 700;
		cursor: pointer;
	}

	.search-empty,
	.search-hint {
		padding: 1.5rem;
		color: var(--text-secondary);
	}

	.search-empty p,
	.search-hint p {
		margin: 0;
		font-size: var(--texto-m);
	}

	.search-empty .empty-hint,
	.search-hint .hint-examples {
		margin-top: 0.35rem;
		font-size: var(--texto-s);
		color: var(--text-muted);
	}

	.btn-manual-add {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		min-height: 2.5rem;
		padding: 0 1.1rem;
		background: none;
		border: 1px solid var(--border-strong);
		border-radius: var(--radio-full);
		color: var(--text-primary);
		font: inherit;
		font-size: var(--texto-s);
		font-weight: 700;
		cursor: pointer;
		margin-top: 1.25rem;
	}

	.btn-manual-add:hover {
		background: var(--bg-card-hover);
	}

	.search-error :global(svg) {
		display: inline-block;
	}

	.search-error {
		padding: 1.5rem;
		color: var(--state-negative);
		font-size: var(--texto-m);
	}
</style>
