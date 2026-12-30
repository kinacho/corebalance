<script lang="ts">
	import { LL } from '$lib/i18n/i18n-svelte';
	import { page } from '$app/state';
	import type { Locales } from '$lib/i18n/i18n-types';

	const lang = $derived((page.data.locale ?? 'es') as Locales);

	const preguntas = $derived([
		[$LL.faq.q1_q(), $LL.faq.q1_a()],
		[$LL.faq.q2_q(), $LL.faq.q2_a()],
		[$LL.faq.q3_q(), $LL.faq.q3_a()],
		[$LL.faq.q4_q(), $LL.faq.q4_a()],
		[$LL.faq.q5_q(), $LL.faq.q5_a()],
		[$LL.faq.q6_q(), $LL.faq.q6_a()],
		[$LL.faq.q7_q(), $LL.faq.q7_a()],
		[$LL.faq.q8_q(), $LL.faq.q8_a()]
	]);

	const esquema = $derived(
		JSON.stringify({
			'@context': 'https://schema.org',
			'@type': 'FAQPage',
			inLanguage: lang,
			mainEntity: preguntas.map(([pregunta, respuesta]) => ({
				'@type': 'Question',
				name: pregunta,
				acceptedAnswer: { '@type': 'Answer', text: respuesta }
			}))
		})
	);
</script>

<svelte:head>
	{@html `<script type="application/ld+json">${esquema}</script>`}
</svelte:head>

<section id="educational" class="preguntas">
	<h2>{$LL.faq.faq_title()}</h2>
	<div>
		{#each preguntas as [pregunta, respuesta] (pregunta)}
			<details>
				<summary>{pregunta}</summary>
				<p>{respuesta}</p>
			</details>
		{/each}
	</div>
</section>

<style>
	.preguntas {
		display: grid;
		gap: 2rem;
		max-width: 1320px;
		margin: 0 auto;
		padding: 5rem 1.5rem;
	}

	h2 {
		margin: 0;
	}

	details {
		border-top: 2px solid var(--text-primary);
	}

	summary {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		padding: 1.1rem 0;
		font-size: var(--texto-l);
		font-weight: 700;
		color: var(--text-primary);
		cursor: pointer;
		list-style: none;
	}

	summary::-webkit-details-marker {
		display: none;
	}

	summary::after {
		content: '+';
		flex-shrink: 0;
		font-size: var(--texto-xl);
		font-weight: 400;
		line-height: 1;
	}

	details[open] summary::after {
		content: '−';
	}

	summary:hover {
		color: var(--accent-blue-ink);
	}

	p {
		max-width: 42rem;
		margin: 0;
		padding-bottom: 1.5rem;
		line-height: 1.65;
		color: var(--text-secondary);
	}

	@media (min-width: 1024px) {
		.preguntas {
			grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
			gap: 4rem;
			padding: 7rem 2.5rem;
		}
	}
</style>
