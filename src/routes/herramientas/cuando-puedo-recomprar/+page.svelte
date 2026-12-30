<script lang="ts">
	import LandingNavBar from '$lib/components/landing/LandingNavBar.svelte';
	import LandingFooter from '$lib/components/landing/LandingFooter.svelte';
	import CabeceraPagina from '$lib/components/publico/CabeceraPagina.svelte';
	import Cierre from '$lib/components/publico/Cierre.svelte';
	import Respuesta from '$lib/components/cursos/Respuesta.svelte';
	import SeoHead from '$lib/components/seo/SeoHead.svelte';
	import { absoluteUrl } from '$lib/i18n/routing';
	import { consultarAntiaplicacion, type TipoAntiaplicacion } from '$lib/antiaplicacion';

	/** Española por la misma razón que la otra: la regla que aplica es del IRPF. */

	let tipo = $state<TipoAntiaplicacion>('fondo');
	let fechaVenta = $state('');
	let fechaRecompra = $state('');

	const r = $derived(consultarAntiaplicacion({ tipo, fechaVenta, fechaRecompra }));

	const fecha = (iso: string) =>
		new Date(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });

	const jsonLd = {
		'@context': 'https://schema.org',
		'@type': 'WebApplication',
		name: '¿Cuándo puedo recomprar sin perder la compensación?',
		applicationCategory: 'FinanceApplication',
		operatingSystem: 'Web',
		url: absoluteUrl('/herramientas/cuando-puedo-recomprar'),
		inLanguage: 'es',
		isAccessibleForFree: true,
		offers: { '@type': 'Offer', price: 0, priceCurrency: 'EUR' }
	};
</script>

<SeoHead
	title="¿Cuándo puedo recomprar tras vender con pérdidas?"
	description="Calcula gratis la regla de antiaplicación del IRPF: 2 meses para ETFs y acciones, 12 para participaciones de fondos. Con la fecha exacta a partir de la cual puedes recomprar."
	path="/herramientas/cuando-puedo-recomprar"
	lang="es"
	bilingual={false}
	{jsonLd}
/>

<LandingNavBar />

