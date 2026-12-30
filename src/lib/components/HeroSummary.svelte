<script lang="ts">
	import { tick } from 'svelte';
	import { portfolio } from '$lib/stores/portfolio.svelte';
	import { formatPercent } from '$lib/utils';
	import { instrumentTypeOf } from '$lib/instrument-type';
	import { LL } from '$lib/i18n/i18n-svelte';
	import { assetLabelCandidates, descriptiveAssetLabel } from '$lib/asset-label';
	import { enDosRenglones, truncateToWidth } from '$lib/treemap';
	import { montar } from '$lib/movil';
	import Sparkline from './Sparkline.svelte';
	import Movil from './Movil.svelte';
	import type { PortfolioState } from '$lib/types';

	/**
	 * ⚠️ **Aquí había cuatro contadores animados y se han ido.** El *count-up*
	 * sobre una cifra de dinero es cliché de fintech de 2020 y aquí costaba dos
	 * cosas concretas: la cifra tardaba un segundo en ser cierta —arrancaba en 0,
	 * así que lo primero que veías de tu patrimonio era un número falso— y el
	 * baile de dígitos peleaba con el `tabular-nums` que `layout.css` aplica
	 * justo a estas clases para que no bailen.
	 */

	/**
	 * Las dos cajas que tienen una serie detrás la enseñan. El TER no: es la cifra de un
	 * instante, y dibujarle una línea sería inventar una historia que no existe.
	 */
	const series = $derived(portfolio.performanceSeries);
	const SPARK_WINDOW = 30;

	const investedSpark = $derived(series.invested.slice(-SPARK_WINDOW));
	const gainSpark = $derived(series.gain.slice(-SPARK_WINDOW));

	/** Una sparkline necesita variación: una recta plana no informa, decora. */
	function worthDrawing(points: number[]): boolean {
		if (points.length < 3) return false;
		const min = Math.min(...points);
		const max = Math.max(...points);
		return max - min > Math.abs(max) * 1e-4;
	}

	/*
	 * ─────────────────────────────────────────────────────────────────────────────
	 * El cajón: las cifras de la cabecera, abiertas por cartera.
	 *
	 * No calcula nada nuevo. `portfolioState`, `satelliteState` y `stockState` son
	 * tres llamadas separadas a `calculatePortfolioState()`, y los globales de arriba
	 * son literalmente su suma (`portfolio.svelte.ts:264-271`). O sea que el desglose
	 * ya estaba calculado y se estaba tirando; esto solo lo enseña.
	 *
	 * Que los tres euros sumen la cabecera es por tanto una **propiedad y no una
	 * coincidencia**, y hay un test que la fija: es lo que separa una descomposición
	 * de tres cifras sueltas puestas debajo.
	 * ─────────────────────────────────────────────────────────────────────────────
	 */
	let cajonAbierto = $state(false);

	interface Bloque {
		key: string;
		titulo: string;
		estado: PortfolioState;
	}

	/** Solo los bloques con capital: un bloque a cero es una fila de ceros. */
	const bloques: Bloque[] = $derived(
		[
			{ key: 'core', titulo: $LL.manage.title_core(), estado: portfolio.portfolioState },
			{ key: 'stocks', titulo: $LL.manage.title_stocks(), estado: portfolio.stockState },
			{ key: 'satellite', titulo: $LL.manage.title_satellite(), estado: portfolio.satelliteState }
		].filter((b) => b.estado.totalCapital > 0)
	);

	/**
	 * La caja solo se vuelve pulsable si detrás hay algo que no esté ya arriba: con un único
	 * bloque, «rentabilidad por cartera» es una fila que repite la cabecera.
	 *
	 * ⚠️ Aquí había una segunda caja, «Cambio hoy», con lo que más mueve el día. Se quitó a
	 * propósito: enseñar el día enseña a mirar cada día, que es el hábito que esta app evita.
	 */
	const abribleRentabilidad = $derived(bloques.length > 1);

	let cajonEl: HTMLElement | undefined = $state();

	/** Un poco de aire bajo el cajón, para que no acabe pegado al borde. */
	const MARGEN_ASOMO = 12;

	async function alternar() {
		cajonAbierto = !cajonAbierto;
		if (cajonAbierto) await asomarCajon();
	}

	/**
	 * ⚠️ **En móvil el cajón se abre por debajo de la ventana, y eso lo dijo una medición
	 * y no una captura.** A 390 × 844 la cabecera ya ocupa 517 px cerrada, así que al
	 * carril del cajón le quedan ~257 y su contenido podía acabar 100 px por debajo de la
	 * ventana. Tocas la caja, se abre algo, y lo que se abre no se ve — la misma forma de
	 * fallo que el selector de rangos del histórico: un control cuyo efecto no es
	 * observable.
	 *
	 * Se mide `.cajon-content` y no el envoltorio a propósito: el envoltorio tiene el alto
	 * animado (`grid-template-rows`), así que justo después del `tick()` reporta un valor
	 * intermedio. El contenido, dentro del `overflow: hidden`, ya tiene el definitivo.
	 *
	 * Y se desplaza **solo lo que sobra**: en escritorio no sobra nada y no se mueve nada,
	 * así que esto no es «hacer scroll al abrir», es no dejar nada fuera.
	 */
	async function asomarCajon() {
		await tick();
		if (!cajonEl) return;
		const sobra = cajonEl.getBoundingClientRect().bottom - window.innerHeight;
		if (sobra <= 0) return;
		const suave = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		window.scrollBy({ top: sobra + MARGEN_ASOMO, behavior: suave ? 'smooth' : 'auto' });
	}

	/**
	 * Las píldoras de peso, sin las posiciones que no se pueden valorar.
	 *
	 * ⚠️ Una posición sin cotización tiene `currentWeight` 0 —el peso se calcula sobre un
	 * capital del que no forma parte— así que su píldora decía **0,00 %**: la misma cifra
	 * inventada que este arreglo quita de la rentabilidad, un piso más arriba, y encima
	 * la que se lee como «de esto no tienes nada». El mapa de desviación ya las deja
	 * fuera por su filtro de valor; aquí hacía falta decirlo.
	 */
	const pildoras = $derived(portfolio.portfolioState.positions.filter((p) => !p.priceMissing));

	/** El nombre más largo que cabe debajo de una pieza en dos renglones, con la letra del móvil. */
	function rotulo(asset: { name?: string; ticker: string }): string {
		const opciones = assetLabelCandidates(asset);
		for (const opcion of opciones) {
			const renglones = enDosRenglones(opcion, 17, 118);
			if (renglones) return renglones.join('\n');
		}
		return truncateToWidth(opciones[opciones.length - 1], 17, 118, 0);
	}

	/**
	 * La cartera principal colgada en equilibrio. Con una posición sin precio no se dibuja:
	 * las demás pesarían de más y la inclinación sería mentira.
	 */
	const piezas = $derived(
		portfolio.portfolioState.positions.some((p) => p.priceMissing)
			? []
			: portfolio.portfolioState.positions
					.filter((p) => p.asset.targetWeight > 0)
					.map((p) => ({
						clave: p.asset.ticker,
						peso: p.totalValue,
						objetivo: p.asset.targetWeight,
						nombre: rotulo(p.asset),
						entero: descriptiveAssetLabel(p.asset),
						color: p.asset.color,
						cifra: formatPercent(p.currentWeight, 0)
					}))
	);

	/**
	 * Vacía si no hay móvil que hacer. Cambia, y lo vuelve a montar, cuando cambian los
	 * objetivos o el orden en que cuelgan; un cambio de peso solo lo mueve.
	 */
	const montura = $derived(
		(montar(piezas)?.piezas ?? []).map((p) => `${p.clave}:${p.objetivo}`).join('|')
	);

	/** Un fondo o un ETF sin gastos apuntados: no es que no los tenga, es que no los sabemos. */
	const faltaTer = $derived(
		bloques
			.flatMap((b) => b.estado.positions)
			.some((p) => p.totalValue > 0 && !(p.asset.ter > 0) && ['fund', 'etf'].includes(instrumentTypeOf(p.asset)))
	);

	/** El signo se deriva una vez y no dos: antes estaba escrito en las dos expresiones. */
	function signo(valor: number): string {
		return valor > 0 ? '+' : '';
	}

	/**
	 * Hay posiciones y ninguna tiene precio: la primera carga en un aparato nuevo, o sin conexión.
	 * ⚠️ No se sabe cuánto vale, que no es lo mismo que «0,00 €».
	 */
	const sinCotizar = $derived(!(portfolio.globalCapital > 0) && !!portfolio.globalUnpriced);
	const cifra = (valor: number) => (sinCotizar ? '—' : $LL.dashboard.currency(valor));
