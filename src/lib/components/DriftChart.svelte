<script lang="ts">
	import { onMount, onDestroy } from 'svelte';
	import {
		Chart,
		LineController,
		LineElement,
		PointElement,
		LinearScale,
		CategoryScale,
		Filler,
		Tooltip
	} from 'chart.js';

	Chart.register(LineController, LineElement, PointElement, LinearScale, CategoryScale, Filler, Tooltip);

	import { portfolio } from '$lib/stores/portfolio.svelte';
	import {
		buildDriftSeries,
		caminoAportando,
		caminoTraspasando,
		driftAxisMax,
		mesesQueSeVen,
		type Camino,
		type DriftAsset
	} from '$lib/drift';
	import { DEVIATION_BAND } from '$lib/traspaso';
	import { tickerLabel } from '$lib/asset-label';
	import { TOLERANCE_BAND_PP } from '$lib/composition';
	import {
		applyChartDefaults,
		CHART_FONT,
		tooltipStyle,
		categoryAxis,
		valueAxis,
		motionAllowed,
		seguirTema,
		chartAxisInk,
		chartGrid,
		cssVar
	} from '$lib/chart-theme';
	import { formatNumber, formatPercent } from '$lib/utils';
	import { compartirImagen, dibujarImagen } from '$lib/imagen-compartir';
	import { LL, locale } from '$lib/i18n/i18n-svelte';

	/**
	 * **Cuánto tiempo llevas fuera de banda.**
	 *
	 * El mapa de desviación contesta esa pregunta para hoy; esto la contesta para
	 * los últimos meses, y de paso deja ver si los rebalanceos que hiciste
	 * sirvieron de algo. Es el gráfico que ningún competidor tiene porque ninguno
	 * se define como herramienta de rebalanceo: Ghostfolio y Portfolio Performance
	 * enseñan cuánto tienes y cuánto ha rendido, no cuánto llevas descuadrado.
	 *
	 * La aritmética vive en `$lib/drift`; aquí solo se dibuja.
	 */

	interface Props {
		bandPp?: number;
	}

	let { bandPp = TOLERANCE_BAND_PP }: Props = $props();

	let canvas = $state<HTMLCanvasElement | undefined>();
	// Sin anotar el genérico: los tipos de Chart.js para una configuración con
	// escalas y callbacks propios no cuadran con `Chart` a secas. Mismo apaño que
	// en `HistoryChart.svelte`.
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	let chart: any;

	/**
	 * Los activos con objetivo, cada uno con los tickers de su bloque.
	 *
	 * Se recorren los tres bloques y no solo el core: el objetivo es un dato del
	 * activo, así que ponerle pesos a los satélites enciende sus líneas sin tocar
	 * código —la misma regla que el mapa de desviación y el panel de composición.
	 */
	const driftAssets = $derived.by(() => {
		const blocks = [portfolio.coreAssets, portfolio.stockAssets, portfolio.satelliteAssets];
		const out: DriftAsset[] = [];

		for (const block of blocks) {
			const tickers = block.map((a) => a.ticker);
			for (const asset of block) {
				if (asset.targetWeight > 0) {
					out.push({
						ticker: asset.ticker,
						name: asset.name,
						color: asset.color,
						target: asset.targetWeight,
						block: tickers
					});
				}
			}
		}
		return out;
	});

	const drift = $derived(
		buildDriftSeries(portfolio.performanceSeries.points, driftAssets, bandPp)
	);

	/** Sin desglose por activo en ningún día no hay nada que dibujar. */
	const hasData = $derived(
		drift.series.some((s) => s.values.some((v) => v !== null))
	);

	/**
	 * Los dos caminos de vuelta, con lo que promete cada uno. Los meses y los movimientos salen del
	 * mismo plan que la respuesta de arriba, así que no pueden decir otra cosa.
	 *
	 * ⚠️ Traspasar solo se ofrece cuando la respuesta también lo hace: dentro de la banda, proponer
	 * que se mueva algo enseña a moverse por nada.
	 */
	type Via = 'aportar' | 'traspasar';
	const caminos = $derived.by(() => {
		const { tipo } = portfolio.respuestaDelMes;
		const hoy = drift.dates[drift.dates.length - 1];
		if (!hoy || !['traspasa', 'aporta', 'hecho', 'vende', 'fuera'].includes(tipo)) return [];

		const { monthsToConvergeByContribution: meses, contributionUsed } = portfolio.taxAwareRebalance;
		const horizonte = mesesQueSeVen(meses || null, drift.dates.length);
		const vias: { via: Via; titulo: string; resultado: string; camino: Camino }[] = [];

		const aportando =
			contributionUsed > 0 && meses !== 0
				? caminoAportando(hoy, driftAssets, portfolio.pesosAportando(horizonte))
				: null;
		if (aportando) {
			vias.push({
				via: 'aportar',
				titulo: $LL.db.camino_aportar(),
				resultado:
					meses === null ? $LL.db.camino_aportar_nunca() : $LL.db.camino_aportar_meses({ meses }),
				camino: aportando
			});
		}
		if (tipo === 'traspasa') {
			const { antes, despues } = portfolio.pesosTraspasando();
			const queda = Math.max(
				...driftAssets.map((a) => Math.abs((despues[a.ticker] ?? a.target) - a.target))
			);
			vias.push({
				via: 'traspasar',
				titulo: $LL.db.camino_traspasar(),
				resultado:
					queda <= DEVIATION_BAND
						? $LL.db.camino_traspasar_cuadrada()
						: $LL.db.camino_traspasar_queda({ pp: formatNumber(queda * 100, 1) }),
				camino: caminoTraspasando(hoy, driftAssets, antes, despues, horizonte)
			});
		}
		return vias;
	});

	let elegida = $state<Via>('aportar');
	const via = $derived(caminos.find((c) => c.via === elegida) ?? caminos[0]);
	const futuro = $derived(via?.camino);
	const supuesto = $derived(
		via?.via === 'aportar'
			? $LL.db.camino_supuesto_aportar()
			: $LL.db.camino_supuesto_traspasar()
	);

	const axisMax = $derived(
		driftAxisMax(
			Math.max(
				drift.maxAbsPp,
				...Object.values(futuro?.valores ?? {}).flatMap((v) => v.map((x) => Math.abs(x ?? 0)))
			),
			bandPp
		)
	);

	const statusText = $derived.by(() => {
		if (drift.currentStreakOutOfBand > 1)
			return $LL.db.drift_out_streak({ days: drift.currentStreakOutOfBand });
		if (drift.currentStreakOutOfBand === 1) return $LL.db.drift_out_today();
		return $LL.db.drift_all_in_band();
	});

	const isCalm = $derived(drift.currentStreakOutOfBand === 0);

	function axisDate(iso: string, span: number): string {
		const loc = $locale === 'es' ? 'es-ES' : 'en-US';
		const opts: Intl.DateTimeFormatOptions =
			span > 120 ? { month: 'short', year: '2-digit' } : { day: '2-digit', month: 'short' };
		return new Date(iso).toLocaleDateString(loc, opts).replace('.', '');
	}

	function sync() {
		if (!chart) return;

		const dias = [...drift.dates, ...(futuro?.fechas ?? [])];
		chart.data.labels = dias.map((d) => axisDate(d, dias.length));

		/**
		 * La banda va como dataset relleno hasta `-bandPp` en lugar de como línea:
		 * lo que se quiere leer es **una zona**, no dos fronteras. Es el único
		 * relleno translúcido que se permite aquí, y se permite porque no es un
		 * dato, es el fondo contra el que se lee el dato.
		 */
		// Los colores de la banda se leen del tema en cada `sync()`: así
		// cambian al alternar claro/oscuro sin destruir el gráfico.
		const bandBorder = () => chartAxisInk();
		const bandFill = () => chartGrid();

		chart.data.datasets = [
			{
				label: $LL.db.band_legend({ pp: bandPp }),
				data: dias.map(() => bandPp),
				// El relleno da la zona y el borde punteado da el límite. Solo con
				// relleno el canto de la banda no se lee, y el canto es justo lo que
				// se está mirando cuando una línea se acerca.
				borderColor: bandBorder,
				borderDash: [3, 3],
				borderWidth: 1,
				backgroundColor: bandFill,
				fill: { value: -bandPp },
				pointRadius: 0,
				order: 10
			},
			{
				label: '',
				data: dias.map(() => -bandPp),
				borderColor: bandBorder,
				borderDash: [3, 3],
				borderWidth: 1,
				fill: false,
				pointRadius: 0,
				order: 10
			},
			...drift.series.map((s) => ({
				label: s.name,
				data: s.values,
				borderColor: s.color,
				backgroundColor: 'transparent',
				fill: false,
				tension: 0,
				borderWidth: 2,
				pointRadius: 0,
				pointHoverRadius: 4,
				spanGaps: false,
				borderCapStyle: 'round' as const,
				order: 1
			})),
			// El supuesto, a trazos y con un punto en cada aportación. Empieza donde acaba la línea.
			...(futuro
				? drift.series.map((s) => ({
						label: s.name,
						data: [...Array(drift.dates.length - 1).fill(null), ...futuro.valores[s.ticker]],
						borderColor: s.color,
						backgroundColor: s.color,
						fill: false,
						tension: 0,
						borderWidth: 2,
						borderDash: [2, 5],
						pointRadius: (ctx: { dataIndex: number }) =>
							ctx.dataIndex >= drift.dates.length ? 2.5 : 0,
						pointHoverRadius: 4,
						spanGaps: true,
						borderCapStyle: 'round' as const,
						order: 1
					}))
				: [])
		] as never;

		const yAxis = chart.options.scales?.y as { min?: number; max?: number } | undefined;
		if (yAxis) {
			yAxis.min = -axisMax;
			yAxis.max = axisMax;
		}

		chart.update();
	}

	$effect(() => {
		// Leer antes de la guarda para que el efecto quede suscrito.
		void drift;
		void axisMax;
		void futuro;
		if (chart) sync();
	});

	async function compartir() {
		if (!chart || !canvas || !via) return;
		const { antes } = portfolio.pesosTraspasando();
		// El gráfico se redibuja a más resolución y vuelve a la suya antes de que se pinte la página.
		const densidad = chart.options.devicePixelRatio;
		const grafico = document.createElement('canvas');
		chart.options.devicePixelRatio = 3;
		chart.resize();
		chart.draw();
		grafico.width = canvas.width;
		grafico.height = canvas.height;
		grafico.getContext('2d')?.drawImage(canvas, 0, 0);
		chart.options.devicePixelRatio = densidad;
		chart.resize();
		chart.draw();

		const imagen = await dibujarImagen({
			titulo: $LL.db.camino_imagen_titulo(),
			fondos: drift.series.map((s) => ({
				nombre: tickerLabel(s),
				color: s.color,
				pesos: `${formatPercent(antes[s.ticker] ?? 0, 0)} → ${formatPercent(s.target, 0)}`
			})),
			resultado: `${via.titulo}. ${via.resultado}.`,
			pie: [$LL.db.drift_axis(), supuesto, 'corebalance.app'],
			grafico,
			colores: {
				fondo: cssVar('--bg-elevated', '#0f0f14'),
				tinta: cssVar('--text-primary', '#ffffff'),
				suave: cssVar('--text-secondary', '#d7d7e6')
			},
			fuentes: { titular: cssVar('--fuente-titular', 'sans-serif'), texto: CHART_FONT }
		});
		if (imagen) await compartirImagen(imagen, 'corebalance.png');
	}

	/** La raya de «hoy»: a su izquierda pasó, a su derecha se supone. */
	const rayaDeHoy = {
		id: 'hoy',
		afterDatasetsDraw(c: Chart<'line'>) {
			if (!futuro) return;
			const { ctx, chartArea } = c;
			const x = c.scales.x.getPixelForValue(drift.dates.length - 1);
			ctx.save();
			ctx.strokeStyle = chartAxisInk();
			ctx.lineWidth = 1;
			ctx.beginPath();
			ctx.moveTo(x, chartArea.top);
			ctx.lineTo(x, chartArea.bottom);
			ctx.stroke();
			ctx.fillStyle = chartAxisInk();
			ctx.font = `600 11px ${CHART_FONT}`;
			ctx.textBaseline = 'top';
			ctx.fillText($LL.db.camino_hoy(), x + 5, chartArea.top + 2);
			ctx.restore();
		}
	};

	onMount(() => {
		if (!canvas) return;
		applyChartDefaults();

		chart = new Chart(canvas, {
			type: 'line',
			data: { labels: [], datasets: [] },
			plugins: [rayaDeHoy],
			options: {
				responsive: true,
				maintainAspectRatio: false,
				interaction: { mode: 'index', intersect: false },
				animation: motionAllowed() ? { duration: 320 } : false,
				plugins: {
					legend: { display: false },
					tooltip: {
						...tooltipStyle,
						// Los dos primeros datasets son los cantos de la banda, no datos.
						// ⚠️ Este índice y el orden de `chart.data.datasets` en `sync()`
						// tienen que moverse juntos: si se añade otro dataset de adorno
						// delante, el tooltip empieza a listar «Banda de tolerancia ±5 pp»
						// como si fuera una posición de la cartera.
						// Hoy está en las dos líneas, la de verdad y la supuesta: solo cuenta la primera.
						filter: (item: { datasetIndex: number; dataIndex: number }) =>
							item.datasetIndex > 1 &&
							(item.datasetIndex < 2 + drift.series.length || item.dataIndex >= drift.dates.length),
						callbacks: {
							title: (items: { label: string; dataIndex: number }[]) => {
								if (items.length === 0) return '';
								const { label, dataIndex } = items[0];
								return dataIndex >= drift.dates.length
									? `${label} · ${$LL.db.camino_supuesto()}`
									: label;
							},
							label: (ctx: { dataset: { label?: string }; parsed: { y: number | null } }) => {
								const v = ctx.parsed.y;
								if (v === null) return '';
								const signo = v > 0 ? '+' : v < 0 ? '−' : '';
								return ` ${ctx.dataset.label}: ${signo}${formatNumber(Math.abs(v), 1)} pp`;
							}
						}
					}
				},
				scales: {
					x: { ...categoryAxis },
					y: {
						...valueAxis,
						grid: {
							/**
							 * El cero es la referencia de todo el gráfico, así que su línea
							 * pesa más que el resto de la rejilla. Es más barato y más
							 * fiable que un dataset de ceros, que aparecería en el tooltip.
							 */
							// Sin `tick` al repintar por un cambio de tema: ahí lanzaba y el gráfico se
							// quedaba con los colores del tema anterior.
							color: (ctx: { tick?: { value: number } }) =>
								ctx.tick?.value === 0 ? chartAxisInk() : chartGrid(),
							drawTicks: false
						},
						ticks: {
							...valueAxis.ticks,
							color: chartAxisInk(),
							/**
							 * Las marcas caen en múltiplos de la banda, así que el eje dice
							 * −5 / 0 / +5 y no −6 / −5 / 0 / +5 / +6. Los números que
							 * importan en este gráfico son exactamente los bordes de la
							 * banda y el cero; el resto es ruido de rejilla.
							 */
							stepSize: bandPp,
							includeBounds: false,
							callback: (value: number | string) => {
								const v = Number(value);
								return `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(0)}`;
							}
						}
					}
				}
			} as never
		});

		sync();

		return seguirTema(() => chart);
	});

	onDestroy(() => chart?.destroy());