<main class="tool">
	<CabeceraPagina
		titulo="Vendiste con pérdidas. ¿Cuándo puedes recomprar?"
		migas={[
			{ texto: 'Inicio', href: '/' },
			{ texto: 'Herramientas', href: '/herramientas' },
			{ texto: 'Cuándo puedo recomprar' }
		]}
	>
		<p class="pub-entradilla">
			Si recompras algo homogéneo demasiado pronto, esa pérdida <strong>no se integra</strong> en la
			base de este ejercicio. La ventana no es la misma para un fondo que para un ETF, y ahí está
			el error más repetido de internet.
		</p>
	</CabeceraPagina>

	<div class="calculadora">
		<section class="campos">
			<fieldset>
				<legend>Qué vendiste</legend>
				<label class="radio">
					<input type="radio" bind:group={tipo} value="fondo" />
					<span>Participaciones de un fondo de inversión</span>
				</label>
				<label class="radio">
					<input type="radio" bind:group={tipo} value="etf" />
					<span>Un ETF o acciones</span>
				</label>
			</fieldset>

			<label>
				<span>Fecha de la venta con pérdidas</span>
				<input type="date" bind:value={fechaVenta} />
			</label>
			<label>
				<span>Recompra que estás considerando (opcional)</span>
				<input type="date" bind:value={fechaRecompra} />
			</label>
		</section>

		<Respuesta
			etiqueta={r ? `Ventana de antiaplicación: ${r.ventanaMeses} meses` : ''}
			valor={r ? fecha(r.seguroDesde) : ''}
		>
			{#if !r}
				<p>Pon la fecha de la venta para ver la respuesta.</p>
			{:else}
				<p>
					A partir de esa fecha puedes recomprar sin que la pérdida quede bloqueada. Son
					{r.diasDeEspera} días desde la venta.
				</p>
				{#if r.conRecompra}
					<p class="veredicto">
						{#if r.bloqueada}
							Con esa recompra, la pérdida <strong>queda bloqueada</strong> en este ejercicio.
						{:else}
							Con esa recompra, la pérdida <strong>sí se puede compensar</strong>.
						{/if}
					</p>
				{/if}
			{/if}
		</Respuesta>
	</div>

	<section class="letra">
		<h2 class="pub-seccion">Las tres cosas que casi nadie dice</h2>
		<div>
			<ul>
				<li>
					<strong>Un fondo son 12 meses, no 2.</strong> Los dos meses son para valores admitidos a
					negociación (art. 33.5.f LIRPF). Las participaciones de un fondo no cotizan: se
					suscriben y reembolsan con la gestora, así que caen en la letra g) y la ventana es de un
					año. Hay guías que aplican dos meses a todo, y es el error cómodo.
				</li>
				<li>
					<strong>La pérdida no se pierde: se difiere.</strong> Se declara igual en el ejercicio en
					que se generó; lo que no hace es integrarse en la base de ese año. Se integrará cuando
					transmitas definitivamente lo recomprado.
				</li>
				<li>
					<strong>La ventana mira hacia los dos lados.</strong> Comprar <em>antes</em> de vender
					bloquea exactamente igual que comprar después. Es el caso que se da al rebalancear, y el
					que nadie contempla.
				</li>
				<li>Es una estimación, no asesoramiento fiscal. Los artículos citados son comprobables.</li>
			</ul>
			<p class="siguiente">
				Esta calculadora es el ejercicio de la lección 5 del curso gratuito
				<a href="/cursos/mueve-tu-dinero-sin-pagar-de-mas">Mueve tu dinero sin pagar de más</a>. Y si
				lo que quieres es no llegar a vender, mira
				<a href="/blog/rebalancear-sin-pagar-impuestos-espana">
					cómo rebalancear sin pagar impuestos en España</a
				>.
			</p>
		</div>
	</section>
</main>

<Cierre
	titulo="Mejor aún: rebalancea sin llegar a vender"
	texto="La calculadora te dice qué comprar este mes y qué puedes traspasar entre fondos sin pasar por Hacienda."
	boton="Abrir la calculadora"
	href="/dashboard"
/>


<LandingFooter />

<style>
	.tool {
		max-width: 1320px;
		margin: 0 auto;
		padding: 7.5rem 1.5rem 5rem;
	}
	.calculadora,
	.letra {
		display: grid;
		gap: 2rem;
		padding-top: 1.5rem;
		border-top: 3px solid var(--text-primary);
	}
	.letra {
		margin-top: 4rem;
	}
	.campos {
		display: grid;
		gap: 1.25rem;
	}
	label {
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
	}
	label > span {
		font-size: var(--texto-m);
		color: var(--text-secondary);
	}
	input[type='date'] {
		width: 100%;
		padding: 0.7rem 0.85rem;
		border: 1px solid var(--border-strong);
		border-radius: var(--radio-m);
		background: var(--bg-card);
		color: var(--text-primary);
		font-size: var(--texto-base);
		font-variant-numeric: tabular-nums;
	}
	fieldset {
		display: grid;
		gap: 0.25rem;
		margin: 0;
		padding: 0;
		border: 0;
	}
	legend {
		margin-bottom: 0.4rem;
		padding: 0;
		font-weight: 700;
		color: var(--text-primary);
	}
	.radio {
		flex-direction: row;
		align-items: center;
		gap: 0.6rem;
		min-height: 44px;
		cursor: pointer;
	}
	.radio span {
		font-size: var(--texto-base);
		color: var(--text-primary);
	}
	.radio input {
		width: 1.15rem;
		height: 1.15rem;
		accent-color: var(--accent-blue);
	}
	.letra ul {
		max-width: 42rem;
		margin: 0;
		padding-left: 1.15rem;
		list-style: disc;
		line-height: 1.65;
		color: var(--text-secondary);
	}
	.letra li + li {
		margin-top: 0.75rem;
	}
	.siguiente {
		max-width: 42rem;
		margin: 2rem 0 0;
		padding-top: 1.25rem;
		border-top: 1px solid var(--border-subtle);
		line-height: 1.65;
		color: var(--text-secondary);
	}
	.siguiente a {
		color: var(--accent-blue-ink);
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}

	@media (min-width: 1024px) {
		.tool {
			padding: 9rem 2.5rem 7rem;
		}
		.calculadora,
		.letra {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr);
			column-gap: 4rem;
			align-items: start;
		}
	}
</style>
