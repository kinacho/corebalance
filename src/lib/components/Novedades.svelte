<script lang="ts">
	import { fade, scale } from 'svelte/transition';
	import { focusTrap } from '$lib/actions/focusTrap';
	import { LL } from '$lib/i18n/i18n-svelte';
	import { bloquearScroll, desbloquearScroll } from '$lib/modal-lock';
	import { CLAVE_VERSION_VISTA, DESTACADA, VERSIONES, numeroDe, tocaContarNovedades } from '$lib/novedades';
	import { portfolio } from '$lib/stores/portfolio.svelte';
	import { ui } from '$lib/stores/ui.svelte';
	import { formatCurrency } from '$lib/utils';

	/**
	 * Lo más importante de la última versión, una vez, a quien ya usaba la app.
	 *
	 * Se decide una sola vez, al cargar la cartera: si se siguiera mirando, a quien está dando de alta
	 * su primer fondo le saltaría encima.
	 */
	let abierto = $state(false);
	let decidido = false;

	$effect(() => {
		if (decidido || !portfolio.isInitialized) return;
		decidido = true;
		try {
			const vista = localStorage.getItem(CLAVE_VERSION_VISTA);
			// Quien tiene una versión anotada ya estuvo aquí. La marca del tutorial solo vale para quien
			// venía de antes de que se anotaran: con cartera propia el tutorial ya no sale solo.
			const yaEstuvo = vista !== null || !!localStorage.getItem('corebalance_tour_seen');
			if (portfolio.isDemo) {
				// Quien estrena la app por aquí verá el tutorial, y sin anotarlo ahora pasaría por veterano.
				if (!yaEstuvo) marcarVista();
				return;
			}
			const yaUsabaLaApp = portfolio.tieneActivos && yaEstuvo;
			if (tocaContarNovedades(vista, yaUsabaLaApp)) abierto = true;
			else marcarVista();
		} catch {
			// Sin almacenamiento no se puede recordar que se vio, y saldría siempre.
		}
	});

	$effect(() => {
		if (!abierto) return;
		bloquearScroll();
		return desbloquearScroll;
	});

	function marcarVista() {
		localStorage.setItem(CLAVE_VERSION_VISTA, numeroDe(VERSIONES[0]));
	}

	// Se da por visto al cerrarlo y no al abrirlo: una recarga a mitad no cuenta.
	function cerrar() {
		abierto = false;
		marcarVista();
	}

	function verTodo() {
		cerrar();
		ui.showChangelog = true;
	}
</script>

<svelte:window onkeydown={(e) => abierto && e.key === 'Escape' && cerrar()} />

{#if abierto}
	<div class="fondo" transition:fade={{ duration: 150 }}>
		<button class="fuera" onclick={cerrar} aria-hidden="true" tabindex="-1"></button>
		<div
			class="novedades"
			role="dialog"
			aria-modal="true"
			aria-labelledby="novedades-titular"
			use:focusTrap
			in:scale={{ start: 0.97, duration: 200 }}
		>
			<div class="cuerpo">
				<p class="version">{$LL.novedades.rotulo({ version: numeroDe(DESTACADA).replace(/\.0$/, '') })}</p>
				<h2 id="novedades-titular">{$LL.novedades.titular()}</h2>

				<!-- La respuesta tal y como sale en el panel, con dos fondos de ejemplo. -->
				<figure class="muestra">
					<span class="muestra-rotulo">{$LL.mes.rotulo()}</span>
					<span class="muestra-frase">
						{$LL.mes.traspasa({
							importe: formatCurrency(1200, 'EUR', 0),
							origen: $LL.novedades.fondo_a(),
							destino: $LL.novedades.fondo_b()
						})}
					</span>
				</figure>

				<ul>
					{#each Object.values($LL.novedades.puntos) as punto, i (i)}
						<li>
							<strong>{punto.titulo()}</strong>
							<span>{punto.texto()}</span>
						</li>
					{/each}
				</ul>
			</div>

			<footer>
				<button class="seguir" onclick={cerrar}>{$LL.novedades.seguir()}</button>
				<button class="todo" onclick={verTodo}>{$LL.novedades.ver_todo()}</button>
			</footer>
		</div>
	</div>
{/if}

<style>
	.fondo {
		position: fixed;
		inset: 0;
		z-index: 2000;
		display: grid;
		place-items: center;
		padding: 1rem;
		background: var(--bg-scrim);
	}

	.fuera {
		position: absolute;
		inset: 0;
		border: 0;
		background: none;
		cursor: default;
	}

	.novedades {
		position: relative;
		display: flex;
		flex-direction: column;
		width: 100%;
		max-width: 34rem;
		max-height: calc(100dvh - 2rem);
		overflow: hidden;
		background: var(--bg-overlay);
		border: 1px solid var(--border-strong);
		border-radius: var(--radio-l);
		box-shadow: var(--card-shadow);
	}

	/* Si no cabe, se desplaza el texto y el botón sigue a la vista. */
	.cuerpo {
		min-height: 0;
		overflow-y: auto;
		padding: 2rem 2rem 1.25rem;
	}

	.version {
		margin: 0 0 0.35rem;
		font-size: var(--texto-s);
		font-weight: 600;
		color: var(--text-muted);
	}

	h2 {
		margin: 0;
		font-family: var(--fuente-titular);
		font-size: var(--titulo-l);
		font-stretch: 75%;
		font-weight: 700;
		line-height: 1;
		letter-spacing: -0.02em;
		text-wrap: balance;
		color: var(--text-primary);
	}

	.muestra {
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
		margin: 1.25rem 0 1.5rem;
		padding: 1rem 1.15rem 1.1rem;
		border-radius: var(--radio-m);
		background: var(--papel);
	}

	.muestra-rotulo {
		font-size: var(--texto-xs);
		font-weight: 600;
		background: var(--papel);
		color: var(--tinta-suave);
	}

	.muestra-frase {
		font-family: var(--fuente-titular);
		font-size: var(--titulo-s);
		font-stretch: 75%;
		font-weight: 700;
		line-height: 1.1;
		letter-spacing: -0.02em;
		text-wrap: balance;
		background: var(--papel);
		color: var(--tinta);
	}

	ul {
		display: grid;
		gap: 1rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		display: grid;
		gap: 0.15rem;
	}

	li strong {
		font-size: var(--texto-m);
		color: var(--text-primary);
	}

	li span {
		font-size: var(--texto-s);
		line-height: 1.5;
		color: var(--text-secondary);
	}

	footer {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 1rem;
		padding: 1rem 2rem;
		border-top: 1px solid var(--border-subtle);
	}

	footer button {
		min-height: 2.75rem;
		border-radius: var(--radio-full);
		font: inherit;
		font-size: var(--texto-m);
		font-weight: 700;
		cursor: pointer;
	}

	.seguir {
		padding: 0 1.4rem;
		border: 0;
		background: var(--accent-blue);
		color: var(--text-on-accent);
	}

	.todo {
		padding: 0 0.5rem;
		border: 0;
		background: none;
		color: var(--text-secondary);
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}

	@media (max-width: 640px) {
		h2 {
			font-size: var(--titulo-m);
		}

		.cuerpo {
			padding: 1.5rem 1.25rem 1rem;
		}

		footer {
			padding: 0.85rem 1.25rem;
		}
	}
</style>
