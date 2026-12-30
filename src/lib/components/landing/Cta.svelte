<script lang="ts">
	import { portfolio } from '$lib/stores/portfolio.svelte';
	import { goto } from '$app/navigation';
	import { LL } from '$lib/i18n/i18n-svelte';
	import Movil from '$lib/components/Movil.svelte';

	let { onStart = () => {} } = $props();

	/** El mismo móvil del principio, ya en equilibrio. */
	const piezas = [
		{ clave: 'a', nombre: '', cifra: '', peso: 70, objetivo: 70, color: 'var(--bloque-tinta)' },
		{ clave: 'b', nombre: '', cifra: '', peso: 20, objetivo: 20, color: 'var(--bloque-negro)' },
		{ clave: 'c', nombre: '', cifra: '', peso: 10, objetivo: 10, color: 'var(--bloque-tinta)' }
	];
</script>

<section class="cierre">
	<div class="dentro">
		<div>
			<h2>{$LL.cta.title()}</h2>
			<div class="botones">
				<button class="principal se-invierte" onclick={() => onStart()} aria-label={$LL.nav.aria_start_free()}>
					{$LL.landing.cta_primary()}
				</button>
				<button
					class="ejemplo se-invierte"
					onclick={() => {
						portfolio.loadDemoData();
						goto('/dashboard');
					}}
				>
					{$LL.landing.cta_demo()}
				</button>
			</div>
			<p>{$LL.landing.cta_note()}</p>
		</div>
		<div class="colgado"><Movil {piezas} conNombres={false} /></div>
	</div>
</section>

<style>
	.cierre {
		overflow: hidden;
		background: var(--bloque-rojo);
		color: var(--bloque-tinta);
	}

	.dentro {
		display: grid;
		gap: 3rem;
		max-width: 1320px;
		margin: 0 auto;
		padding: 5rem 1.5rem 3rem;
	}

	.cierre h2 {
		margin: 0 0 2rem;
		color: var(--bloque-tinta);
	}

	.botones {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
	}

	button {
		padding: 1rem 1.75rem;
		border: 2px solid var(--bloque-tinta);
		border-radius: var(--radio-full);
		font-size: var(--texto-base);
		font-weight: 700;
		cursor: pointer;
	}

	.principal {
		background: var(--bloque-tinta);
		color: var(--bloque-negro);
	}

	.principal:hover {
		border-color: var(--bloque-negro);
		background: var(--bloque-negro);
		color: var(--bloque-tinta);
	}

	.ejemplo {
		background: none;
		color: var(--bloque-tinta);
	}

	.ejemplo:hover {
		background: var(--bloque-negro);
		border-color: var(--bloque-negro);
	}

	p {
		margin: 1rem 0 0;
		font-size: var(--texto-m);
		color: var(--bloque-tinta);
	}

	.colgado {
		--movil-tinta: var(--bloque-tinta);
		max-width: 420px;
	}

	/* En un teléfono el hilo cruzaría los botones. */
	@media (max-width: 1023px) {
		.colgado {
			border-top: 2px solid var(--bloque-tinta);
			overflow-y: clip;
		}
	}

	@media (min-width: 1024px) {
		.dentro {
			grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr);
			align-items: center;
			padding: 4rem 2.5rem 2rem;
		}
	}
</style>