</script>

<!--
	`onkeydown` va en la sección y no en cada botón: el evento burbujea desde el que
	tenga el foco, así que Escape cierra el cajón desde cualquiera de los dos.
-->
{#if !portfolio.loading || Object.keys(portfolio.prices).length > 0}
	<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
	<section
		id="tour-global-summary"
		class="hero-summary"
		class:con-movil={montura}
		aria-label={$LL.dashboard.summary_aria()}
		onkeydown={(e) => {
			if (e.key === 'Escape') cajonAbierto = false;
		}}
	>
		<div class="hero-primary">

			<span class="summary-label">{$LL.dashboard.total_value_label()}</span>
			<div class="summary-value privacy-blur">{cifra(portfolio.globalCapital)}</div>
			{#if portfolio.satelliteState.totalCapital > 0 || portfolio.stockState.totalCapital > 0}
				<div class="capital-breakdown">
					<div class="breakdown-item">
						<span>{portfolio.targetLabel}:</span>
						<strong class="breakdown-value privacy-blur">{$LL.dashboard.currency(portfolio.portfolioState.totalCapital)}</strong>
					</div>
					{#if portfolio.stockState.totalCapital > 0}
						<span class="breakdown-divider">|</span>
						<div class="breakdown-item">
							<span>{$LL.db.cat_stocks_short()}:</span>
							<strong class="breakdown-value privacy-blur">{$LL.dashboard.currency(portfolio.stockState.totalCapital)}</strong>
						</div>
					{/if}
					{#if portfolio.satelliteState.totalCapital > 0}
						<span class="breakdown-divider">|</span>
						<div class="breakdown-item">
							<span>{$LL.db.cat_satellite_short()}:</span>
							<strong class="breakdown-value privacy-blur">{$LL.dashboard.currency(portfolio.satelliteState.totalCapital)}</strong>
						</div>
					{/if}
				</div>
			{/if}

			<!--
				⚠️ **El aviso va aquí, pegado al capital global, y no dentro del cajón.**
				Es la advertencia de *esta* cifra: una posición sin cotizar la baja, y con un
				solo bloque con capital las cajas no llegan a ser botones, así que dentro del
				cajón el aviso sería inalcanzable justo en la cartera más simple.
			-->
			{#each portfolio.preciosQueNoCuadran as { ticker, name, desfase } (ticker)}
				<p class="aviso-sin-precio">
					{$LL.dashboard.price_mismatch({ name, diff: formatPercent(Math.abs(desfase), 0) })}
				</p>
			{/each}
			{#if portfolio.globalUncosted}
				<p class="aviso-sin-precio">{$LL.dashboard.uncosted_label({ count: portfolio.globalUncosted })}</p>
			{/if}
			{#if portfolio.globalUnpriced}
				<p class="aviso-sin-precio">
					{$LL.dashboard.unpriced_label({ count: portfolio.globalUnpriced.count })}
					<strong class="aviso-coste privacy-blur"
						>{$LL.dashboard.currency(portfolio.globalUnpriced.cost)}</strong
					>
				</p>
			{/if}
		</div>

		<!--
			⚠️ `.hero-metrics` y el cajón van dentro de un envoltorio, y no son dos hijos
			sueltos de `.hero-summary`, por un motivo muy concreto: `.hero-summary` tiene
			`gap` (1,25rem en móvil, 3rem en escritorio), y **un hijo plegado a 0 de alto
			sigue consumiendo su gap**. La cabecera crecería 20 px en móvil y 48 en
			escritorio con el cajón cerrado. Aquí el envoltorio no tiene gap y el aire lo
			pone el propio cajón por dentro, donde el `overflow: hidden` se lo lleva al
			plegarse. De paso el cajón queda alineado bajo las cuatro cajas, que es de
			quien es, en vez de a lo ancho de toda la barra.
		-->
		<div class="hero-metrics-col">
			<div class="hero-metrics">
				<div class="metric-card">
					<span class="metric-label">{$LL.dashboard.invested_label()}</span>
					<span class="metric-value privacy-blur">{cifra(portfolio.globalInvested)}</span>
					{#if worthDrawing(investedSpark)}
						<div class="metric-spark privacy-blur" aria-hidden="true">
							<!--
								⚠️ Aquí había `color="rgba(255,255,255,0.35)"`: un blanco a fuego
								pasado como **prop**, y en tema claro es blanco al 35 % sobre el
								`#ffffff` de `--bg-card`, o sea una línea que no se ve. Ninguna
								guarda lo alcanzaba — `contraste.mjs` lee los bloques `<style>` y el
								atributo `style=` del marcado, no una prop; y las guardas en vivo
								miden color de **texto**, y esto es el `stroke` de un SVG. Es la misma
								forma que el `style="color: #fff"` documentado más abajo, una prop más
								allá. Con el token lo resuelve el tema.
							-->
							<Sparkline data={investedSpark} color="var(--text-muted)" width={90} height={22} />
						</div>
					{/if}
				</div>

				<!--
					⚠️ `svelte:element` en vez de un `{#if}` con la caja escrita dos veces: lo
					único que cambia entre abrible y no abrible es la etiqueta y tres atributos,
					y duplicar el interior es exactamente cómo divergen dos copias de la misma
					cosa (la lección de `PanelHerramienta`, donde las divergencias del duplicado
					eran justo las reglas que hacían falta). Los atributos a `undefined` no se
					emiten, así que un `div` no se lleva un `aria-expanded` mintiendo.
				-->
				<!--
					svelte-ignore a11y_no_static_element_interactions
					--
					El compilador no puede saber que `this` es un `button` justo cuando hay
					`onclick`: las dos cosas dependen de la misma condición. Poner un
					`role="button"` para callarlo sería redundante en el botón de verdad y una
					mentira en el `div`, que no tiene manejador ni entra en la tabulación.
				-->
				<svelte:element
					this={abribleRentabilidad ? 'button' : 'div'}
					type={abribleRentabilidad ? 'button' : undefined}
					class="metric-card"
					class:interactiva={abribleRentabilidad}
					class:positive={portfolio.globalProfit > 0}
					class:negative={portfolio.globalProfit < 0}
					aria-expanded={abribleRentabilidad ? cajonAbierto : undefined}
					aria-controls={abribleRentabilidad ? 'hero-cajon' : undefined}
					onclick={abribleRentabilidad ? alternar : undefined}
				>
					<span class="metric-label">{$LL.dashboard.returns_label()}</span>
					<div class="metric-row">
						<span class="metric-value privacy-blur">{cifra(portfolio.globalProfit)}</span>
						{#if !sinCotizar}
							<span class="metric-badge">{$LL.dashboard.percent(portfolio.globalProfitPercent)}</span>
						{/if}
						{#if abribleRentabilidad}
							<span
								class="metric-chevron"
								class:abierta={cajonAbierto}
								aria-hidden="true"
							>
								<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
									<path d="M6 9l6 6 6-6" />
								</svg>
							</span>
						{/if}
					</div>
					{#if worthDrawing(gainSpark)}
						<div class="metric-spark privacy-blur" aria-hidden="true">
							<Sparkline data={gainSpark} width={90} height={22} filled />
						</div>
					{/if}
				</svelte:element>

				<div class="metric-card efficiency">
					<span class="metric-label">{$LL.dashboard.efficiency_label()}</span>
					<div class="metric-row">
						{#if sinCotizar || (faltaTer && !(portfolio.globalAnnualCost > 0))}
							<span class="metric-value" title={sinCotizar ? undefined : $LL.dashboard.ter_unknown()}>—</span>
						{:else}
							<span class="metric-value" title={faltaTer ? $LL.dashboard.ter_unknown() : undefined}
								>{faltaTer ? '≥ ' : ''}{$LL.dashboard.percent(portfolio.globalWeightedAverageTer)}</span
							>
							<span class="metric-badge neutral privacy-blur">{$LL.dashboard.currency(portfolio.globalAnnualCost)}{$LL.dashboard.per_year()}</span>
						{/if}
					</div>
				</div>
			</div>

			<!--
				El contenido sigue montado con el cajón cerrado —hace falta para animar el
				plegado— así que se saca del árbol de accesibilidad y del orden de tabulación
				con `inert`. Sin eso un lector de pantalla lee tres carteras que no están en
				pantalla y el tabulador se para dentro de un cajón invisible.

				⚠️ Un booleano de verdad y no `cajonAbierto ? undefined : true`: Svelte pone
				`inert` como **propiedad** del DOM, y con `undefined` la propiedad queda en
				`undefined` en vez de en `false`. En un navegador da igual —el IDL lo
				convierte— pero en jsdom no, así que el test tendría que preguntar por algo
				distinto de lo que promete la palabra.
			-->
			<div class="hero-cajon" class:cerrado={!cajonAbierto} id="hero-cajon">
				<div class="cajon-wrapper" inert={!cajonAbierto}>
					<div class="cajon-content" bind:this={cajonEl}>
						<h3 class="cajon-titulo">
							{$LL.dashboard.breakdown_returns_title()}
						</h3>

						<div class="cajon-bloques">
							{#each bloques as bloque (bloque.key)}
								{@const ganancia = bloque.estado.totalProfit}
								{@const pct = bloque.estado.totalProfitPercent}
								<div class="cajon-bloque">
									<span class="bloque-titulo">{bloque.titulo}</span>
									<div class="bloque-fila">
										<span
											class="bloque-cifra privacy-blur"
											class:positive={ganancia > 0}
											class:negative={ganancia < 0}>{signo(ganancia)}{$LL.dashboard.currency(ganancia)}</span
										>
										<span class="bloque-pct" class:positive={ganancia > 0} class:negative={ganancia < 0}
											>{signo(ganancia)}{$LL.dashboard.percent(pct)}</span
										>
									</div>
										<span class="bloque-aportado">
											{$LL.dashboard.breakdown_invested()}
											<strong class="bloque-aportado-valor privacy-blur"
												>{$LL.dashboard.currency(bloque.estado.totalInvested)}</strong
											>
										</span>
								</div>
							{/each}
						</div>
					</div>
				</div>
			</div>
		</div>

		<div class="hero-actions">
			{#if montura}
				<!-- Con cuatro o cinco, sin nombres y más pequeño: la respuesta de debajo se iba de la pantalla. -->
				<div class="movil-caja" class:pequena={piezas.length > 3}>
					{#key montura}
						<Movil
							{piezas}
							conNombres={piezas.length < 4}
							descripcion={$LL.dashboard.movil_aria({
								lista: piezas
									.map((p) =>
										$LL.dashboard.movil_pieza({
											nombre: p.entero,
											peso: p.cifra,
											objetivo: formatPercent(p.objetivo, 0)
										})
									)
									.join('. ')
							})}
						/>
					{/key}
				</div>
				<p class="movil-pie">{$LL.dashboard.movil_pie()}</p>
			{:else if portfolio.hasAnyHoldings}
				<div class="asset-pills">
					{#each pildoras as pos}
						<div class="asset-pill" style="--accent: {pos.asset.color}">
							<span class="pill-dot"></span>
							<span class="pill-text">{$LL.dashboard.percent(pos.currentWeight)}</span>
						</div>
					{/each}
				</div>
			{/if}
		</div>
	</section>
{/if}

<style>
	.hero-summary {
		display: flex;
		flex-direction: column;
		gap: 1.25rem;
		padding: 1.25rem 1rem;
		border-radius: var(--radio-l);
		background: var(--bg-card);
		border: 1px solid var(--border-subtle);
		overflow: hidden;
		position: relative;
	}

	.hero-primary {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.4rem;
		padding: 0.25rem 0;
		position: relative;
		z-index: 1;
	}

	.summary-label {
		font-size: var(--texto-xs);
		font-weight: 800;
		text-transform: uppercase;
		letter-spacing: 0.15em;
		color: var(--text-faint);
	}

	.summary-value {
		font-size: clamp(2rem, 9vw, 2.75rem);
		font-weight: 900;
		color: var(--text-primary);
		line-height: 1.1;
		letter-spacing: -0.03em;
	}

	/* Ver el comentario del marcado: existe para que el cajón plegado no cobre `gap`. */
	.hero-metrics-col {
		display: flex;
		flex-direction: column;
		min-width: 0;
		position: relative;
		z-index: 1;
	}

	.hero-metrics {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 0.75rem;
	}

	.metric-card {
		background: var(--bg-card);
		border: 1px solid var(--border-subtle);
		border-radius: var(--radio-l);
		padding: 0.85rem;
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
		transition:
			background 0.2s ease,
			border-color 0.2s ease;
		min-width: 0;
		/*
		 * La que se puede abrir se dibuja como `<button>`, así que aquí va su reseteo:
		 * sin él heredan el centrado y la tipografía del agente de usuario. `position` es
		 * para el chevron, que se posiciona absoluto para no meterse en la columna del
		 * rótulo.
		 */
		position: relative;
		width: 100%;
		text-align: left;
		font: inherit;
		color: inherit;
	}

	.metric-card:hover {
		background: var(--bg-card-hover);
	}

	/*
	 * El borde solo se mueve en las cajas que se pueden abrir: es la señal de que hay
	 * algo detrás. Antes `:hover` declaraba el mismo `border-color` que el reposo, o sea
	 * que no hacía nada en ninguna.
	 */
	.metric-card.interactiva {
		cursor: pointer;
	}

	.metric-card.interactiva:hover {
		border-color: var(--border-strong);
	}

	.metric-card.interactiva:focus-visible {
		outline: 2px solid var(--accent-blue);
		outline-offset: 2px;
	}

	.metric-label {
		font-size: var(--text-micro);
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: var(--text-faint);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	/*
	 * ⚠️ **El chevron va en la fila de la cifra y no en la esquina, y eso lo decidió una
	 * captura.** Estaba `position: absolute` arriba a la derecha, con un
	 * `padding-right` en el rótulo para no pisarlo — y el rótulo tiene
	 * `text-overflow: ellipsis`, así que a 1440 px «RENTABILIDAD» se dibujaba
	 * «RENTABILID…». La caja tiene ~95 px de contenido y el rótulo ya ocupa ~92, o sea
	 * que no había 19 px que quitarle: el que sí sobra está en la línea de la cifra,
	 * donde la píldora del porcentaje deja hueco a su derecha. `margin-left: auto` lo
	 * pega al borde de la línea en la que caiga.
	 */
	.metric-chevron {
		display: flex;
		margin-left: auto;
		color: var(--text-faint);
		transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
	}

	.metric-chevron svg {
		width: 16px;
		height: 16px;
	}

	.metric-chevron.abierta {
		transform: rotate(180deg);
	}

	.metric-spark {
		margin-top: 0.35rem;
		opacity: 0.9;
	}

	.metric-row {
		display: flex;
		align-items: center;
		justify-content: flex-start;
		gap: 0.4rem;
		flex-wrap: wrap;
	}

	.metric-value {
		font-size: var(--texto-base);
		font-weight: 700;
		color: var(--text-primary);
		white-space: nowrap;
	}

	.metric-badge {
		font-size: var(--texto-xs);
		font-weight: 800;
		padding: 0.1rem 0.35rem;
		border-radius: var(--radio-s);
		background: var(--bg-card-hover);
		white-space: nowrap;
	}

	.metric-card.positive .metric-value { color: var(--state-positive); }
	.metric-card.positive .metric-badge { color: var(--state-positive); background: var(--state-positive-soft); }

	.metric-card.negative .metric-value { color: var(--state-negative); }
	.metric-card.negative .metric-badge { color: var(--state-negative); background: var(--state-negative-soft); }

	.metric-card.efficiency .metric-badge.neutral {
		color: var(--text-muted);
		background: var(--bg-card-hover);
		font-weight: 600;
	}

	/*
	 * El plegado va con `grid-template-rows: 1fr → 0fr` y no con un `max-height` mágico,
	 * copiando `PanelHerramienta`: así el alto lo pone el contenido y la transición no
	 * depende de haber acertado una constante.
	 */
	.hero-cajon {
		display: grid;
		grid-template-rows: 1fr;
		transition:
			grid-template-rows 0.35s cubic-bezier(0.4, 0, 0.2, 1),
			opacity 0.25s ease;
		opacity: 1;
	}

	.hero-cajon.cerrado {
		grid-template-rows: 0fr;
		opacity: 0;
	}

	.cajon-wrapper {
		overflow: hidden;
	}

	.cajon-content {
		margin-top: 0.6rem;
		padding: 0.85rem;
		background: var(--bg-card);
		border: 1px solid var(--border-subtle);
		border-radius: var(--radio-l);
		display: flex;
		flex-direction: column;
		gap: 0.7rem;
	}

	.cajon-titulo {
		margin: 0;
		font-size: var(--text-micro);
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: var(--text-faint);
	}

	/*
	 * `auto-fit` y no un número de columnas: los bloques con capital son uno, dos o tres,
	 * y así la misma regla da tres columnas en escritorio y una fila por cartera a 390 px
	 * sin una media query que haya que mantener en paralelo. ⚠️ El mínimo es 170 px y no
	 * 200 medido: con 200 el carril de escritorio (~590 px) solo admite dos columnas y los
	 * tres bloques salían 2 + 1, con el borde inferior dentado. Con 170 caben los tres, y a
	 * 390 px siguen sin caber dos (2 × 170 + 8 > 329 de contenido), que es lo que mantiene
	 * la fila por cartera en móvil.
	 */
	.cajon-bloques {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
		gap: 0.5rem;
	}

	.cajon-bloque {
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
		padding: 0.5rem 0.65rem;
		background: var(--bg-card-hover);
		border-radius: var(--radio-m);
		min-width: 0;
	}

	.bloque-titulo {
		font-size: var(--text-micro);
		font-weight: 700;
		color: var(--text-muted);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.bloque-fila {
		display: flex;
		align-items: baseline;
		gap: 0.4rem;
		flex-wrap: wrap;
	}

	.bloque-cifra {
		font-size: var(--texto-base);
		font-weight: 700;
		color: var(--text-primary);
		white-space: nowrap;
	}

	.bloque-pct {
		font-size: var(--texto-s);
		font-weight: 700;
		color: var(--text-muted);
		white-space: nowrap;
	}

	.bloque-aportado {
		font-size: var(--texto-s);
		color: var(--text-muted);
	}

	.bloque-aportado-valor {
		color: var(--text-secondary);
		font-weight: 700;
	}

	/*
	 * El estado va en el color del texto con su signo delante, que es la única forma en
	 * la que este proyecto usa `--state-positive` / `--state-negative`: son la capa de
	 * «sube o baja», nunca el color de una entidad.
	 */
	.bloque-cifra.positive,
	.bloque-pct.positive {
		color: var(--state-positive);
	}

	.bloque-cifra.negative,
	.bloque-pct.negative {
		color: var(--state-negative);
	}

	.hero-actions {
		display: flex;
		align-items: center;
		justify-content: center;
		padding-top: 1rem;
		border-top: 1px solid var(--border-subtle);
	}

	.movil-caja.pequena {
		width: 100%;
		max-width: 19rem;
		margin-inline: auto;
	}

	.movil-pie {
		margin: 0;
		font-size: var(--texto-xs);
		color: var(--text-muted);
		text-align: center;
	}

	.asset-pills {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.4rem;
	}

	.asset-pill {
		display: flex;
		align-items: center;
		gap: 0.35rem;
		padding: 0.3rem 0.6rem;
		background: var(--bg-card-hover);
		border: 1px solid var(--border-subtle);
		border-radius: var(--radio-m);
	}

	.pill-dot {
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: var(--accent);
		/* Sin halo. El resplandor de neón alrededor de cada punto de color es lo
		   que más envejece un tablero oscuro: es el look de app cripto de 2021. */
	}

	.pill-text {
		font-size: var(--texto-xs);
		font-weight: 700;
		color: var(--text-secondary);
	}

	.capital-breakdown {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-wrap: wrap;
		gap: 0.5rem 0.8rem;
		margin-top: 0.5rem;
		font-size: var(--texto-xs);
		color: var(--text-faint);
		padding: 0.35rem 0.6rem;
		background: var(--bg-card);
		border-radius: var(--radio-m);
		width: auto;
		max-width: 100%;
		border: 1px solid var(--border-subtle);
	}

	.breakdown-item {
		display: flex;
		align-items: center;
		gap: 0.25rem;
		white-space: nowrap;
	}

	/**
	 * ⚠️ **Esto era `style="color: #fff"` en el marcado, y en tema claro dejaba las
	 * tres cifras en blanco sobre el `#ffffff` de `--bg-card`: 1,00:1 medido, es
	 * decir invisibles.** Lo reportó un usuario, no una guarda, y hay dos razones
	 * estructurales para eso, ninguna casual:
	 *
	 * 1. `scripts/contraste.mjs` solo lee los bloques `<style>`. Un color escrito en
	 *    el atributo `style=` del marcado no lo ve **por construcción** — la misma
	 *    forma que este repo ya tiene documentada para los colores que se escaparon
	 *    a JS en `CompositionBars` y `AssetCard`.
	 * 2. Las guardas en vivo (`contraste-vivo.mjs` y `e2e/tema.spec.ts`) se saltaban
	 *    todo `.privacy-blur`, y **todas** las cifras de dinero de la app lo llevan.
	 *
	 * El token correcto es `--text-primary` y no `#fff`: en oscuro vale exactamente
	 * lo mismo que había (20,34:1, la medición no se mueve) y en claro pasa a
	 * `#111118`. No es `--text-faint`, que es lo que hereda de `.capital-breakdown`,
	 * porque la cifra tiene que despegarse de su etiqueta.
	 */
	.breakdown-value {
		color: var(--text-primary);
	}

	.breakdown-divider {
		color: var(--text-faint);
		font-weight: 300;
	}

	/*
	 * Tinte de atención con los tokens que ya existen para eso (`--tint-warn` y su
	 * línea), y la tinta en `--accent-orange-ink`, que es la variante de **texto** del
	 * ámbar: `--accent-orange` es de relleno y como texto no llega a 4,5.
	 */
	.aviso-sin-precio {
		margin: 0.5rem 0 0;
		max-width: 100%;
		padding: 0.35rem 0.6rem;
		border-radius: var(--radio-m);
		background: var(--tint-warn);
		border: 1px solid var(--tint-warn-line);
		color: var(--accent-orange-ink);
		font-size: var(--text-micro);
		font-weight: 600;
		text-align: center;
	}

	.aviso-coste {
		font-weight: 800;
	}

	/*
	 * En el teléfono el resumen se queda en lo justo: lo que tiene que caber en la primera pantalla es
	 * la respuesta de debajo, y con cuatro cajas de dos en dos quedaba fuera.
	 */
	@media (max-width: 767px) {
		.hero-summary {
			gap: 0.9rem;
		}

		.metric-card,
		.metric-card:hover {
			padding: 0;
			border: 0;
			border-radius: 0;
			background: none;
		}

		.metric-value {
			font-size: var(--texto-m);
		}

		.metric-spark,
		.hero-actions {
			display: none;
		}
	}

	/* Tablet / Small Desktop */
	@media (min-width: 768px) {
		.hero-summary {
			padding: 2.5rem;
		}

		.hero-metrics {
			grid-template-columns: repeat(3, 1fr);
			gap: 1rem;
		}

		.metric-card {
			padding: 1.25rem;
		}

		.cajon-content {
			margin-top: 1rem;
			padding: 1.1rem 1.25rem;
		}
	}

	/* Large Desktop */
	@media (min-width: 1024px) {
		.hero-summary {
			/*
			 * Las cifras apiladas a la izquierda y los pesos a la derecha, a todo el alto. En una
			 * sola fila, por debajo de 1200 px las tres cajas se quedaban sin sitio y se pisaban.
			 */
			display: grid;
			grid-template-columns: minmax(0, 1fr) auto;
			/* Las dos filas de los extremos son aire: centran las cifras si la derecha es más alta. */
			grid-template-rows: 1fr auto auto 1fr;
			column-gap: 3rem;
			row-gap: 0;
			padding: 2.25rem 3.5rem;
			border-radius: var(--radio-l);
		}

		.hero-primary {
			align-items: flex-start;
			padding: 0;
			min-width: 280px;
			grid-row: 2;
		}

		.hero-metrics-col {
			grid-row: 3;
			margin-top: 1.5rem;
		}

		.summary-value {
			font-size: var(--titulo-xl);
		}

		.hero-metrics {
			display: grid;
			grid-template-columns: repeat(3, minmax(0, 1fr));
			gap: 1.5rem;
		}

		.hero-actions {
			display: flex;
			grid-area: 1 / 2 / -1;
			align-self: stretch;
			flex-direction: column;
			gap: 1.25rem;
			border-top: none;
			border-left: 1px solid var(--border-subtle);
			padding-top: 0;
			padding-left: 3rem;
			justify-content: center;
		}

		.hero-summary.con-movil {
			grid-template-columns: minmax(0, 1fr) clamp(20rem, 32vw, 27rem);
			column-gap: 2rem;
			padding-right: 1.5rem;
		}

		/* El móvil cuelga del borde de arriba de la tarjeta, que es quien corta el hilo. */
		.con-movil .hero-actions {
			align-self: stretch;
			align-items: stretch;
			justify-content: flex-start;
			gap: 0.75rem;
			margin-block: -2.25rem;
			padding-left: 1.5rem;
			padding-block: 0 1.25rem;
		}

		.asset-pills {
			flex-direction: column;
			gap: 0.6rem;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.hero-cajon,
		.metric-chevron {
			transition: none;
		}
	}
</style>
