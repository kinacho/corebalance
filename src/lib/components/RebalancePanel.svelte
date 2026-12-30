<script lang="ts">
	import { formatCurrency, formatEUR, formatPercent, formatShares, simboloDivisa } from '$lib/utils';
	import { portfolio } from '$lib/stores/portfolio.svelte';
	import { ui } from '$lib/stores/ui.svelte';
	import { descriptiveAssetLabel } from '$lib/asset-label';
	import { LL } from '$lib/i18n/i18n-svelte';
	import ApuntarAportacion from './ApuntarAportacion.svelte';
	import LeccionDelPanel from './LeccionDelPanel.svelte';

	/** El camino lento: con lo que se aporta cada mes, sin vender nada. */
	let isEditing = $state(false);
	let editValue = $state('');
	let apuntando = $state(false);

	const contribution = $derived(portfolio.contribution);
	const result = $derived(portfolio.rebalanceResult);
	const displayValue = $derived(contribution > 0 ? contribution.toString() : '');

	/** Lo que hay que comprar. Un «0,00 €» en la lista es ruido: no toca comprarlo. */
	const compras = $derived(
		[...(result?.allocations ?? [])]
			.filter((a) => a.amountToInvest > 0.005)
			.sort((a, b) => b.amountToInvest - a.amountToInvest)
	);
	const pesoDe = $derived(
		new Map(portfolio.portfolioState.positions.map((p) => [p.asset.ticker, p.currentWeight]))
	);

	/** Lo que no se ha podido repartir, por ejemplo porque un activo no tiene precio. */
	const sinRepartir = $derived(
		result ? result.totalContribution - result.allocations.reduce((s, a) => s + a.amountToInvest, 0) : 0
	);

	/** Con lo de este mes ya apuntado, el botón deja de ser lo que toca hacer. */
	const yaHecho = $derived(portfolio.respuestaDelMes.tipo === 'hecho');

	const MESES_DESEADOS = 6;
	const meses = $derived(portfolio.taxAwareRebalance.monthsToConvergeByContribution);
	/** La pregunta al revés: solo si con lo que se pone no se llega en medio año. */
	const hariaFalta = $derived(
		meses === null || meses > MESES_DESEADOS ? portfolio.aportacionParaCuadrarEn(MESES_DESEADOS) : null
	);

	function handleInput(e: Event) {
		const target = e.target as HTMLInputElement;
		editValue = target.value;
		isEditing = true;
		const parsed = parseFloat(target.value);
		// Lo que no sea una cantidad positiva vale cero: con «-500» escrito se quedaba en
		// pantalla el reparto de la cifra anterior.
		portfolio.updateContribution(parsed > 0 ? parsed : 0);
	}

	function handleFocus(e: Event) {
		editValue = (e.target as HTMLInputElement).value;
		isEditing = true;
	}
</script>

