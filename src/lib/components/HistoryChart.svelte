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
	import { formatEUR, formatNumber, formatPercent } from '$lib/utils';
	import {
		formatCompactCurrency,
		formatAxisPercent,
		stepFromTicks,
		flowTooltipLine
	} from '$lib/chart-format';
	import {
		applyChartDefaults,
		tooltipStyle,
		categoryAxis,
		valueAxis,
		motionAllowed,
		seguirTema,
		chartSurface,
		textPrimary,
		chartArea,
		chartAxisInk,
		CONTRIBUTED_FILL,
		MARKET_FILL,
		TREND_UP,
		TREND_DOWN
	} from '$lib/chart-theme';
	import { CATEGORY_COLORS } from '$lib/constants';
	import { mismoDineroEn, variacionDesdeElInicio } from '$lib/history/comparacion';
	import { clipNoticeFor, isRangeRedundant, type RangeId } from '$lib/history/range';
	import { INDICES_COMPARABLES } from '$lib/lookthrough';
	import { ui } from '$lib/stores/ui.svelte';
	import { LL, locale } from '$lib/i18n/i18n-svelte';

	/**
	 * Tres modos, tres preguntas distintas, nunca en el mismo eje:
	 *
	 * - `value`  — ¿cuánto tengo? Vender **debe** hacerla bajar.
	 * - `twr`    — ¿cómo se han comportado mis activos? Ni vender ni aportar la mueven.
	 * - `gain`   — ¿cuánto he ganado sobre lo aportado?
	 *
	 * Mezclar la primera con la segunda es lo que convertía una venta en una
	 * pérdida aparente del 40 %.
	 */
	type ViewMode = 'value' | 'twr' | 'gain' | 'split';

	let canvas: HTMLCanvasElement;
	let chart: Chart;
	/** El degradado del área. Se crea en `onMount`, cuando ya hay contexto 2D. */
	let areaFill: () => CanvasGradient | string = () => 'transparent';

	/**
	 * ⚠️ **Los rangos eran 7D / 14D / 30D y eso contradecía a la propia app.**
	 * `CLAUDE.md` dice, sobre el mapa de desviación, que colorear por cambio
	 * diario «enseña al usuario a mirar todos los días y reaccionar, que es justo
	 * el hábito que la app existe para evitar» — y un selector cuyo horizonte más
	 * largo es un mes dice exactamente eso con otras palabras. Para un inversor
	 * indexado la ventana relevante es el año, no la quincena.
	 *
	 * Por defecto **todo el historial**: es el encuadre honesto, y además el único
	 * que no miente cuando aún hay tres días de datos.
	 */
	let currentRange = $state<RangeId>('ALL');
	let viewMode = $state<ViewMode>('value');

	const allowMotion = motionAllowed();

	const ranges = $derived([
		{ id: '1M' as const, label: '1M', days: 30 },
		{ id: '3M' as const, label: '3M', days: 90 },
		{ id: 'YTD' as const, label: $LL.db.chart_range_ytd(), days: null },
		{ id: '1Y' as const, label: '1A', days: 365 },
		{ id: 'ALL' as const, label: $LL.db.chart_range_all(), days: null }
	]);

	// Por defecto solo la línea principal; las categorías se activan a mano. Las
	// claves siguen en español porque son las que ya hay guardadas en el
	// `localStorage` de quien usa la app desde antes.
	let hiddenDatasets = $state<string[]>(['Principal', 'Acciones', 'Conservadora', 'Invertido']);

	onMount(() => {
		const saved = localStorage.getItem('corebalance_hidden_history_lines');
		if (saved) {
			try {
				hiddenDatasets = JSON.parse(saved);
			} catch (e) {
				console.error('Error loading hidden lines', e);
			}
		}
	});

	$effect(() => {
		localStorage.setItem('corebalance_hidden_history_lines', JSON.stringify(hiddenDatasets));
	});

	function toggleDataset(label: string) {
		if (hiddenDatasets.includes(label)) {
			hiddenDatasets = hiddenDatasets.filter((l) => l !== label);
		} else {
			hiddenDatasets = [...hiddenDatasets, label];
		}
	}

	const series = $derived(portfolio.performanceSeries);

	/**
	 * Primer índice visible según el rango.
	 *
	 * `YTD` se resuelve por fecha y no por número de días, que es lo que la hace
	 * distinta de «12 meses»: en marzo son 90 días y en diciembre 365.
	 */
	const startIndex = $derived.by(() => {
		const all = series.points;
		if (all.length === 0) return 0;

		if (currentRange === 'ALL') return 0;

		if (currentRange === 'YTD') {
			// Las fechas son días de calendario: como `Date` serían la víspera en América.
			const year = String(new Date().getFullYear());
			const first = all.findIndex((p) => p.date.startsWith(year));
			return first === -1 ? Math.max(0, all.length - 1) : first;
		}

		const days = ranges.find((r) => r.id === currentRange)?.days ?? all.length;
		return Math.max(0, all.length - days);
	});

	/**
	 * Cuando el rango pedido es más largo que el historial guardado se enseña lo
	 * que hay, y se dice. Sin esto, pulsar «1A» con tres semanas de datos deja la
	 * misma imagen que «1M» y parece que el botón no hace nada.
	 *
	 * ⚠️ **Se compara por fechas, no por `days`, porque `YTD` y `Todo` valen `null` y con
	 * la comprobación anterior (`days !== null && points.length < days`) esos dos rangos
	 * no avisaban nunca.** Y ese es justo el agujero que importa: la serie no puede pasar
	 * de la ventana reconstruida, así que **«Todo» —que además es el rango por defecto— enseñaba
	 * un trozo llamándolo todo el historial**, aunque hubiera años guardados, y sin una palabra.
	 *
	 * La decisión vive en `$lib/history/range.ts`, fuera del componente, porque decide algo
	 * y aquí no la miraba nadie. Distingue dos situaciones que el código anterior
	 * confundía: `short` («todavía no llevas tanto tiempo», no falta nada) y `capped`
	 * («hay historial anterior que la reconstrucción no alcanza»), donde el texto de
	 * `short` sería mentira porque los datos sí existen.
	 */
	const clipNotice = $derived(
		clipNoticeFor({
			range: currentRange,
			firstShownDate: series.points[0]?.date ?? null,
			oldestKnownDate: series.oldestKnownDate,
			today: new Date()
		})
	);

	/**
	 * Qué rangos no pueden enseñar nada distinto de «Todo», para apagarlos.
	 *
	 * Ver `isRangeRedundant`: la queja era «pulso y a veces no reacciona», y con
	 * historial parcial eso es literal — hasta tres de los cinco botones dibujan el
	 * mismo lienzo. Un botón apagado lo dice **antes** de pulsarlo, que es la
	 * diferencia entre una limitación explicada y una interfaz que parece rota.
	 */
	const redundantes = $derived.by(() => {
		const opciones = {
			firstShownDate: series.points[0]?.date ?? null,
			oldestKnownDate: series.oldestKnownDate,
			today: new Date()
		};
		return new Set(
			ranges.filter((r) => isRangeRedundant({ ...opciones, range: r.id })).map((r) => r.id)
		);
	});

	/**
	 * ⚠️ **Si el rango elegido se vuelve redundante, hay que moverlo.** El historial
	 * crece y encoge solo —llega la serie larga, se importa un CSV— así que se puede
	 * estar en «1A» y que pase a ser sinónimo de «Todo»; dejarlo seleccionado sería
	 * justo el botón muerto que esto viene a quitar. Se cae a `ALL`, que es el que
	 * enseña lo mismo y nunca se apaga.
	 */
	$effect(() => {
		if (redundantes.has(currentRange)) currentRange = 'ALL';
	});

	/**
	 * ⚠️ **Con menos de dos opciones reales el selector entero se va, y esto lo
	 * descubrió su propia guarda.** Apagar los rangos redundantes deja el caso peor
	 * —cartera recién hecha, ventana de 30 días— con los cuatro apagados y sólo
	 * «Todo» vivo: una fila de cinco botones con cuatro muertos no es más honesta que
	 * la de antes, es otra manera de parecer rota. Cuando no hay nada que elegir se
	 * dice con una frase, que es lo único cierto que se puede decir ahí.
	 */
	const rangosVivos = $derived(ranges.filter((r) => !redundantes.has(r.id)));
	const hayQueElegir = $derived(rangosVivos.length >= 2);

	/** La ventana visible, con el índice TWR rebasado a su primer día. */
	const view = $derived.by(() => {
		const all = series.points;
		const start = startIndex;
		const points = all.slice(start);
		const rawTwr = series.twr.slice(start);
		const twrBase = rawTwr[0] > 0 ? rawTwr[0] : 100;

		return {
			points,
			twrPct: rawTwr.map((v) => (v / twrBase - 1) * 100),
			invested: series.invested.slice(start),
			gain: series.gain.slice(start),
			estimated: points.map((p) => p.estimated),
			hasEstimated: points.some((p) => p.estimated),
			hasGaps: points.some((p) => !p.hasBreakdown),
			flows: points.map((p) => p.netFlow)
		};
	});

	const isPercentMode = $derived(viewMode === 'twr');
	/**
	 * ⚠️ **La pregunta que ningún gráfico de patrimonio contesta: ¿esto sube o
	 * simplemente he metido más?** El modo divide la serie en dos franjas
	 * apiladas —abajo lo aportado, arriba la revalorización— y con eso se ve de
	 * un vistazo. El dato ya estaba en el store (`invested` y `gain`); lo que
	 * había era una quinta línea escalonada que salía apagada por defecto, o sea
	 * la respuesta escondida detrás de un interruptor.
	 */
	const isSplitMode = $derived(viewMode === 'split');

	/**
	 * El índice con el que se compara, medido como el modo que se mira: con tu mismo dinero en
	 * euros y en ganancia, y en porcentaje en la rentabilidad. En el modo apilado no cabe: ahí las
	 * franjas son partes de tu patrimonio.
	 */
	const indice = $derived(isSplitMode ? null : portfolio.indiceComparado);
	const comparacion = $derived.by(() => {
		const serie = portfolio.serieComparada;
		if (!indice || !serie) return null;
		const precios = serie.slice(-view.points.length);
		if (isPercentMode) return variacionDesdeElInicio(precios);
		const valor = mismoDineroEn(view.points, precios);
		return viewMode === 'gain' ? (valor?.map((v, i) => v - view.invested[i]) ?? null) : valor;
	});

	/** La cifra de la línea principal en el modo que se mira. */
	const principal = $derived(
		viewMode === 'twr' ? view.twrPct : viewMode === 'gain' ? view.gain : view.points.map((p) => p.total)
	);

	/** Cuánto te separa hoy del índice, ya escrito: en puntos o en dinero. */
	const diferencia = $derived.by(() => {
		if (!comparacion) return null;
		const d = (principal.at(-1) ?? 0) - (comparacion.at(-1) ?? 0);
		const texto = isPercentMode ? `${formatNumber(Math.abs(d), 2)} pp` : formatEUR(Math.abs(d));
		return { arriba: d >= 0, texto };
	});

	/**
	 * Lo aportado no es el «Invertido» de la cabecera, y cuando se separan hay que decirlo: uno es
	 * el dinero que has puesto menos el que has sacado, el otro lo que costó lo que tienes hoy.
	 */
	const aportadoAparte = $derived.by(() => {
		const hoy = view.invested.at(-1);
		const aLaVista = viewMode === 'gain' || isSplitMode || (viewMode === 'value' && !hiddenDatasets.includes('Invertido'));
		// Sin el coste de algún activo las dos cifras se separan por otra razón, y la cabecera ya la dice.
		return aLaVista && !portfolio.globalUncosted && hoy !== undefined && Math.abs(hoy - portfolio.globalInvested) > 1;
	});

	/**
	 * En los días sin desglose por categoría se devuelve `null` para que el
	 * gráfico deje un hueco. Los snapshots de versiones anteriores solo guardaban
	 * el total, y dibujar una categoría inventada sería peor que no dibujarla.
	 */
	function categorySeries(key: 'core' | 'stocks' | 'satellite'): (number | null)[] {
		return view.points.map((p) => (p.hasBreakdown ? p[key] : null));
	}

	/**
	 * Formato del eje temporal. Con más de tres meses en pantalla el día sobra y
	 * lo que se quiere leer es el mes; por debajo, al revés.
	 */
	function axisDate(iso: string, span: number): string {
		const loc = $locale === 'es' ? 'es-ES' : 'en-US';
		const opts: Intl.DateTimeFormatOptions =
			span > 120 ? { month: 'short', year: '2-digit' } : { day: '2-digit', month: 'short' };
		return new Date(iso).toLocaleDateString(loc, { ...opts, timeZone: 'UTC' }).replace('.', '');
	}

	/** El día entero, para el globo: en el eje de un año sólo se lee el mes. */
	function fechaCompleta(iso: string): string {
		return new Date(iso).toLocaleDateString($locale === 'es' ? 'es-ES' : 'en-US', {
			day: 'numeric',
			month: 'long',
			year: 'numeric',
			timeZone: 'UTC'
		});
	}

	/** Volcado de la serie al gráfico. */
	function syncChart() {
		if (!chart) return;

		const span = view.points.length;
		chart.data.labels = view.points.map((p) => axisDate(p.date, span));

		chart.data.datasets[0].label =
			viewMode === 'twr'
				? $LL.db.chart_label_return()
				: viewMode === 'gain'
					? $LL.db.chart_label_gain()
					: isSplitMode
						? $LL.db.chart_label_market()
						: $LL.db.chart_label_total();
		chart.data.datasets[1].label = $LL.db.chart_label_core();
		chart.data.datasets[2].label = $LL.db.chart_label_stocks();
		chart.data.datasets[3].label = $LL.db.chart_label_satellite();
		chart.data.datasets[4].label = isSplitMode
			? $LL.db.chart_label_contributed()
			: $LL.db.chart_label_invested();

		chart.data.datasets[0].data = principal;
		chart.data.datasets[0].hidden = hiddenDatasets.includes('Total');

		// Las categorías solo tienen sentido en euros: el desglose por categoría de
		// la rentabilidad exigiría repartir los flujos por categoría, que es
		// precisión que ahora mismo no se tiene.
		const showCategories = viewMode === 'value';
		chart.data.datasets[1].data = categorySeries('core');
		chart.data.datasets[1].hidden = !showCategories || hiddenDatasets.includes('Principal');
		chart.data.datasets[2].data = categorySeries('stocks');
		chart.data.datasets[2].hidden = !showCategories || hiddenDatasets.includes('Acciones');
		chart.data.datasets[3].data = categorySeries('satellite');
		chart.data.datasets[3].hidden = !showCategories || hiddenDatasets.includes('Conservadora');

		// El capital aportado es una escalera real, no el invertido de hoy repetido
		// hacia atrás como si nunca hubieras aportado nada. Apilado no puede bajar del suelo:
		// quien ha sacado más de lo que puso tiene ahí cero, y la nota lo dice.
		chart.data.datasets[4].data = isSplitMode ? view.invested.map((v) => Math.max(0, v)) : view.invested;
		// En modo split lo aportado no es opcional: es la mitad de abajo del
		// gráfico, así que ignora el interruptor de la leyenda.
		chart.data.datasets[4].hidden = isSplitMode
			? false
			: !showCategories || hiddenDatasets.includes('Invertido');

		// Siempre el último: los rellenos de arriba se resuelven por posición.
		chart.data.datasets[5].label = indice?.nombre ?? '';
		chart.data.datasets[5].data = comparacion ?? [];
		chart.data.datasets[5].hidden = !comparacion;

		/**
		 * ⚠️ Las dos franjas se montan **reconfigurando datasets que ya existen**,
		 * no añadiendo otros: Chart.js resuelve `fill: { target }` por índice, así
		 * que insertar uno delante rompería el relleno de forma silenciosa. El 0
		 * (total) se rellena hasta el 4 (aportado) y el 4 hasta el origen.
		 */
		const d0 = chart.data.datasets[0] as unknown as Record<string, unknown>;
		const d4 = chart.data.datasets[4] as unknown as Record<string, unknown>;

		d0.fill = isSplitMode ? { target: 4 } : true;
		d0.backgroundColor = isSplitMode ? MARKET_FILL : areaFill;
		// Funciones y no cadenas: así se vuelven a resolver al cambiar de tema.
		d0.borderColor = () => textPrimary();

		d4.fill = isSplitMode ? 'origin' : false;
		d4.backgroundColor = isSplitMode ? CONTRIBUTED_FILL : 'transparent';
		d4.borderColor = () => chartAxisInk();
		d4.borderDash = isSplitMode ? [] : [6, 4];

		/**
		 * ⚠️ **En modo apilado el eje ARRANCA EN CERO, y no es una preferencia.**
		 * Con el eje empezando en 60k —que es lo correcto para una línea, porque
		 * ahí lo que se lee es la forma— las dos franjas dejan de ser
		 * proporcionales a lo que valen: lo aportado quedaba como una tira de
		 * 10 px bajo una mancha enorme, sugiriendo que el 95 % del patrimonio lo
		 * puso el mercado cuando son 64.265 € de 116.052 €. Un área apilada cuyo
		 * eje no llega al cero no es un gráfico impreciso, es un gráfico que dice
		 * otra cosa. Salió al mirar la captura.
		 */
		const yScale = chart.options.scales?.y as { beginAtZero?: boolean; min?: number } | undefined;
		if (yScale) {
			yScale.beginAtZero = isSplitMode;
			yScale.min = isSplitMode ? 0 : undefined;
		}

		if (chart.options.scales?.y) {
			const yAxis = chart.options.scales.y as any;
			/**
			 * ⚠️ El paso de la rejilla llega por el tercer argumento del callback y
			 * hay que usarlo: sin él, una cartera que se mueve entre 116.000 y
			 * 116.500 escribe `116k €` en las seis marcas. Ver `chart-format.ts`.
			 */
			if (isPercentMode) {
				yAxis.ticks.callback = (value: number, _i: number, ticks: { value: number }[]) =>
					portfolio.isPrivate ? '****' : formatAxisPercent(value, stepFromTicks(ticks));
			} else {
				yAxis.ticks.callback = (value: number, _i: number, ticks: { value: number }[]) =>
					portfolio.isPrivate
						? '****'
						: formatCompactCurrency(value, ui.baseCurrency, stepFromTicks(ticks));
			}
		}

		chart.update();
	}

	$effect(() => {
		// `view` se lee antes de cualquier guarda para que el efecto quede suscrito
		// a ella aunque el gráfico todavía no exista. Comprobar `chart` primero
		// cortocircuitaba la lectura, el efecto no registraba la dependencia y el
		// lienzo se quedaba en blanco hasta el siguiente tick de precios.
		const hasData = view.points.length > 0;
		// Modo y visibilidad también son dependencias del volcado.
		void viewMode;
		void hiddenDatasets;
		void currentRange;
		void comparacion;
		if (hasData) syncChart();
	});

	onMount(() => {
		const ctx = canvas.getContext('2d');
		if (!ctx) return;

		applyChartDefaults();

		/**
		 * El degradado de área. Antes era blanco al 10 % sobre una malla oscura, o
		 * sea invisible: ocupaba código y no se veía. A 0,16 sí lee como volumen
		 * bajo la línea, que es lo que le da cuerpo al gráfico.
		 */
		areaFill = () => {
			const relleno = ctx.createLinearGradient(0, 0, 0, 320);
			relleno.addColorStop(0, chartArea());
			// El mismo color sin opacidad: `transparent` es negro y ensuciaría la mitad.
			relleno.addColorStop(1, chartArea().replace(/[\d.]+\)$/, '0)'));
			return relleno;
		};

		/** Discontinuo en los tramos que la app no observó, solo reconstruyó. */
		const dashEstimated = (c: any) => (view.estimated[c.p1DataIndex] ? [4, 4] : undefined);

		/**
		 * ⚠️ **Un punto relleno es una entrada de dinero y un punto hueco una
		 * salida — la diferencia es la forma, no el color, y es deliberado.**
		 * Antes la salida se pintaba de ámbar, que en este tablero significa «por
		 * encima del objetivo», y sobre todo se leía como una advertencia. Pero
		 * este gráfico tiene un pie de tooltip escrito expresamente para decir que
		 * **una venta no es una pérdida**; pintarla de color de alarma dice lo
		 * contrario en el mismo sitio y más alto.
		 */
		const flowAt = (c: any) => view.flows[c.dataIndex] ?? 0;
		/** Con tres años de aportaciones mensuales en un móvil, a tamaño normal los puntos tapan la línea. */
		const radio = (c: any) => (view.flows.filter(Boolean).length > c.chart.width / 30 ? 2 : 4);

		/**
		 * El color de la línea principal: verde por encima de lo aportado, rojo por debajo.
		 *
		 * Se colorea **por tramos** y no la línea entera según el estado de hoy, que es la
		 * diferencia entre informar y decorar: así se ve *cuándo* estuviste en pérdidas, que es
		 * justo lo que un patrimonio de un solo color esconde.
		 *
		 * La referencia depende del modo, porque «positivo» no significa lo mismo en los tres:
		 * en euros es estar por encima del capital aportado, y en rentabilidad o ganancia es
		 * estar por encima de cero. En el modo apilado no se aplica: ahí la línea es el borde
		 * de una banda cuyo significado ya lo dan los dos rellenos, y pintarla de rojo diría
		 * dos cosas con un canal.
		 */
		const referenciaEn = (i: number) =>
			viewMode === 'value' ? (view.invested[i] ?? 0) : 0;
		const valorEn = (i: number) => principal[i] ?? 0;

		const colorDeTramo = (c: any) => {
			if (isSplitMode) return undefined; // que mande el color base del dataset
			const i = c.p1DataIndex ?? c.p0DataIndex ?? 0;
			return valorEn(i) >= referenciaEn(i) ? TREND_UP : TREND_DOWN;
		};

		// @ts-ignore - Chart.js types are too strict for this configuration
		chart = new Chart(ctx, {
			type: 'line',
			data: {
				labels: [],
				datasets: [
					{
						label: 'Total',
						data: [],
						borderColor: () => textPrimary(),
						backgroundColor: () => areaFill(),
						fill: true,
						// ⚠️ Sin suavizado. Estaba en 0,45 y una spline no interpola: se
						// pasa de largo. En un gráfico de patrimonio eso son picos y
						// valles de dinero que nunca existieron, dibujados por el motor
						// de curvas. Un patrimonio diario real es dentado.
						tension: 0,
						borderWidth: 2,
						borderCapStyle: 'round',
						borderJoinStyle: 'round',
						segment: { borderDash: dashEstimated, borderColor: colorDeTramo },
						pointRadius: (c: any) => (flowAt(c) ? radio(c) : 0),
						pointHoverRadius: (c: any) => (flowAt(c) ? 6 : 4),
						pointBackgroundColor: (c: any) => (flowAt(c) > 0 ? textPrimary() : chartSurface()),
						pointBorderColor: () => textPrimary(),
						pointBorderWidth: 2
					},
					{
						label: 'Principal',
						data: [],
						borderColor: CATEGORY_COLORS.core,
						fill: false,
						tension: 0,
						pointRadius: 0,
						borderWidth: 2,
						borderCapStyle: 'round',
						borderJoinStyle: 'round',
						segment: { borderDash: dashEstimated },
						spanGaps: false
					},
					{
						label: 'Acciones',
						data: [],
						borderColor: CATEGORY_COLORS.stocks,
						fill: false,
						tension: 0,
						pointRadius: 0,
						borderWidth: 2,
						borderCapStyle: 'round',
						borderJoinStyle: 'round',
						segment: { borderDash: dashEstimated },
						spanGaps: false
					},
					{
						label: 'Conservadora',
						data: [],
						borderColor: CATEGORY_COLORS.satellite,
						fill: false,
						tension: 0,
						pointRadius: 0,
						borderWidth: 2,
						borderCapStyle: 'round',
						borderJoinStyle: 'round',
						segment: { borderDash: dashEstimated },
						spanGaps: false
					},
					{
						label: 'Invertido',
						data: [],
						borderColor: () => chartAxisInk(),
						borderDash: [6, 4],
						borderWidth: 1.5,
						pointRadius: 0,
						fill: false,
						stepped: true,
						borderCapStyle: 'round',
						borderJoinStyle: 'round'
					},
					{
						// Tinta y no un tono: con las cinco líneas que ya puede haber no queda ninguno
						// que se distinga de todas, y un índice es la vara de medir, no una parte tuya.
						label: 'Indice',
						data: [],
						borderColor: () => textPrimary(),
						borderWidth: 1.5,
						pointRadius: 0,
						fill: false,
						tension: 0,
						borderJoinStyle: 'round'
					}
				]
			},
			options: {
				responsive: true,
				maintainAspectRatio: false,
				interaction: { mode: 'index', intersect: false },
				plugins: {
					legend: { display: false },
					tooltip: {
						...tooltipStyle,
						itemSort: (a: any, b: any) => (b.raw as number) - (a.raw as number),
						callbacks: {
							title: (items: any[]) => {
								const punto = view.points[items[0]?.dataIndex];
								return punto ? fechaCompleta(punto.date) : '';
							},
							label: (context: any) => {
								const label = context.dataset.label || '';
								if (portfolio.isPrivate) return ` ${label}: ****`;
								const yValue = context.parsed.y ?? 0;
								const value = isPercentMode ? formatPercent(yValue / 100) : formatEUR(yValue);
								return ` ${label}: ${value}`;
							},
							/**
							 * La pieza que evita el susto: cuando el patrimonio baja por
							 * una venta, el tooltip lo dice con palabras en lugar de
							 * dejar que el usuario lo lea como una pérdida.
							 */
							footer: (items: any[]) => {
								const index = items[0]?.dataIndex ?? -1;
								const flow = view.flows[index] ?? 0;
								const lines: string[] = [];
								if (flow && !portfolio.isPrivate) {
									lines.push(
										flowTooltipLine(
											flow,
											{
												in: $LL.db.chart_flow_in(),
												out: $LL.db.chart_flow_out(),
												notALoss: $LL.db.chart_flow_not_loss()
											},
											formatEUR
										)
									);
								}
								if (view.estimated[index]) lines.push($LL.db.chart_estimated_short());
								return lines;
							}
						}
					}
				},
				/**
				 * ⚠️ Antes había una animación «a mano alzada» que retrasaba cada
				 * punto 20 ms respecto al anterior: en una serie de 30 días eso son
				 * seis décimas hasta poder leer la cifra, para no contar nada. El
				 * dato aparece; lo que se atenúa es la entrada.
				 */
				animation: allowMotion ? { duration: 320, easing: 'easeOutQuart' as const } : false,
				scales: {
					x: { ...categoryAxis },
					y: {
						...valueAxis,
						beginAtZero: false,
						position: 'right'
					}
				}
			} as any
		});

		// Primer pintado sin esperar al siguiente tick de precios.
		syncChart();

		return seguirTema(() => chart);
	});

	onDestroy(() => {
		if (chart) chart.destroy();
	});

	/** Las cinco entradas de leyenda, para no repetir el mismo bloque cinco veces. */
	/**
	 * El color del último tramo dibujado, que es el estado de hoy. Lo usa la muestra de la
	 * leyenda; la línea lo decide tramo a tramo en `colorDeTramo`, dentro del gráfico.
	 */
	const colorActual = $derived.by(() => {
		const i = view.points.length - 1;
		if (i < 0) return 'var(--text-primary)';
		const valor = principal[i] ?? 0;
		const referencia = viewMode === 'value' ? (view.invested[i] ?? 0) : 0;
		return valor >= referencia ? TREND_UP : TREND_DOWN;
	});

	const legendItems = $derived([
		{
			key: 'Total',
			swatch: 'dot' as const,
			/**
			 * ⚠️ **La muestra tiene que decir lo que la línea está pintando.** Se quedó en
			 * blanco al colorear la línea por tramos, así que la leyenda enseñaba un punto
			 * blanco junto a una línea verde o roja — la misma contradicción leyenda-gráfico
			 * que ya pasó con la banda de «lo que pusiste», y otra vez encontrada mirando la
			 * captura y no leyendo el código.
			 *
			 * Lleva el color del **último tramo**, que es el estado de hoy: es lo que hace
			 * legible el par sin explicarlo, porque la cifra de la cabecera dice lo mismo con
			 * signo. En el modo apilado la línea vuelve a su color base y la muestra también.
			 */
			color: isSplitMode ? MARKET_FILL : colorActual,
			label:
				viewMode === 'twr'
					? $LL.db.chart_label_return()
					: viewMode === 'gain'
						? $LL.db.chart_label_gain()
						: isSplitMode
							? $LL.db.chart_label_market()
							: $LL.db.chart_label_total()
		},
		{ key: 'Principal', swatch: 'dot' as const, color: CATEGORY_COLORS.core, label: $LL.db.chart_label_core() },
		{ key: 'Acciones', swatch: 'dot' as const, color: CATEGORY_COLORS.stocks, label: $LL.db.chart_label_stocks() },
		{
			key: 'Conservadora',
			swatch: 'dot' as const,
			color: CATEGORY_COLORS.satellite,
			label: $LL.db.chart_label_satellite()
		},
		{
			key: 'Invertido',
			swatch: isSplitMode ? ('dot' as const) : ('line' as const),
			color: isSplitMode ? CONTRIBUTED_FILL : 'var(--chart-axis)',
			label: isSplitMode ? $LL.db.chart_label_contributed() : $LL.db.chart_label_invested()
		}
	]);
