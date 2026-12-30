<script lang="ts">
	import { untrack } from 'svelte';
	import { portfolio } from '$lib/stores/portfolio.svelte';
	import { explicarImpedimento } from '$lib/impedimento';
	import { ui } from '$lib/stores/ui.svelte';
	import { descriptiveAssetLabel } from '$lib/asset-label';
	import { filaAMedias, filaCompleta, precioSospechoso } from '$lib/aportacion-libro';
	import { formatCurrency, simboloDivisa } from '$lib/utils';
	import { LL } from '$lib/i18n/i18n-svelte';
	import type { Asset } from '$lib/types';

	/**
	 * Confirmar la aportación antes de escribirla en el libro.
	 *
	 * ⚠️ **Se escribe lo que hay en las casillas y no lo que se sugirió.** El valor liquidativo de una
	 * orden sale días después, así que las participaciones que propone la app son una estimación con
	 * el precio de hoy; las buenas las da el banco.
	 */
	interface Props {
		sugerencias: { asset: Asset; importe: number; participaciones: number }[];
		onCerrar: () => void;
	}
	let { sugerencias, onCerrar }: Props = $props();

	const redondear = (valor: number, decimales: number) => Number(valor.toFixed(decimales));

	/*
	 * Una sola lectura al abrir. Los precios se sondean cada 30 s y las sugerencias se recalculan con
	 * ellos: seguirlas borraría lo que se está tecleando.
	 */
	let filas = $state(
		untrack(() =>
			sugerencias.map((s) => ({
				asset: s.asset,
				importe: redondear(s.importe, 2) as number | null,
				participaciones: redondear(s.participaciones, 3) as number | null,
				tocadas: false
			}))
		)
	);

	const hoy = new Date();
	const aISO = (d: Date) =>
		`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
	let dia = $state(aISO(hoy));

	const aFila = (f: (typeof filas)[number]) => ({
		ticker: f.asset.ticker,
		importe: f.importe ?? 0,
		participaciones: f.participaciones ?? 0
	});
	/** El precio de hoy en la divisa en la que se mira la cartera. */
	const precioDeHoy = (ticker: string) => {
		const p = portfolio.pricesWithFx[ticker];
		return p ? p.price * (p.fxRate ?? 1) : 0;
	};

	const total = $derived(filas.reduce((s, f) => s + (filaCompleta(aFila(f)) ? (f.importe ?? 0) : 0), 0));
	const fechaValida = $derived(/^\d{4}-\d{2}-\d{2}$/.test(dia) && dia <= aISO(hoy));
	const lista = $derived(total > 0 && fechaValida && !filas.some((f) => filaAMedias(aFila(f))));
	const pasanALibro = $derived(filas.some((f) => !portfolio.holdings[f.asset.ticker]?.useLedger));

	/** Cambiar el importe arrastra las participaciones, salvo que ya se hayan escrito a mano. */
	function alCambiarImporte(fila: (typeof filas)[number]) {
		const precio = precioDeHoy(fila.asset.ticker);
		if (!fila.tocadas && precio > 0) fila.participaciones = redondear((fila.importe ?? 0) / precio, 3);
	}

	function nombreDe(ticker: string) {
		const fila = filas.find((f) => f.asset.ticker === ticker);
		return fila ? descriptiveAssetLabel(fila.asset) : ticker;
	}

	function confirmar(e: SubmitEvent) {
		e.preventDefault();
		if (!lista) return;
		const [a, m, d] = dia.split('-').map(Number);
		const impedimento = portfolio.apuntarAportacion(filas.map(aFila), new Date(a, m - 1, d).getTime());
		if (impedimento) {
			ui.addToast(explicarImpedimento($LL, impedimento, nombreDe), 'error');
			return;
		}
		// Se cierra en el mismo gesto: una segunda pulsación ya no encuentra el botón.
		onCerrar();
		ui.addToast($LL.aportacion.hecho(), 'success');
		ui.hapticFeedback('medium');
	}
</script>

<form class="apuntar" onsubmit={confirmar} novalidate>
	<p class="explica">{$LL.aportacion.explica()}</p>

	{#each filas as fila (fila.asset.ticker)}
		{@const sospechoso = precioSospechoso(aFila(fila), precioDeHoy(fila.asset.ticker))}
		<fieldset class="fila">
			<legend>{descriptiveAssetLabel(fila.asset)}</legend>
			<label>
				<span>{$LL.aportacion.importe({ divisa: simboloDivisa(ui.baseCurrency) })}</span>
				<input type="number" min="0" step="any" inputmode="decimal" bind:value={fila.importe} oninput={() => alCambiarImporte(fila)} />
			</label>
			<label>
				<span>{$LL.aportacion.participaciones()}</span>
				<input type="number" min="0" step="any" inputmode="decimal" bind:value={fila.participaciones} oninput={() => (fila.tocadas = true)} />
			</label>
			{#if sospechoso !== null}
				<p class="aviso">
					{$LL.aportacion.precio_raro({
						pagado: formatCurrency(sospechoso, ui.baseCurrency),
						hoy: formatCurrency(precioDeHoy(fila.asset.ticker), ui.baseCurrency)
					})}
				</p>
			{:else if filaAMedias(aFila(fila))}
				<p class="aviso">{$LL.aportacion.fila_a_medias()}</p>
			{/if}
		</fieldset>
	{/each}

	<label class="fecha">
		<span>{$LL.aportacion.fecha()}</span>
		<input type="date" max={aISO(hoy)} bind:value={dia} />
	</label>

	{#if pasanALibro}<p class="explica">{$LL.aportacion.pasa_a_libro()}</p>{/if}

	<div class="botones">
		<button type="submit" class="confirmar" disabled={!lista}>
			{$LL.aportacion.confirmar()} <span class="privacy-blur">{formatCurrency(total, ui.baseCurrency)}</span>
		</button>
		<button type="button" class="cancelar" onclick={onCerrar}>{$LL.common.cancel()}</button>
	</div>
</form>

<style>
	.apuntar {
		display: flex;
		flex-direction: column;
		gap: 1rem;
		padding-top: 1rem;
		border-top: 2px solid var(--text-primary);
	}

	.explica {
		margin: 0;
		font-size: var(--texto-s);
		line-height: 1.5;
		color: var(--text-muted);
	}

	.fila {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0.5rem 0.75rem;
		margin: 0;
		padding: 0;
		border: 0;
	}

	legend {
		grid-column: 1 / -1;
		margin-bottom: 0.4rem;
		padding: 0;
		font-size: var(--texto-m);
		font-weight: 600;
		color: var(--text-primary);
	}

	label {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		font-size: var(--texto-s);
		color: var(--text-muted);
	}

	input {
		min-width: 0;
		min-height: 2.75rem;
		padding: 0 0.75rem;
		border: 1px solid var(--border-strong);
		border-radius: var(--radio-m);
		background: var(--bg-card);
		color: var(--text-primary);
		font: inherit;
		font-size: var(--texto-base);
		font-variant-numeric: tabular-nums;
	}

	input[type='number'] {
		appearance: textfield;
	}

	input::-webkit-inner-spin-button {
		appearance: none;
	}

	input:focus-visible {
		outline: 2px solid var(--accent-blue);
		outline-offset: 1px;
	}

	.fecha {
		max-width: 12rem;
	}

	.aviso {
		grid-column: 1 / -1;
		margin: 0;
		font-size: var(--texto-s);
		line-height: 1.45;
		color: var(--accent-orange-ink);
	}

	.botones {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	.botones button {
		min-height: 2.75rem;
		padding: 0 1.1rem;
		border-radius: var(--radio-full);
		font: inherit;
		font-size: var(--texto-m);
		font-weight: 700;
		cursor: pointer;
	}

	.confirmar {
		border: 0;
		background: var(--accent-blue);
		color: var(--text-on-accent);
	}

	.confirmar:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	.cancelar {
		border: 1px solid var(--border-strong);
		background: none;
		color: var(--text-primary);
	}

	.cancelar:hover {
		background: var(--bg-card-hover);
	}
</style>
