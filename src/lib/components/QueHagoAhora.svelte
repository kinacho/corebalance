<script lang="ts">
	import { hayCuentas } from '$lib/respuesta-del-mes';
	import { portfolio } from '$lib/stores/portfolio.svelte';
	import { ui } from '$lib/stores/ui.svelte';
	import { formatCurrency, formatNumber } from '$lib/utils';
	import { descriptiveAssetLabel } from '$lib/asset-label';
	import { citaMensual, diaDeRevision } from '$lib/calendario';
	import { descargar } from '$lib/descargar';
	import { LL, locale } from '$lib/i18n/i18n-svelte';
	import RebalancePanel from './RebalancePanel.svelte';
	import TaxAwareRebalance from './TaxAwareRebalance.svelte';

	/**
	 * **Qué hago ahora**: la respuesta del mes y, debajo, los dos caminos lado a lado.
	 *
	 * Eran dos paneles plegados al final de una columna, y la respuesta a la única pregunta que trae
	 * aquí a la gente quedaba dos pantallas más abajo, detrás de un «0,00 €». Qué se dice lo decide
	 * `respuesta-del-mes.ts`; aquí solo se escribe.
	 */
	const respuesta = $derived(portfolio.respuestaDelMes);
	const nombre = (asset: { name?: string; ticker: string }) => descriptiveAssetLabel(asset);
	/** Sin céntimos: en un titular estorban, y el detalle de abajo los lleva. */
	const enEuros = (valor: number) => formatCurrency(valor, 'EUR', 0);
	const enBase = (valor: number) => formatCurrency(valor, ui.baseCurrency, 0);
	const puntos = (pp: number) => formatNumber(Math.abs(pp), 1);

	/** Los importes se difuminan en modo privado, así que la frase se parte por donde van. */
	const HUECO = '\u0001';
	const trozos = (frase: string, importes: string[]) => {
		const partes = frase.split(HUECO);
		return partes.map((texto, i) => ({ texto, importe: i < partes.length - 1 ? importes[i] : null }));
	};

	const mes = (desplazamiento: number) => {
		const hoy = new Date();
		const nombreDelMes = new Date(hoy.getFullYear(), hoy.getMonth() + desplazamiento, 1).toLocaleDateString(
			$locale === 'es' ? 'es-ES' : 'en-US',
			{ month: 'long' }
		);
		return nombreDelMes.charAt(0).toUpperCase() + nombreDelMes.slice(1);
	};

	const titular = $derived.by(() => {
		const r = respuesta;
		const t = $LL.mes;
		switch (r.tipo) {
			case 'sin-activos':
				return trozos(t.sin_activos(), []);
			case 'sin-participaciones':
				return trozos(t.sin_participaciones(), []);
			case 'sin-precios':
				return trozos(t.sin_precios(), []);
			case 'falta-precio':
				return trozos(t.falta_precio({ nombre: r.activos.map(nombre).join(', ') }), []);
			case 'sin-objetivos':
				return trozos(t.sin_objetivos(), []);
			case 'objetivos-no-suman':
				return trozos(t.objetivos_no_suman({ suma: $LL.dashboard.percent(r.suma) }), []);
			case 'traspasa': {
				const [unico] = r.movimientos;
				return r.movimientos.length === 1
					? trozos(
							(unico.kind === 'efectivo' ? t.invierte : t.traspasa)({
								importe: HUECO,
								origen: nombre(unico.from),
								destino: nombre(unico.to)
							}),
							[enEuros(r.importe)]
						)
					: trozos(t.mueve_varios({ importe: HUECO, n: r.movimientos.length }), [enEuros(r.importe)]);
			}
			case 'aporta': {
				const [a, b] = r.compras;
				if (r.compras.length === 1)
					return trozos(t.aporta_uno({ importe: HUECO, destino: nombre(a.asset) }), [enBase(a.importe)]);
				if (r.compras.length === 2)
					return trozos(
						t.aporta_dos({ i1: HUECO, n1: nombre(a.asset), i2: HUECO, n2: nombre(b.asset) }),
						[enBase(a.importe), enBase(b.importe)]
					);
				return trozos(t.aporta_varios({ importe: HUECO, n: r.compras.length }), [enBase(r.importe)]);
			}
			case 'hecho':
				return trozos(t.hecho({ mes: mes(0) }), []);
			case 'vende':
				return trozos(t.vende({ importe: HUECO }), [enEuros(r.importe)]);
			case 'fuera':
				return trozos(t.fuera({ nombre: nombre(r.peor.asset), pp: puntos(r.peor.pp) }), []);
			case 'en-su-sitio':
				return trozos(t.en_su_sitio(), []);
		}
	});

	const porque = $derived.by(() => {
		const r = respuesta;
		const t = $LL.mes;
		const enMeses = (meses: number | null) =>
			meses === null ? t.no_llega() : meses === 0 ? t.al_dia() : t.en_meses({ meses });
		switch (r.tipo) {
			case 'sin-activos':
				return trozos(t.sin_activos_porque(), []);
			case 'sin-participaciones':
				return trozos(t.sin_participaciones_porque(), []);
			case 'falta-precio':
				return trozos(t.falta_precio_porque(), []);
			case 'sin-objetivos':
				return trozos(t.sin_objetivos_porque(), []);
			case 'objetivos-no-suman':
				return trozos(t.objetivos_no_suman_porque(), []);
			case 'traspasa':
				return trozos(
					(r.peor.pp > 0 ? t.traspasa_porque_mas : t.traspasa_porque_menos)({
						nombre: nombre(r.peor.asset),
						pp: puntos(r.peor.pp)
					}),
					[]
				);
			case 'aporta':
				return trozos(r.enBanda ? t.aporta_en_banda() : enMeses(r.meses), []);
			case 'hecho':
				return trozos(
					`${t.hecho_porque({ importe: HUECO, siguiente: $locale === 'es' ? mes(1).toLowerCase() : mes(1) })}${r.enBanda ? '' : ` ${enMeses(r.meses)}`}`,
					[enEuros(r.aportado)]
				);
			case 'vende':
				return r.impuesto === null
					? trozos(t.vende_porque_desconocido(), [])
					: trozos(t.vende_porque({ impuesto: HUECO }), [enEuros(r.impuesto)]);
			case 'fuera':
				return trozos(t.fuera_porque(), []);
			case 'en-su-sitio':
				if (Math.abs(r.peor.pp) < 0.05) return trozos(t.clavada(), []);
				return trozos(t.en_su_sitio_porque({ nombre: nombre(r.peor.asset), pp: puntos(r.peor.pp) }), []);
			default:
				return [];
		}
	});

	/** Lo que se arregla en el panel de gestión lleva su botón. */
	const accion = $derived.by(() => {
		switch (respuesta.tipo) {
			case 'sin-activos':
				return $LL.mes.accion_anadir();
			case 'sin-participaciones':
				return $LL.mes.accion_participaciones();
			case 'sin-objetivos':
				return $LL.mes.accion_objetivos();
			case 'objetivos-no-suman':
				return $LL.mes.accion_ajustar();
			default:
				return null;
		}
	});

	/** Sin estos datos no hay cuentas que enseñar debajo. */
	const hayCaminos = $derived(hayCuentas(respuesta));
	/** Con unos objetivos que no suman 100, los traspasos corregirían desviaciones que no existen. */
	const hayMovimientos = $derived(
		portfolio.taxAwareRebalance.hasAnythingToDo && respuesta.tipo !== 'objetivos-no-suman'
	);
	/** Dentro de la banda mover dinero es manía, no necesidad: se ofrece, pero plegado. */
	const enBanda = $derived(
		respuesta.tipo === 'en-su-sitio' || ('enBanda' in respuesta && respuesta.enBanda)
	);

	/** Sin nada que hacer este mes, lo único que queda es acordarse del siguiente. */
	const nadaPendiente = $derived(respuesta.tipo === 'hecho' || respuesta.tipo === 'en-su-sitio');

	function ponerEnElCalendario() {
		const hoy = new Date();
		const textos = { titulo: $LL.mes.cita_titulo(), detalle: $LL.mes.cita_detalle() };
		descargar('corebalance-cada-mes.ics', citaMensual(hoy, textos), 'text/calendar');
		ui.addToast($LL.mes.cita_descargada({ dia: diaDeRevision(hoy) }), 'success');
	}

	function abrirGestion() {
		window.dispatchEvent(new CustomEvent('tour-step', { detail: { target: 'manage' } }));
	}
