<script lang="ts">
	/**
	 * El ejemplo trabajado y el procedimiento.
	 *
	 * ⚠️ **Existe por el efecto del ejemplo resuelto**: para quien está aprendiendo, ver un
	 * caso hecho con números enseña más que intentar resolverlo solo. Un procedimiento en
	 * prosa —«primero contrata, luego traspasa, y ojo con el orden»— obliga al lector a
	 * reconstruir la secuencia mientras la lee; aquí la secuencia **es** la forma.
	 *
	 * `aviso` es el paso que la gente se salta, y es lo más valioso de la pieza: marca
	 * dónde se rompe el procedimiento en la vida real, no dónde es complicado.
	 */
	interface Paso {
		titulo: string;
		detalle: string;
		/** El error habitual en este paso concreto. Se pinta en ámbar bajo el detalle. */
		aviso?: string;
	}

	interface Props {
		pasos: Paso[];
		/** Qué procedimiento es. Opcional: a veces el h2 de arriba ya lo dice. */
		titulo?: string;
	}

	let { pasos, titulo }: Props = $props();
</script>

<div class="pasos">
	{#if titulo}<p class="titulo">{titulo}</p>{/if}

	<ol>
		{#each pasos as p, i (p.titulo)}
			<li>
				<span class="numero" aria-hidden="true">{i + 1}</span>
				<div class="cuerpo">
					<p class="paso-titulo">{p.titulo}</p>
					<p class="detalle">{p.detalle}</p>
					{#if p.aviso}<p class="aviso">{p.aviso}</p>{/if}
				</div>
			</li>
		{/each}
	</ol>
</div>

<style>
	.pasos {
		margin: 2rem 0;
	}
	.titulo {
		margin: 0 0 1rem;
		font-size: var(--texto-s);
		font-weight: 700;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--text-muted);
	}
	ol {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	li {
		position: relative;
		display: flex;
		gap: 0.9rem;
		padding-bottom: 1.4rem;
	}
	/*
	 * El raíl. Se dibuja desde el número hacia abajo y el último paso no lo lleva, para
	 * que la secuencia tenga final visible en vez de desvanecerse.
	 */
	li:not(:last-child)::before {
		content: '';
		position: absolute;
		left: 13px;
		top: 28px;
		bottom: 0;
		width: 1px;
		/* ⚠️ Era blanco al 12 %: sobre el fondo claro no existía, y con él se perdía
		   justo lo que el comentario de arriba dice que hace el raíl —dar secuencia—,
		   dejando los pasos como una lista suelta. */
		background: var(--border-subtle);
	}
	.numero {
		flex-shrink: 0;
		display: grid;
		place-items: center;
		width: 27px;
		height: 27px;
		border-radius: 50%;
		/* Mismo par que `Comprueba`: es el mismo azul y el mismo problema de alfa. */
		border: 1px solid var(--tint-info-line);
		background: var(--tint-info);
		color: var(--accent-blue-ink);
		font-size: var(--texto-s);
		font-weight: 800;
		font-variant-numeric: tabular-nums;
	}
	.cuerpo {
		padding-top: 0.15rem;
	}
	.paso-titulo {
		margin: 0 0 0.25rem;
		font-size: var(--texto-base);
		font-weight: 700;
		line-height: 1.4;
		color: var(--text-primary);
	}
	.detalle {
		margin: 0;
		font-size: var(--texto-m);
		line-height: 1.6;
		color: var(--text-muted);
	}
	.aviso {
		margin: 0.5rem 0 0;
		padding-left: 0.7rem;
		/*
		 * ⚠️ **Token sólido, no `--tint-warn-line`**, aunque sea el ámbar de al lado.
		 * Esto es un objeto gráfico de 2 px marcando «el paso que la gente se salta»,
		 * o sea lo más valioso de la pieza, y le toca el 3:1 de WCAG 1.4.11 — que es
		 * justo lo que garantiza el token de **marca**. La línea del tinte va a 0,22 en
		 * oscuro, bastante más floja que el 0,5 literal que había: habría sido arreglar
		 * el tema claro estropeando el oscuro.
		 */
		border-left: 2px solid var(--accent-orange);
		font-size: var(--texto-m);
		line-height: 1.55;
		color: var(--text-muted);
	}
</style>