</script>

<div class="drift">
	{#if !hasData}
		<p class="empty">{$LL.db.drift_empty_no_history()}</p>
	{:else}
		<div class="head">
			<span class="status" class:calm={isCalm}>
				<i class="dot"></i>{statusText}
			</span>
			<div class="legend">
				<span class="legend-item">
					<i class="sw band"></i>{$LL.db.band_legend({ pp: bandPp })}
				</span>
				{#each drift.series as s (s.ticker)}
					<!-- El nombre completo en el `title`: el rótulo es corto a propósito, y el
					     tooltip del gráfico ya usa `s.name`, así que la leyenda no debe ser el
					     único sitio donde no haya forma de saber qué posición es. -->
					<span class="legend-item" title={s.name}>
						<i class="sw" style="background: {s.color}"></i>{tickerLabel(s)}
					</span>
				{/each}
			</div>
		</div>

		<div class="canvas-wrapper">
			<!-- Sin `role="img"`: un `<canvas>` no lo admite. El estado en palabras
			     va arriba, en `.status`, que es texto de verdad. -->
			<canvas bind:this={canvas} aria-label={$LL.db.drift_title()}></canvas>
		</div>

		<p class="axis-caption">{$LL.db.drift_axis()}</p>

		{#if via}
			<div class="camino">
				<h5>{$LL.db.camino_titulo()}</h5>
				<div class="vias">
					{#each caminos as c (c.via)}
						<button
							type="button"
							class="via"
							class:elegida={c.via === via.via}
							aria-pressed={c.via === via.via}
							onclick={() => (elegida = c.via)}
						>
							<span>{c.titulo}</span>
							<strong>{c.resultado}</strong>
						</button>
					{/each}
				</div>
				<p class="supuesto-pie">
					{supuesto}
				</p>
				<div class="compartir">
					<button type="button" onclick={compartir}>{$LL.db.camino_compartir()}</button>
					<span>{$LL.db.camino_compartir_nota()}</span>
				</div>
			</div>
		{/if}
	{/if}
</div>

<style>
	.drift {
		display: flex;
		flex-direction: column;
		gap: 0.85rem;
		width: 100%;
	}

	.head {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.6rem 1rem;
	}

	.status {
		display: flex;
		align-items: center;
		gap: 0.45rem;
		font-size: var(--texto-s);
		font-weight: 700;
		color: var(--state-negative);
	}

	.status.calm {
		color: var(--text-muted);
		font-weight: 600;
	}

	.dot {
		width: 7px;
		height: 7px;
		border-radius: 50%;
		background: currentColor;
		flex-shrink: 0;
	}

	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem 0.9rem;
	}

	.legend-item {
		display: flex;
		align-items: center;
		gap: 0.35rem;
		font-size: var(--texto-xs);
		font-weight: 600;
		letter-spacing: 0.04em;
		color: var(--text-muted);
	}

	.sw {
		width: 9px;
		height: 9px;
		border-radius: 3px;
		flex-shrink: 0;
	}

	.sw.band {
		width: 14px;
		background: var(--chart-grid);
	}

	.canvas-wrapper {
		position: relative;
		height: 240px;
		min-height: 240px;
	}

	.axis-caption {
		margin: 0;
		font-size: var(--text-micro);
		font-weight: 700;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--text-faint);
		text-align: center;
	}

	.camino {
		display: flex;
		flex-direction: column;
		gap: 0.6rem;
		padding-top: 0.85rem;
		border-top: 1px solid var(--border-subtle);
	}

	.camino h5 {
		margin: 0;
		font-size: var(--texto-s);
		font-weight: 700;
		color: var(--text-primary);
	}

	.vias {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 13rem), 1fr));
		gap: 0.5rem;
	}

	.via {
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
		padding: 0.65rem 0.8rem;
		border: 1px solid var(--border-strong);
		border-radius: var(--radio-m);
		background: none;
		color: var(--text-muted);
		font: inherit;
		font-size: var(--texto-s);
		text-align: left;
		cursor: pointer;
	}

	.via strong {
		color: var(--text-primary);
		font-weight: 700;
	}

	.via:hover {
		background: var(--bg-card-hover);
	}

	.via.elegida {
		border-color: var(--text-primary);
		background: var(--bg-card-hover);
	}

	.via:focus-visible {
		outline: 2px solid var(--accent-blue);
		outline-offset: 2px;
	}

	.compartir {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.4rem 0.8rem;
	}

	.compartir button {
		min-height: 40px;
		padding: 0 0.9rem;
		border: 1px solid var(--border-strong);
		border-radius: var(--radio-full);
		background: none;
		color: var(--text-primary);
		font: inherit;
		font-size: var(--texto-s);
		font-weight: 600;
		cursor: pointer;
	}

	.compartir button:hover {
		background: var(--bg-card-hover);
	}

	.compartir span,
	.supuesto-pie {
		margin: 0;
		font-size: var(--texto-xs);
		line-height: 1.45;
		color: var(--text-muted);
	}

	.empty {
		margin: 0;
		font-size: var(--texto-s);
		line-height: 1.5;
		color: var(--text-muted);
	}

	@media (max-width: 640px) {
		.canvas-wrapper {
			height: 200px;
			min-height: 200px;
		}
	}
</style>
