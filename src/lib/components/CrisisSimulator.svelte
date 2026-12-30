<script lang="ts">
	import { onMount } from 'svelte';
	import { portfolio } from '$lib/stores/portfolio.svelte';
	import { formatEUR } from '$lib/utils';
	import LeccionDelPanel from './LeccionDelPanel.svelte';
	import PanelHerramienta from './PanelHerramienta.svelte';
	import MandoDinero from './MandoDinero.svelte';
	import { horizonteDelGrafico, mesesHastaRecuperar, valorTrasCaida } from '$lib/crisis';
	/**
	 * ⚠️ Registro selectivo, no `chart.js/auto`. `auto` arrastra **todos** los
	 * controladores, escalas y plugins de la librería —incluidos radar, polar,
	 * burbuja y barras— y tiraba por tierra el registro a mano que hacen los
	 * otros dos lienzos, que para eso lo hacen.
	 */
	import {
		Chart,
		LineController,
		LineElement,
		PointElement,
		LinearScale,
		CategoryScale,
		Filler,
		Tooltip,
		type ChartConfiguration
	} from 'chart.js';

	Chart.register(LineController, LineElement, PointElement, LinearScale, CategoryScale, Filler, Tooltip);

	import { formatCompactCurrency, stepFromTicks } from '$lib/chart-format';
	import { applyChartDefaults, tooltipStyle, categoryAxis, valueAxis, motionAllowed, seguirTema, chartAxisInk } from '$lib/chart-theme';
	import { CATEGORY_COLORS } from '$lib/constants';
	import { ui } from '$lib/stores/ui.svelte';
	import { LL, locale } from '$lib/i18n/i18n-svelte';

	import { fade } from 'svelte/transition';

	const HISTORIC_CRISES = $derived([
		{ name: 'DotCom (2000)', drop: 49, recovery: $LL.crisis_simulator.crises.dotcom.recovery(), desc: $LL.crisis_simulator.crises.dotcom.desc() },
		{ name: 'Lehman (2008)', drop: 56, recovery: $LL.crisis_simulator.crises.lehman.recovery(), desc: $LL.crisis_simulator.crises.lehman.desc() },
		{ name: 'COVID-19 (2020)', drop: 34, recovery: $LL.crisis_simulator.crises.covid.recovery(), desc: $LL.crisis_simulator.crises.covid.desc() }
	]);

	// --- State (Runes) ---
	let initialCapital = $state<number | null>(portfolio.globalCapital || 10000);
	let dropPercent = $state(40);
	let monthlyDca = $state<number | null>(portfolio.contribution || 500);
	let expectedReturn = $state(7);
	/**
	 * Abierto/cerrado lo decide el padre: una herramienta abierta a la vez.
	 *
	 * ⚠️ Se conserva el alias `isOpen` porque el `$effect` que construye el lienzo de
	 * Chart.js sale antes si el panel está plegado, y ese cortocircuito es lo que evita
	 * montar un gráfico invisible.
	 */
	const { abierto, onAlternar }: { abierto: boolean; onAlternar: (abrir: boolean) => void } =
		$props();
	const isOpen = $derived(abierto);

	// Sincronizar con el store si cambia el capital global, pero solo si el usuario no ha editado manualmente aún
	let hasManuallyEdited = $state(false);

	let hasManuallyEditedDca = $state(false);
	/**
	 * Dos efectos y no uno: eran dos ramas con dos dependencias independientes en
	 * el mismo bloque, así que un cambio de `globalCapital` reejecutaba también la
	 * del DCA y al revés. Hoy es inocuo porque cada una tiene su bandera, pero es
	 * la forma exacta que hay que evitar aquí — cualquier escritura futura sin
	 * guarda en ese bloque quedaría expuesta a la dependencia de la otra.
	 */
	$effect(() => {
		if (portfolio.globalCapital > 0 && !hasManuallyEdited) {
			initialCapital = Number(portfolio.globalCapital.toFixed(2));
		}
	});

	$effect(() => {
		if (portfolio.contribution > 0 && !hasManuallyEditedDca) {
			monthlyDca = portfolio.contribution;
		}
	});


	// --- Calculations ---
	const maxCapital = $derived(Math.max(1000000, portfolio.globalCapital * 2));
	const supuesto = $derived({
		capital: Math.max(0, initialCapital ?? 0),
		caida: dropPercent,
		aportacion: Math.max(0, monthlyDca ?? 0),
		rentabilidad: expectedReturn
	});
	const sinAportar = $derived({ ...supuesto, aportacion: 0 });
	const mesesSin = $derived(mesesHastaRecuperar(sinAportar));
	const mesesCon = $derived(mesesHastaRecuperar(supuesto));
	const ahorrados = $derived(mesesSin === null || mesesCon === null ? null : mesesSin - mesesCon);

	const projectionData = $derived.by(() => {
		const meses = Array.from({ length: horizonteDelGrafico([mesesSin, mesesCon]) + 1 }, (_, i) => i);
		return {
			// Cada línea acaba donde recupera: es lo que se pregunta, y prolongada aplastaba la otra.
			pointsWithoutDca: meses.map((x) => ({ x, y: x > (mesesSin ?? Infinity) ? null : valorTrasCaida(sinAportar, x) })),
			pointsWithDca: meses.map((x) => ({ x, y: x > (mesesCon ?? Infinity) ? null : valorTrasCaida(supuesto, x) }))
		};
	});

	/** «Nunca» solo si de verdad no vuelve: más de un siglo también se dice, pero no es lo mismo. */
	function plazo(meses: number | null): string {
		if (meses === null) return $LL.crisis_simulator.never();
		return meses > 1200 ? $LL.crisis_simulator.over_century() : $LL.crisis_simulator.months({ months: meses });
	}

	function getEstimatedDate(months: number | null) {
		if (months === null || months > 1200) return '';
		const d = new Date();
		d.setMonth(d.getMonth() + months);
		const loc = $locale === 'es' ? 'es-ES' : 'en-US';
		return d.toLocaleDateString(loc, { month: 'short', year: 'numeric' });
	}

	/** Un punto donde la línea vuelve al capital de partida, y ninguno más. */
	const soloAlFinal = (meses: number | null) => (ctx: { dataIndex: number }) => (ctx.dataIndex === meses ? 4 : 0);

	// --- Chart Logic ---
	let chartCanvas: HTMLCanvasElement;
	let chart: Chart;

	$effect(() => {
		if (!chartCanvas || !isOpen) return;
		
		const { pointsWithoutDca, pointsWithDca } = projectionData;
		// Lo leen los rótulos del eje y del tooltip, que solo se rehacen si el gráfico se actualiza.
		void portfolio.isPrivate;
		
		/**
		 * ⚠️ **Las etiquetas y los nombres de serie estaban en español a fuego**
		 * (`Mes ${p.x}`, `'Original'`, `'Con DCA'`, `'Sin DCA'`) en una app
		 * bilingüe — y como el tooltip imprime `dataset.label`, un usuario inglés
		 * leía los tooltips en español.
		 *
		 * El eje lleva ahora solo el número del mes y el nombre va en un pie: con
		 * «Mes» delante, siete etiquetas de ocho caracteres no caben y salían
		 * pegadas unas a otras (`Mes 18Mes 27Mes 36`).
		 */
		const data = {
			labels: pointsWithDca.map(p => String(p.x)),
			datasets: [
				{
					label: $LL.crisis_simulator.original_capital(),
					data: Array(pointsWithDca.length).fill(supuesto.capital),
					borderColor: () => chartAxisInk(),
					borderDash: [5, 5],
					borderWidth: 1.5,
					pointRadius: 0,
					fill: false
				},
				{
					// Un acento y el resto neutro: lo que este panel defiende es la
					// línea con DCA, así que es la única que lleva color.
					label: $LL.crisis_simulator.with_dca(),
					data: pointsWithDca.map(p => p.y),
					borderColor: CATEGORY_COLORS.core,
					backgroundColor: 'rgba(37, 99, 235, 0.14)',
					borderWidth: 2,
					pointRadius: soloAlFinal(mesesCon),
					pointBackgroundColor: CATEGORY_COLORS.core,
					fill: true,
					tension: 0
				},
				{
					label: $LL.crisis_simulator.without_dca(),
					data: pointsWithoutDca.map(p => p.y),
					borderColor: () => chartAxisInk(),
					borderWidth: 2,
					pointRadius: soloAlFinal(mesesSin),
					pointBackgroundColor: () => chartAxisInk(),
					fill: false,
					tension: 0
				}
			]
		};

		if (chart) {
			chart.data = data;
			if (chart.options.scales?.y) (chart.options.scales.y as { suggestedMax?: number }).suggestedMax = supuesto.capital * 1.1;
			chart.update('none');
		} else {
			applyChartDefaults();

			const config: ChartConfiguration = {
				type: 'line',
				data,
				options: {
					responsive: true,
					maintainAspectRatio: false,
					interaction: { mode: 'index', intersect: false },
					animation: motionAllowed() ? { duration: 320 } : false,
					plugins: {
						legend: { display: false },
						tooltip: {
							...tooltipStyle,
							callbacks: {
								label: (context) => {
									const val = context.parsed.y;
									return ` ${context.dataset.label}: ${portfolio.isPrivate ? '****' : formatEUR(val ?? 0)}`;
								}
							}
						}
					},
					scales: {
						y: {
							...valueAxis,
							min: 0,
							suggestedMax: supuesto.capital * 1.1,
							ticks: {
								...valueAxis.ticks,
								callback: (val, _i, ticks) =>
									portfolio.isPrivate ? '****' : formatCompactCurrency(Number(val), ui.baseCurrency, stepFromTicks(ticks))
							}
						},
						x: { ...categoryAxis }
					}
				} as ChartConfiguration['options']
			};
			chart = new Chart(chartCanvas, config);
		}
	});

	onMount(() => {
		const dejarDeSeguirTema = seguirTema(() => chart);
		return () => {
			dejarDeSeguirTema();
			if (chart) chart.destroy();
		};
	});
