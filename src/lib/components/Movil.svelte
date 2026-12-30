<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { Spring, prefersReducedMotion } from 'svelte/motion';
	import { componer, inclinaciones, montar, radios, silueta, type PiezaDelMovil } from '$lib/movil';

	/**
	 * El móvil dibujado. La física está en `$lib/movil`; esto la mueve con un muelle, que es
	 * lo que hace un móvil de verdad: se pasa un poco, vuelve y se para.
	 *
	 * ⚠️ No importa nada del store ni del dashboard: lo usan la portada, que se
	 * prerenderiza, y la cabecera de la app.
	 *
	 * Si cambian las piezas (no su peso, sino cuáles son) hay que volver a montarlo con un
	 * `{#key}`: el muelle guarda una posición por barra.
	 */
	interface Pieza extends PiezaDelMovil {
		/** Con saltos de línea si ocupa más de un renglón. */
		nombre: string;
		color: string;
		/** Lo que se escribe debajo. */
		cifra: string;
	}

	interface Props {
		piezas: Pieza[];
		/** Lo que oye quien no lo ve. Vacío si al lado ya está dicho con palabras. */
		descripcion?: string;
		/** Escribe también el nombre, no solo la cifra. */
		conNombres?: boolean;
		/** Da un empujón al aparecer. */
		saludar?: boolean;
	}

	let { piezas, descripcion = '', conNombres = true, saludar = false }: Props = $props();

	const montaje = untrack(() =>
		montar(
			piezas,
			conNombres ? Math.max(1, ...piezas.map((p) => p.nombre.split('\n').length)) : 0
		)
	);
	const formas = montaje?.piezas.map((_, i) => silueta(i)) ?? [];

	/** Las piezas de ahora, en el orden en que quedaron colgadas. */
	const vivas = $derived(
		(montaje?.piezas ?? []).map((m) => piezas.find((p) => p.clave === m.clave) ?? { ...m, nombre: '', color: 'transparent', cifra: '' })
	);
	const destino = $derived([...inclinaciones(vivas), ...radios(vivas)]);
	const muelle = new Spring(
		untrack(() => destino),
		{ stiffness: 0.045, damping: 0.22, precision: 0.02 }
	);

	$effect(() => {
		muelle.set(destino, { instant: prefersReducedMotion.current });
	});

	const barrasQueHay = $derived(vivas.length - 1);
	const dibujo = $derived(
		montaje
			? componer(
					vivas,
					montaje.hilos,
					muelle.current.slice(0, barrasQueHay),
					muelle.current.slice(barrasQueHay)
				)
			: null
	);

	/** Un toque a la barra de la que cuelga una pieza. Solo es gracia: vuelve a su sitio. */
	function empujar(i: number, grados = 3) {
		if (prefersReducedMotion.current) return;
		const barra = Math.min(i, barrasQueHay - 1);
		muelle.target = destino.map((v, k) => (k === barra ? v + grados : v));
		setTimeout(() => (muelle.target = destino), 140);
	}

	onMount(() => {
		if (saludar) empujar(0, 7);
	});
</script>

{#if montaje && dibujo}
	<div class="marco">
	<svg
		class="movil"
		viewBox="{montaje.caja.x} {montaje.caja.y} {montaje.caja.ancho} {montaje.caja.alto}"
		role={descripcion ? 'img' : undefined}
		aria-label={descripcion || undefined}
		aria-hidden={descripcion ? undefined : 'true'}
	>
		<!-- El hilo del que cuelga todo sigue hacia arriba, más allá del dibujo. -->
		<path class="hilo" d="M0 -900V{dibujo.barras[0].pivote.y}" />

		{#each dibujo.barras as barra, i (i)}
			{#if i > 0}
				{@const antes = dibujo.barras[i - 1]}
				{@const gancho =
					Math.abs(antes.izquierda.x - barra.pivote.x) < Math.abs(antes.derecha.x - barra.pivote.x)
						? antes.izquierda
						: antes.derecha}
				<path class="hilo" d="M{gancho.x} {gancho.y}L{barra.pivote.x} {barra.pivote.y}" />
			{/if}
			<path
				class="barra"
				d="M{barra.izquierda.x} {barra.izquierda.y}L{barra.derecha.x} {barra.derecha.y}"
			/>
		{/each}

		{#each dibujo.piezas as pieza, i (pieza.clave)}
			<!-- svelte-ignore a11y_no_static_element_interactions -->
			<g onpointerenter={() => empujar(i)}>
				<path
					class="hilo"
					d="M{pieza.gancho.x} {pieza.gancho.y}V{pieza.y - formas[i].arriba * pieza.radio}"
				/>
				<path
					d={formas[i].d}
					fill={vivas[i].color}
					transform="translate({pieza.x} {pieza.y}) scale({pieza.radio})"
				/>
				<text class="cifra-pieza" x={pieza.x} y={pieza.y + pieza.radio * formas[i].abajo + 26}>
					{vivas[i].cifra}
				</text>
				{#if conNombres}
					{#each vivas[i].nombre.split('\n') as renglon, j (j)}
						<text
							class="nombre-pieza"
							x={pieza.x}
							y={pieza.y + pieza.radio * formas[i].abajo + 46 + 18 * j}>{renglon}</text
						>
					{/each}
				{:else if vivas[i].nombre}
					<title>{vivas[i].nombre.replace('\n', ' ')}</title>
				{/if}
			</g>
		{/each}
	</svg>
	</div>
{/if}

<style>
	.marco {
		container-type: inline-size;
	}

	.movil {
		display: block;
		width: 100%;
		height: auto;
		overflow: visible;
	}

	.hilo,
	.barra {
		fill: none;
		stroke: var(--movil-tinta, var(--text-primary));
		stroke-width: 1.2;
	}

	.barra {
		stroke-width: 3;
		stroke-linecap: round;
	}

	text {
		text-anchor: middle;
		fill: var(--text-primary);
		font-variant-numeric: tabular-nums;
	}

	.cifra-pieza {
		font-family: var(--fuente-titular);
		font-stretch: 75%;
		font-size: 20px;
		font-weight: 700;
	}

	.nombre-pieza {
		font-size: 12.5px;
		font-weight: 600;
		fill: var(--text-secondary);
	}

	/* El dibujo encoge con su caja y la letra con él: en una estrecha se escribe más grande. */
	@container (max-width: 420px) {
		.cifra-pieza {
			font-size: 23px;
		}

		.nombre-pieza {
			font-size: 17px;
		}
	}
</style>