<section id="tour-rebalance" class="camino">
	<h3 class="camino-titulo">{$LL.rebalance_panel.title()}</h3>

	<div class="aportacion">
		<label for="contribution-input">{$LL.rebalance_panel.input_label()}</label>
		<div class="campo">
			<input
				id="contribution-input"
				type="number"
				class="no-privacy-blur"
				value={isEditing ? editValue : displayValue}
				oninput={handleInput}
				onblur={() => (isEditing = false)}
				onfocus={handleFocus}
				onwheel={(e) => e.preventDefault()}
				min="0"
				step="50"
				placeholder="0"
				inputmode="decimal"
			/>
			<span class="divisa">{simboloDivisa(ui.baseCurrency)}</span>
		</div>
	</div>

	{#if contribution <= 0}
		<p class="nota">{$LL.rebalance_panel.input_placeholder()}</p>
	{:else}
		<ul class="compras">
			{#each compras as alloc (alloc.asset.ticker)}
				<li class="alloc-row" style="--accent: {alloc.asset.color}">
					<span class="punto" aria-hidden="true"></span>
					<div class="alloc-meta">
						<span class="alloc-name">{descriptiveAssetLabel(alloc.asset)}</span>
						<span class="alloc-detalle">
							<span class="privacy-blur">{$LL.rebalance_panel.shares_to_buy({ shares: formatShares(alloc.sharesToBuy) })}</span>
							·
							{$LL.rebalance_panel.weight_change({
								before: formatPercent(pesoDe.get(alloc.asset.ticker) ?? 0, 1),
								after: formatPercent(alloc.resultingWeight, 1),
								target: formatPercent(alloc.asset.targetWeight, 1)
							})}
						</span>
					</div>
					<span class="alloc-value privacy-blur">{formatEUR(alloc.amountToInvest)}</span>
				</li>
			{/each}
		</ul>

		{#if sinRepartir > 1}
			<p class="nota">{$LL.rebalance_panel.unallocated({ amount: formatEUR(sinRepartir) })}</p>
		{/if}

		{#if portfolio.aportadoEsteMes > 0}
			<p class="nota">
				{$LL.rebalance_panel.already_this_month()}
				<strong class="privacy-blur">{formatCurrency(portfolio.aportadoEsteMes, 'EUR')}</strong>
			</p>
		{/if}

		{#if compras.length > 0}
			{#if apuntando}
				<ApuntarAportacion
					sugerencias={compras.map((a) => ({
						asset: a.asset,
						importe: a.amountToInvest,
						participaciones: a.sharesToBuy
					}))}
					onCerrar={() => (apuntando = false)}
				/>
			{:else}
				<button class="btn-apuntar" class:otra={yaHecho} onclick={() => (apuntando = true)}>
					{yaHecho ? $LL.aportacion.abrir_otra() : $LL.aportacion.abrir()}
				</button>
			{/if}
		{/if}

		{#if meses === null || meses > 0}
			<p class="nota">
				{meses === null ? $LL.traspaso.comparison_never() : $LL.rebalance_panel.months({ meses })}
				{#if hariaFalta !== null}
					{$LL.rebalance_panel.needed({ meses: MESES_DESEADOS })}
					<strong class="privacy-blur">{formatCurrency(hariaFalta, ui.baseCurrency, 0)}</strong>
					{$LL.rebalance_panel.needed_suffix()}
				{/if}
			</p>
		{/if}
	{/if}

	<LeccionDelPanel panel="rebalance" />
</section>

<style>
	.aportacion {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
	}

	.aportacion label {
		font-size: var(--texto-m);
		color: var(--text-secondary);
	}

	/* La casilla llena el marco y el símbolo va encima: el anillo de foco rodea una sola cosa. */
	.campo {
		position: relative;
		width: 9.5rem;
	}

	.campo input {
		width: 100%;
		padding: 0.5rem 2rem 0.5rem 0.75rem;
		border: 1px solid var(--border-strong);
		border-radius: var(--radio-m);
		background: var(--bg-card);
		color: var(--text-primary);
		font: inherit;
		font-size: var(--texto-xl);
		font-weight: 700;
		text-align: right;
		font-variant-numeric: tabular-nums;
		appearance: textfield;
		-moz-appearance: textfield;
	}

	.campo input::-webkit-outer-spin-button,
	.campo input::-webkit-inner-spin-button {
		appearance: none;
		margin: 0;
	}

	.divisa {
		position: absolute;
		right: 0.75rem;
		top: 50%;
		transform: translateY(-50%);
		pointer-events: none;
		color: var(--text-muted);
	}

	.compras {
		display: flex;
		flex-direction: column;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.alloc-row {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 0.7rem 0;
		border-top: 1px solid var(--border-subtle);
	}

	.punto {
		flex-shrink: 0;
		width: 0.6rem;
		height: 0.6rem;
		border-radius: 50%;
		background: var(--accent);
	}

	.alloc-meta {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
	}

	.alloc-name {
		font-size: var(--texto-m);
		font-weight: 600;
		color: var(--text-primary);
	}

	.alloc-detalle {
		font-size: var(--texto-s);
		color: var(--text-muted);
	}

	.alloc-value {
		font-size: var(--texto-l);
		font-weight: 700;
		color: var(--text-primary);
		white-space: nowrap;
	}

	.nota {
		margin: 0;
		font-size: var(--texto-m);
		line-height: 1.5;
		color: var(--text-muted);
	}

	.nota strong {
		color: var(--text-primary);
	}

	.btn-apuntar {
		align-self: flex-start;
		padding: 0.65rem 1.1rem;
		border: 1px solid transparent;
		border-radius: var(--radio-full);
		background: var(--accent-blue);
		color: var(--text-on-accent);
		font: inherit;
		font-size: var(--texto-m);
		font-weight: 700;
		cursor: pointer;
	}

	.btn-apuntar.otra {
		border-color: var(--border-strong);
		background: none;
		color: var(--text-primary);
	}

	.btn-apuntar.otra:hover {
		background: var(--bg-card-hover);
	}
</style>