</script>

<PanelHerramienta
	id="tour-crisis"
	titulo={$LL.crisis_simulator.title()}
	subtitulo={$LL.crisis_simulator.subtitle()}
	objetivoTour="abrir-crisis"
	{abierto}
	{onAlternar}
>
	{#snippet icono()}
		<!-- Icono de trazo en lugar del emoji 📉, por lo mismo que en Proyecciones. -->
		<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
			<path d="M3 7l6 6 4-4 7 7" />
			<path d="M14 17h6v-6" />
		</svg>
	{/snippet}

	{#snippet cifra()}
		<!--
			⚠️ El supuesto, no el resultado.
		-->
		<span class="supuesto">{$LL.crisis_simulator.assumption({ drop: `−${dropPercent}` })}</span>
	{/snippet}

	<!-- Dentro del contenido: la cabecera es un `<button>`. -->
	<LeccionDelPanel panel="crisis" />

				<div class="crisis-edu-card">
					<div class="edu-header">
						<span class="edu-icon" aria-hidden="true">
							<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
								<circle cx="12" cy="12" r="9" />
								<path d="M12 8v4M12 16h.01" />
							</svg>
						</span>
						<div class="edu-content">
							<h4 class="edu-title">{$LL.crisis_simulator.edu_title()}</h4>
							<p class="edu-text">
								{$LL.crisis_simulator.edu_text()}
							</p>
						</div>
					</div>
				</div>

				<div class="controls-grid">
					<MandoDinero
						id="crisis-capital"
						etiqueta={$LL.crisis_simulator.initial_capital()}
						bind:valor={initialCapital}
						max={maxCapital}
						paso={100}
						onEditar={() => (hasManuallyEdited = true)}
					/>

					<div class="control-item">
						<div class="control-header">
							<label class="control-label" for="drop">{$LL.crisis_simulator.market_drop()}</label>
							<span class="control-value highlight">-{dropPercent}%</span>
						</div>
						<input id="drop" type="range" min="5" max="90" step="5" bind:value={dropPercent} />
						<div class="presets">
							{#each HISTORIC_CRISES as crisis}
								<button class="preset-btn" class:active={dropPercent === crisis.drop} onclick={() => dropPercent = crisis.drop}>
									{crisis.name.split(' ')[0]} (-{crisis.drop}%)
								</button>
							{/each}
						</div>
						
						{#each HISTORIC_CRISES as crisis}
							{#if dropPercent === crisis.drop}
								<div class="crisis-detail-toast" transition:fade={{ duration: 150 }}>
									<div class="detail-header">
										<span class="detail-title">{crisis.name}</span>
										<span class="recovery-badge">{$LL.crisis_simulator.recovery_label()}: {crisis.recovery}</span>
									</div>
									<p class="detail-desc">{crisis.desc}</p>
								</div>
							{/if}
						{/each}
					</div>

					<MandoDinero
						id="dca"
						etiqueta={$LL.crisis_simulator.dca_contribution()}
						bind:valor={monthlyDca}
						max={3000}
						paso={25}
						onEditar={() => (hasManuallyEditedDca = true)}
					/>

					<div class="control-item">
						<div class="control-header">
							<label class="control-label" for="return">{$LL.crisis_simulator.expected_return()}</label>
							<span class="control-value">{expectedReturn}%</span>
						</div>
						<input id="return" type="range" min="0" max="20" step="0.5" bind:value={expectedReturn} />
					</div>
				</div>

				<!--
					⚠️ Tres líneas y `legend: { display: false }` sin leyenda propia: la
					identidad dependía solo del color, en un gráfico cuyo mensaje entero
					es la comparación entre dos de ellas. No había forma de saber cuál
					era cuál salvo pasando el ratón por encima.
				-->
				<div class="chart-legend">
					<span class="legend-entry">
						<span class="legend-swatch" style="--swatch: {CATEGORY_COLORS.core}"></span>
						{$LL.crisis_simulator.with_dca()}
					</span>
					<span class="legend-entry">
						<span class="legend-swatch" style="--swatch: var(--chart-axis)"></span>
						{$LL.crisis_simulator.without_dca()}
					</span>
					<span class="legend-entry">
						<span class="legend-swatch is-dashed"></span>
						{$LL.crisis_simulator.original_capital()}
					</span>
				</div>

				<div class="chart-container">
					<canvas bind:this={chartCanvas}></canvas>
				</div>
				<p class="axis-caption">{$LL.crisis_simulator.axis_months()}</p>

				<div class="stats-grid">
					<div class="stat-card highlight-red">
						<span class="stat-label">{$LL.crisis_simulator.after_drop()}</span>
						<span class="stat-value privacy-blur">{formatEUR(valorTrasCaida(supuesto, 0))}</span>
					</div>

					<div class="stat-card">
						<span class="stat-label">{$LL.crisis_simulator.without_dca()}</span>
						<span class="stat-value">{plazo(mesesSin)}</span>
						<span class="stat-sub">{getEstimatedDate(mesesSin)}</span>
					</div>

					<div class="stat-card highlight-green">
						<span class="stat-label">{$LL.crisis_simulator.with_dca()}</span>
						<span class="stat-value">{plazo(mesesCon)}</span>
						<span class="stat-sub">{getEstimatedDate(mesesCon)}</span>
					</div>

					<div class="stat-card">
						<span class="stat-label">{$LL.crisis_simulator.time_saved()}</span>
						<span class="stat-value text-green">{ahorrados === null ? '—' : plazo(ahorrados)}</span>
					</div>
				</div>


				<footer class="legal-footer">
					<p class="privacy-blur">{$LL.crisis_simulator.total_dca({ total: formatEUR((mesesCon ?? 0) * supuesto.aportacion) })}</p>
				</footer>
</PanelHerramienta>

<style>
	/* El armazón plegable vive en `PanelHerramienta.svelte`; aquí solo el contenido. */

	.controls-grid {
		display: grid;
		gap: 1.5rem;
		padding: 1.25rem;
		background: var(--bg-card-hover);
		border-radius: var(--radio-l);
		border: 1px solid var(--border-subtle);
	}

	.control-item {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}

	.control-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
	}

	.control-label {
		font-size: var(--texto-xs);
		font-weight: 700;
		color: var(--text-faint);
		text-transform: uppercase;
		letter-spacing: 0.05em;
	}

	.control-value {
		font-size: var(--texto-m);
		font-weight: 700;
		color: var(--accent-blue-ink);
	}

	.control-value.highlight {
		color: var(--state-negative);
	}

	input[type="range"] {
		-webkit-appearance: none;
		appearance: none;
		width: 100%;
		height: 4px;
		background: var(--track);
		border-radius: var(--radio-m);
		outline: none;
		touch-action: pan-y pinch-zoom;
	}

	input[type="range"]::-webkit-slider-thumb {
		-webkit-appearance: none;
		appearance: none;
		width: 16px;
		height: 16px;
		background: var(--accent-blue);
		border-radius: 50%;
		cursor: pointer;
		border: 2px solid #05050a;
		box-shadow: 0 0 10px rgba(59, 130, 246, 0.3);
	}

	.presets {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 0.4rem;
	}

	.preset-btn {
		background: var(--bg-card-hover);
		border: 1px solid var(--border-subtle);
		border-radius: var(--radio-m);
		padding: 0.45rem 0.2rem;
		color: var(--text-muted);
		font-size: var(--texto-xs);
		font-weight: 700;
		cursor: pointer;
		transition: all 0.2s;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.preset-btn:hover { background: color-mix(in srgb, var(--text-primary) 10%, transparent); }
	.preset-btn.active {
		background: rgba(59, 130, 246, 0.2);
		border-color: var(--accent-blue);
		color: var(--accent-blue-ink);
	}

	/* Educational persistent card */
	.crisis-edu-card {
		background: var(--bg-card);
		border: 1px solid var(--border-subtle);
		border-radius: var(--radio-m);
		padding: 0.75rem 1rem;
		margin-bottom: 1.25rem;
	}

	.edu-header {
		display: flex;
		gap: 0.75rem;
		align-items: flex-start;
	}

	.edu-icon {
		margin-top: 0.15rem;
		flex-shrink: 0;
		color: var(--text-faint);
	}

	.edu-icon svg {
		width: 16px;
		height: 16px;
		display: block;
	}

	.chart-legend {
		display: flex;
		gap: 1rem;
		flex-wrap: wrap;
		margin-bottom: -0.5rem;
	}

	.legend-entry {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		font-size: var(--texto-xs);
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: var(--text-muted);
	}

	.legend-swatch {
		width: 9px;
		height: 9px;
		border-radius: 3px;
		background: var(--swatch);
	}

	.legend-swatch.is-dashed {
		width: 12px;
		height: 0;
		border-radius: 0;
		border-top: 2px dashed var(--chart-axis);
		background: none;
	}

	.axis-caption {
		margin: 0.25rem 0 0 0;
		text-align: center;
		font-size: var(--text-micro);
		font-weight: 700;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--text-faint);
	}

	.edu-content {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}

	.edu-title {
		font-size: var(--texto-s);
		font-weight: 700;
		color: var(--text-primary);
		margin: 0;
	}

	.edu-text {
		font-size: var(--texto-xs);
		line-height: 1.4;
		color: var(--text-muted);
		margin: 0;
	}

	/* Dynamic detailed info toast */
	.crisis-detail-toast {
		background: rgba(59, 130, 246, 0.06);
		border: 1px solid rgba(59, 130, 246, 0.15);
		border-radius: var(--radio-m);
		padding: 0.75rem;
		margin-top: 0.75rem;
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
	}

	.detail-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 0.5rem;
		flex-wrap: wrap;
	}

	.detail-title {
		font-size: var(--texto-s);
		font-weight: 700;
		color: var(--accent-blue-ink);
	}

	.recovery-badge {
		font-size: var(--texto-xs);
		font-weight: 700;
		background: rgba(52, 211, 153, 0.1);
		color: var(--state-positive);
		padding: 0.15rem 0.4rem;
		border-radius: var(--radio-s);
		border: 1px solid rgba(52, 211, 153, 0.15);
	}

	.detail-desc {
		font-size: var(--texto-xs);
		line-height: 1.4;
		color: var(--text-secondary);
		margin: 0;
	}

	.chart-container {
		height: 160px;
		position: relative;
	}

	.stats-grid {
		display: grid;
		grid-template-columns: repeat(2, 1fr);
		gap: 0.75rem;
	}

	.stat-card {
		padding: 1rem;
		background: var(--bg-card);
		border-radius: var(--radio-l);
		border: 1px solid var(--border-subtle);
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}

	.stat-label {
		font-size: var(--text-micro);
		font-weight: 700;
		color: var(--text-faint);
		text-transform: uppercase;
		letter-spacing: 0.05em;
	}

	.stat-value {
		font-size: var(--texto-l);
		font-weight: 800;
		color: var(--text-primary);
	}

	.stat-value small {
		font-size: var(--texto-s);
		color: var(--text-faint);
	}

	.stat-sub {
		font-size: var(--texto-xs);
		color: var(--text-muted);
	}

	.highlight-red { border-left: 3px solid var(--state-negative); }
	.highlight-green { border-left: 3px solid var(--state-positive); }
	.text-green { color: var(--state-positive); }

	.legal-footer {
		font-size: var(--texto-xs);
		color: var(--text-faint);
		text-align: center;
	}
</style>