</script>

{#snippet frase(partes: { texto: string; importe: string | null }[])}
	{#each partes as { texto, importe }}{texto}{#if importe !== null}<span class="importe privacy-blur">{importe}</span
			>{/if}{/each}
{/snippet}

<section id="tour-que-hago" class="que-hago" aria-labelledby="respuesta-del-mes">
	<header class="respuesta" data-respuesta={respuesta.tipo}>
		<p class="rotulo">{$LL.mes.rotulo()}</p>
		<h2 id="respuesta-del-mes" class="titular">{@render frase(titular)}</h2>
		{#if porque.length > 0}<p class="porque">{@render frase(porque)}</p>{/if}
		{#if accion}
			<button class="accion" onclick={abrirGestion}>{accion}</button>
		{:else if nadaPendiente}
			<button class="accion" onclick={ponerEnElCalendario}>{$LL.mes.accion_calendario()}</button>
		{/if}
	</header>

	{#if hayCaminos}
		<div class="caminos" class:dos={hayMovimientos && !enBanda}>
			<!-- El camino que se recomienda va primero. No depende de la aportación, así que teclearla
			     no puede cambiar el orden y llevarse el foco del campo. -->
			{#if respuesta.tipo === 'traspasa'}
				<TaxAwareRebalance />
				<RebalancePanel />
			{:else}
				<RebalancePanel />
				{#if hayMovimientos && !enBanda}<TaxAwareRebalance />{/if}
			{/if}
		</div>
		{#if hayMovimientos && enBanda}
			<details class="cuadrar">
				<summary>{$LL.mes.cuadrar()}</summary>
				<TaxAwareRebalance />
			</details>
		{:else if hayMovimientos}
			<p class="uno-u-otro">{$LL.mes.uno_u_otro()}</p>
		{/if}
	{/if}
</section>

<style>
	.que-hago {
		border: 1px solid var(--border-subtle);
		border-radius: var(--radio-l);
		background: var(--bg-card);
		overflow: hidden;
	}

	/* La única superficie invertida de la app: lo primero que se lee. */
	.respuesta {
		padding: 1.5rem 1.25rem;
		background: var(--papel);
		color: var(--tinta);
		/* Donde la deja el tutorial: debajo de la cabecera. */
		scroll-margin-top: calc(6rem + var(--alto-cinta, 0px));
	}

	/* El fondo se repite para que `a11y:contrast` pueda medir el par: mira regla a regla. */
	.rotulo,
	.porque {
		background: var(--papel);
		color: var(--tinta-suave);
	}

	.rotulo {
		margin: 0 0 0.5rem;
		font-size: var(--texto-s);
		font-weight: 700;
	}

	.titular {
		margin: 0;
		max-width: 30ch;
		font-family: var(--fuente-titular);
		font-size: clamp(2rem, 8.2vw, 3.2rem);
		font-stretch: 75%;
		font-weight: 700;
		line-height: 1.02;
		letter-spacing: -0.02em;
		text-wrap: balance;
	}

	.importe {
		white-space: nowrap;
		font-variant-numeric: tabular-nums;
	}

	.porque {
		margin: 0.75rem 0 0;
		max-width: 60ch;
		font-size: var(--texto-base);
		line-height: 1.5;
	}

	.accion {
		margin-top: 1.25rem;
		padding: 0.75rem 1.25rem;
		border: 0;
		border-radius: var(--radio-full);
		background: var(--tinta);
		color: var(--papel);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}

	.accion:focus-visible {
		outline: 3px solid var(--accent-blue);
		outline-offset: 2px;
	}

	.caminos {
		display: grid;
	}

	.que-hago :global(.camino) {
		display: flex;
		flex-direction: column;
		gap: 1rem;
		min-width: 0;
		padding: 1.25rem;
		border-top: 1px solid var(--border-subtle);
	}

	.que-hago :global(.camino-titulo) {
		margin: 0;
		font-family: var(--fuente-titular);
		font-size: var(--titulo-s);
		font-stretch: 75%;
		font-weight: 700;
		line-height: 1.1;
		letter-spacing: -0.02em;
		color: var(--text-primary);
	}

	.uno-u-otro,
	.cuadrar summary {
		margin: 0;
		padding: 0.9rem 1.25rem;
		border-top: 1px solid var(--border-subtle);
		font-size: var(--texto-s);
		line-height: 1.5;
		color: var(--text-muted);
	}

	.cuadrar summary {
		cursor: pointer;
	}

	@media (min-width: 900px) {
		.respuesta {
			padding: 2rem 2.25rem;
		}

		.que-hago :global(.camino) {
			padding: 1.5rem 2.25rem;
		}

		.uno-u-otro,
		.cuadrar summary {
			padding: 0.9rem 2.25rem;
		}

		.caminos.dos {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}

		.caminos.dos > :global(* + *) {
			border-left: 1px solid var(--border-subtle);
		}
	}
</style>
