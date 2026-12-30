<script lang="ts">
	import { portfolio } from '$lib/stores/portfolio.svelte';
	import { goto } from '$app/navigation';
	import { LL } from '$lib/i18n/i18n-svelte';
	import HeroMovil from './HeroMovil.svelte';

	let { onStart = () => {} } = $props();
</script>

<section class="hero">
	<div class="hero-content">
		<div class="hero-copy">
			<h1>{$LL.landing.hero_title()}</h1>
			<p class="subtitle">{$LL.landing.hero_subtitle()}</p>

			<div class="cta-group">
				<button class="btn-primary se-invierte" onclick={() => onStart()} aria-label={$LL.nav.aria_start_free()}>
					{$LL.landing.cta_primary()}
				</button>
				<button
					class="btn-demo"
					onclick={() => {
						portfolio.loadDemoData();
						goto('/dashboard');
					}}
					aria-label={$LL.nav.aria_demo()}
				>
					{$LL.landing.cta_demo()}
				</button>
				<p class="cta-nota">{$LL.landing.cta_note()}</p>
			</div>
		</div>

		<HeroMovil />
	</div>
</section>

<style>
	.hero {
		position: relative;
		overflow: hidden;
		padding: 7.5rem 1.5rem 4rem;
	}

	.hero-content {
		display: grid;
		gap: 2.5rem;
		max-width: 1240px;
		margin: 0 auto;
	}

	h1 {
		margin: 0 0 1.25rem;
		font-family: var(--fuente-titular);
		font-stretch: 75%;
		font-size: clamp(2.9rem, 6.4vw, 5.6rem);
		font-weight: 700;
		line-height: 0.95;
		letter-spacing: -0.025em;
		text-wrap: balance;
		color: var(--text-primary);
	}

	.subtitle {
		max-width: 34rem;
		margin: 0 0 2rem;
		font-size: var(--texto-l);
		line-height: 1.55;
		color: var(--text-secondary);
	}

	.cta-group {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
	}

	.cta-nota {
		width: 100%;
		margin: 0.25rem 0 0;
		font-size: var(--texto-m);
		color: var(--text-muted);
	}

	.btn-primary,
	.btn-demo {
		padding: 1rem 1.75rem;
		border: 2px solid var(--text-primary);
		border-radius: var(--radio-full);
		font-size: var(--texto-base);
		font-weight: 700;
		cursor: pointer;
	}

	.btn-primary {
		background: var(--text-primary);
		color: var(--bg-primary);
	}

	.btn-primary:hover {
		border-color: var(--accent-blue);
		background: var(--accent-blue);
		color: var(--text-on-accent);
	}

	.btn-demo {
		background: none;
		color: var(--text-primary);
	}

	.btn-demo:hover {
		background: var(--bg-card-hover);
	}

	@media (min-width: 1024px) {
		.hero {
			padding: 76px 2.5rem 0;
		}

		.hero-content {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
			gap: 4rem;
			align-items: center;
			min-height: min(calc(100dvh - 76px), 800px);
			padding: 3rem 0;
			/* El hilo sale del borde de la barra de arriba, no de detrás de sus botones. */
			overflow-y: clip;
		}
	}
</style>