</script>

<div class="chart-container">
	<div class="chart-header">
		<div class="legend">
			{#each legendItems as item (item.key)}
				{#if isSplitMode ? item.key === 'Total' || item.key === 'Invertido' : item.key === 'Total' || viewMode === 'value'}
					<!--
						En modo apilado las dos franjas no son opcionales —son el gráfico—,
						así que la fila ni se apaga ni responde al clic. Sin esto, «lo que
						pusiste» salía con la muestra hueca (sigue marcada como oculta en
						`localStorage`) mientras su banda se dibujaba abajo: la leyenda
						contradiciendo al gráfico.
					-->
					<button
						class="legend-item"
						class:is-off={!isSplitMode && hiddenDatasets.includes(item.key)}
						aria-pressed={isSplitMode || !hiddenDatasets.includes(item.key)}
						disabled={isSplitMode}
						onclick={() => toggleDataset(item.key)}
					>
						<!--
							Apagada, la muestra se vacía en lugar de teñirse de gris. Antes
							era `opacity: .3` + `grayscale(1)` + tachado, o sea tres señales
							para lo mismo y una fila casi invisible; como cuatro de las cinco
							salen apagadas por defecto, la leyenda entera parecía rota.
						-->
						<span
							class="swatch"
							class:is-line={item.swatch === 'line'}
							style="--swatch: {item.color}"
						></span>
						<span class="label">{item.label}</span>
					</button>
				{/if}
			{/each}
			{#if !isSplitMode}
				<label class="comparar" class:activa={indice}>
					<span class="swatch is-line is-solid" style="--swatch: var(--text-primary)"></span>
					<select
						aria-label={$LL.db.chart_compare_label()}
						value={indice?.key ?? ''}
						onchange={(e) => portfolio.compararCon(e.currentTarget.value || null)}
					>
						<option value="">{$LL.db.chart_compare_none()}</option>
						{#each INDICES_COMPARABLES as { key, nombre } (key)}
							<option value={key}>{nombre}</option>
						{/each}
					</select>
				</label>
			{/if}
		</div>

		<div class="controls-group">
			<div class="view-toggle">
				<button
					class="toggle-btn"
					class:active={viewMode === 'value'}
					onclick={() => (viewMode = 'value')}
					title={$LL.db.chart_mode_value_title()}>€</button
				>
				<button
					class="toggle-btn"
					class:active={viewMode === 'twr'}
					onclick={() => (viewMode = 'twr')}
					title={$LL.db.chart_mode_twr_title()}>%</button
				>
				<button
					class="toggle-btn"
					class:active={viewMode === 'gain'}
					onclick={() => (viewMode = 'gain')}
					title={$LL.db.chart_mode_gain_title()}>±</button
				>
				<button
					class="toggle-btn"
					class:active={viewMode === 'split'}
					onclick={() => (viewMode = 'split')}
					title={$LL.db.chart_mode_split_title()}
					aria-label={$LL.db.chart_mode_split_title()}
				>
					<svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
						<rect x="1" y="8" width="14" height="6" rx="1" fill="currentColor" opacity="0.45" />
						<rect x="1" y="3" width="14" height="4" rx="1" fill="currentColor" />
					</svg>
				</button>
			</div>

			<!--
				⚠️ **Los rangos que sobran se quitan, no se atenúan, y eso se decidió
				midiendo.** La primera versión los dejaba `disabled` con un `title` que lo
				explicaba, y falla por dos motivos a la vez: atenuado son `--text-faint`
				(#8a8aa3) contra `--text-muted` (#a8a8c0) del vivo —dos peldaños contiguos
				de la escala, que uno al lado del otro apenas se distinguen— y sobre todo
				**`title` no se enseña en táctil**, que es exactamente donde se reportó el
				fallo. Un control apagado que no se ve apagado y no puede explicarse es
				peor que no estar. Enseñando solo los que hacen algo, el selector no miente
				nunca y crece solo según crece tu historial.
			-->
			<div class="range-selector" class:oculto={!hayQueElegir}>
				{#each rangosVivos as range (range.id)}
					<button
						class="range-btn"
						class:active={currentRange === range.id}
						onclick={() => (currentRange = range.id)}
					>
						{range.label}
					</button>
				{/each}
			</div>
		</div>
	</div>

	<div class="canvas-wrapper">
		<canvas bind:this={canvas}></canvas>
	</div>

	<div class="chart-notes">
		{#if viewMode === 'twr'}
			<p class="note accent">{$LL.db.chart_twr_hint()}</p>
		{/if}
		{#if isSplitMode}
			<p class="note accent">{$LL.db.chart_split_hint()}</p>
			{#if (view.invested.at(-1) ?? 0) < 0}
				<p class="note">{$LL.db.chart_contributed_negative()}</p>
			{/if}
		{/if}
		{#if indice && comparacion && diferencia}
			<p class="note comparado" class:privacy-blur={!isPercentMode}>
				{diferencia.arriba
					? $LL.db.chart_compare_above({ index: indice.nombre, diff: diferencia.texto })
					: $LL.db.chart_compare_below({ index: indice.nombre, diff: diferencia.texto })}
			</p>
			<p class="note">
				{isPercentMode
					? $LL.db.chart_compare_hint_return({ index: indice.nombre, ticker: indice.ticker })
					: $LL.db.chart_compare_hint_value({ index: indice.nombre, ticker: indice.ticker })}
			</p>
		{:else if indice}
			<p class="note">{$LL.db.chart_compare_missing({ index: indice.nombre })}</p>
		{/if}
		{#if aportadoAparte}
			<p class="note">{$LL.db.chart_contributed_note()}</p>
		{/if}
		{#if !hayQueElegir}
			<!-- Sin selector, la frase es lo único que explica por qué no hay rangos. -->
			<p class="note">{$LL.db.chart_range_short()}</p>
		{:else if clipNotice === 'short'}
			<p class="note">{$LL.db.chart_range_short()}</p>
		{:else if clipNotice === 'capped'}
			<p class="note">{$LL.db.chart_range_capped({ days: series.points.length })}</p>
		{/if}
		{#if view.hasEstimated}
			<!--
				Dos avisos porque son dos causas distintas, y el viejo se volvió falso al llegar
				el libro de operaciones: decía «asumiendo que ya tenías esas participaciones»,
				y con libro la app **sí** sabe las participaciones de cada día — lo que le falta
				es el valor liquidativo. Cuando ese hueco se ha rellenado con el índice o con los
				precios de tus operaciones, hay que decirlo: una estimación sin procedencia es
				indistinguible de un dato.
			-->
			<p class="note">
				{series.reconstructedWithIndexDays > 0
					? $LL.db.chart_estimated_note_index()
					: series.reconstructedWithTrades
						? $LL.db.chart_estimated_note_trades()
						: $LL.db.chart_estimated_note()}
			</p>
		{/if}
		{#if view.hasGaps && viewMode === 'value'}
			<p class="note">{$LL.db.chart_gaps_note()}</p>
		{/if}
	</div>
</div>

<style>
	.chart-container {
		display: flex;
		flex-direction: column;
		gap: 1.25rem;
		height: 100%;
		padding: 0.5rem;
	}

	.chart-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		flex-wrap: wrap;
		gap: 1rem;
	}

	.controls-group {
		display: flex;
		gap: 0.75rem;
		align-items: center;
	}

	.view-toggle,
	.range-selector {
		display: flex;
		background: var(--bg-card);
		padding: 3px;
		border-radius: var(--radio-m);
		border: 1px solid var(--border-subtle);
	}

	.toggle-btn,
	.range-btn {
		border-radius: var(--radio-m);
		font-size: var(--texto-xs);
		font-weight: 700;
		color: var(--text-faint);
		transition:
			background 0.18s ease,
			color 0.18s ease;
		background: transparent;
		border: none;
		cursor: pointer;
	}

	.toggle-btn {
		padding: 0.4rem 0.7rem;
		min-width: 32px;
	}

	/**
	 * ⚠️ El icono del modo apilado **no tenía tamaño**, y un `<svg>` sin `width`
	 * ocupa todo el hueco que le dan. Se veía bien por accidente, porque el botón
	 * medía 32 px; al ensanchar los botones en móvil el icono se estiró a 88 px y
	 * las dos franjas pasaron a parecer dos barras grises sueltas. El tamaño de un
	 * icono no puede depender de lo ancho que sea su botón.
	 */
	.toggle-btn svg {
		width: 14px;
		height: 14px;
		display: block;
		margin: 0 auto;
	}

	.range-btn {
		padding: 0.4rem 0.7rem;
	}

	.toggle-btn:hover,
	.range-btn:hover {
		color: var(--text-primary);
	}

	.range-selector.oculto {
		display: none;
	}

	.toggle-btn.active {
		background: var(--text-primary);
		color: var(--bg-primary);
	}

	.range-btn.active {
		background: color-mix(in srgb, var(--text-primary) 10%, transparent);
		color: var(--text-primary);
	}

	.legend {
		display: flex;
		gap: 0.75rem;
		flex-wrap: wrap;
	}

	.legend-item {
		display: flex;
		align-items: center;
		gap: 0.45rem;
		background: transparent;
		border: none;
		cursor: pointer;
		padding: 0.2rem 0.4rem;
		border-radius: var(--radio-s);
		transition: background 0.18s ease;
	}

	.legend-item:hover:not(:disabled) {
		background: var(--bg-card-hover);
	}

	.legend-item:disabled {
		cursor: default;
	}

	.swatch {
		width: 9px;
		height: 9px;
		border-radius: 3px;
		background: var(--swatch);
		border: 1.5px solid var(--swatch);
		flex-shrink: 0;
		/* Sin `box-shadow` de halo: el resplandor de neón alrededor de cada punto
		   era lo que más envejecía el tablero. */
	}

	.swatch.is-line {
		width: 12px;
		height: 0;
		border-radius: 0;
		border-width: 0 0 2px 0;
		border-style: dashed;
		background: none;
	}

	.swatch.is-solid {
		border-bottom-style: solid;
	}

	.legend-item.is-off .swatch {
		background: transparent;
	}

	.legend-item.is-off .swatch.is-line {
		opacity: 0.4;
	}

	.label {
		font-size: var(--texto-xs);
		font-weight: 600;
		color: var(--text-muted);
		text-transform: uppercase;
		letter-spacing: 0.05em;
	}

	.legend-item.is-off .label {
		color: var(--text-faint);
	}

	.comparar {
		display: flex;
		align-items: center;
		gap: 0.45rem;
		padding: 0.2rem 0.4rem;
	}

	.comparar:not(.activa) .swatch {
		opacity: 0.4;
	}

	.comparar select {
		background: transparent;
		border: none;
		border-bottom: 1px solid var(--border-subtle);
		padding: 0.15rem 0;
		font-size: var(--texto-s);
		font-weight: 600;
		color: var(--text-muted);
		cursor: pointer;
	}

	.comparar.activa select {
		color: var(--text-primary);
	}

	.comparar option {
		background: var(--bg-overlay);
		color: var(--text-primary);
	}

	.canvas-wrapper {
		flex: 1;
		min-height: 300px;
		height: 300px;
		position: relative;
	}

	.chart-notes {
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
	}

	.note {
		font-size: var(--texto-xs);
		line-height: 1.4;
		color: var(--text-muted);
		margin: 0;
	}

	.note.accent {
		color: var(--text-muted);
	}

	.note.comparado {
		font-size: var(--texto-s);
		font-weight: 600;
		color: var(--text-primary);
		font-variant-numeric: tabular-nums;
	}

	@media (max-width: 640px) {
		.comparar select {
			min-height: 40px;
		}

		.chart-header {
			flex-direction: column;
			align-items: flex-start;
		}

		/**
		 * ⚠️ **Los dos grupos de controles no caben en una fila de 390 px, y lo que
		 * pasaba no era que se apretaran: se salían.** Medido con
		 * `scripts/auditar-movil.mjs`: el documento medía 431 px de ancho en una
		 * ventana de 390, el selector de rangos llegaba hasta el píxel 431 y **«Todo»
		 * quedaba fuera de la pantalla** — que además es el rango por defecto, así
		 * que el botón del rango que estás viendo era el único inalcanzable. Y el
		 * scroll horizontal se lo comía la página entera, no solo el gráfico.
		 *
		 * Una fila cada grupo, y los botones repartiéndose el ancho a partes
		 * iguales: cabe, no hay desbordamiento, y de paso los objetivos de toque
		 * pasan de 32 px de ancho a unos 70.
		 */
		.controls-group {
			width: 100%;
			flex-direction: column;
			align-items: stretch;
			gap: 0.5rem;
		}

		.view-toggle,
		.range-selector {
			width: 100%;
		}

		/**
		 * ⚠️ **`flex: 1` + `min-width: 0` es la línea que de verdad arregla el
		 * desbordamiento, y lo sé porque el control negativo lo dijo.** Al revertir
		 * solo la columna de arriba, el guardián de `e2e/movil-sin-desbordamiento`
		 * seguía en verde: con los botones capaces de encogerse, los cinco rangos
		 * caben incluso en una sola fila. Lo que se salía era un `min-width: 32px`
		 * más el relleno horizontal, multiplicado por nueve botones, en una fila que
		 * no podía ceder. La columna es lo que da los objetivos de toque grandes; el
		 * `flex` es lo que impide que se salgan.
		 */
		.toggle-btn,
		.range-btn {
			flex: 1;
			min-width: 0;
			min-height: 40px;
			padding: 0.4rem 0.25rem;
		}

		.canvas-wrapper {
			min-height: 230px;
			height: 230px;
		}
	}
</style>
