<script lang="ts">
	import { LL } from '$lib/i18n/i18n-svelte';
	import { GITHUB_REPO } from '$lib/seo/author';
</script>

<section id="why-us" class="porque">
	<div class="historia">
		<h2>{$LL.why_us.title()}</h2>
		<p>{$LL.why_us.story_p1()}</p>
		<p>{$LL.why_us.story_p2()}</p>
		<p>{$LL.why_us.story_p3()}</p>
		<p class="firma"><strong>kinacho</strong>, {$LL.why_us.author_role()}</p>
	</div>

	<dl>
		<div>
			<dt>{$LL.why_us.datos_title()}</dt>
			<dd>{$LL.why_us.datos_desc()}</dd>
		</div>
		<div>
			<dt>{$LL.why_us.gratis_title()}</dt>
			<dd>
				{$LL.why_us.gratis_desc()}
				<a href={GITHUB_REPO} target="_blank" rel="noopener">{$LL.why_us.gratis_link()}</a>
			</dd>
		</div>
		<div>
			<dt>{$LL.why_us.app_title()}</dt>
			<dd>{$LL.why_us.app_desc()}</dd>
		</div>
	</dl>
</section>

<style>
	.porque {
		display: grid;
		gap: 3rem;
		max-width: 1320px;
		margin: 0 auto;
		padding: 5rem 1.5rem;
	}

	h2 {
		margin: 0 0 1.5rem;
	}

	.historia p {
		max-width: 36rem;
		margin: 0 0 1rem;
		font-size: var(--texto-l);
		line-height: 1.6;
		color: var(--text-secondary);
	}

	.historia .firma {
		font-size: var(--texto-base);
	}

	.firma strong {
		color: var(--text-primary);
	}

	dl {
		margin: 0;
		align-self: end;
	}

	dl div {
		padding: 1.25rem 0;
		border-top: 2px solid var(--text-primary);
	}

	dt {
		margin-bottom: 0.3rem;
		font-size: var(--texto-l);
		font-weight: 700;
		color: var(--text-primary);
	}

	dd {
		margin: 0;
		line-height: 1.6;
		color: var(--text-secondary);
	}

	a {
		color: var(--accent-blue-ink);
		font-weight: 600;
	}

	@media (min-width: 1024px) {
		.porque {
			grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
			gap: 4rem;
			padding: 7rem 2.5rem;
		}
	}
</style>
