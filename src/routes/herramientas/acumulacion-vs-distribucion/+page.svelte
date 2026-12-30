<script lang="ts">
	import LandingNavBar from '$lib/components/landing/LandingNavBar.svelte';
	import LandingFooter from '$lib/components/landing/LandingFooter.svelte';
	import CabeceraPagina from '$lib/components/publico/CabeceraPagina.svelte';
	import Cierre from '$lib/components/publico/Cierre.svelte';
	import Respuesta from '$lib/components/cursos/Respuesta.svelte';
	import SeoHead from '$lib/components/seo/SeoHead.svelte';
	import { absoluteUrl } from '$lib/i18n/routing';
	import { compararAcumulacionDistribucion } from '$lib/acumulacion-vs-distribucion';
	import { formatPercent } from '$lib/utils';

	/**
	 * ⚠️ Solo en español, y fuera del árbol `[[lang=locale]]`.
	 *
	 * La escala del ahorro que aplica esto es española: un `/en/` de esta calculadora
	 * sería una página fina sobre una ley que no aplica a quien la lee en inglés — el
	 * mismo tipo de página que Search Console reportó como *soft 404* en agosto. Vive
	 * fuera del árbol bilingüe igual que los posts del blog, así que no entra en
	 * `BILINGUAL_ROUTES` ni emite `hreflang`.
	 */

	let capital = $state(50_000);
	let anios = $state(20);
	let rentabilidad = $state(7);
	let dividendo = $state(2);

	const r = $derived(
		compararAcumulacionDistribucion({
			capital,
			anios,
			rentabilidad: rentabilidad / 100,
			dividendo: dividendo / 100
		})
	);

	const eur = (n: number) =>
		n.toLocaleString('es-ES', {
			style: 'currency',
			currency: 'EUR',
			maximumFractionDigits: 0,
			useGrouping: 'always'
		});

	const jsonLd = {
		'@context': 'https://schema.org',
		'@type': 'WebApplication',
		name: 'Calculadora de acumulación vs distribución',
		applicationCategory: 'FinanceApplication',
		operatingSystem: 'Web',
		url: absoluteUrl('/herramientas/acumulacion-vs-distribucion'),
		inLanguage: 'es',
		isAccessibleForFree: true,
		offers: { '@type': 'Offer', price: 0, priceCurrency: 'EUR' }
	};
</script>

<SeoHead
	title="Calculadora: acumulación vs distribución | CoreBalance"
	description="Calcula gratis cuánto te cuesta cobrar los dividendos en vez de acumularlos, con la escala del ahorro española. Sin registro."
	path="/herramientas/acumulacion-vs-distribucion"
	lang="es"
	bilingual={false}
	{jsonLd}
/>

<LandingNavBar />

<main class="tool">
	<CabeceraPagina
		titulo="¿Cuánto te cuesta cobrar los dividendos?"
		entradilla={`Un fondo de acumulación no evita el impuesto: lo aplaza. Y lo aplazado sigue componiendo. Esto calcula cuánto vale ese aplazamiento con tus cifras, aplicando la escala del ahorro vigente desde ${r.escalaDesde}.`}
		migas={[
			{ texto: 'Inicio', href: '/' },
			{ texto: 'Herramientas', href: '/herramientas' },
			{ texto: 'Acumulación vs distribución' }
		]}
	/>

	<div class="calculadora">
		<section class="campos">
			<label>
				<span>Capital invertido</span>
				<input type="number" bind:value={capital} min="0" step="1000" />
			</label>
			<label>
				<span>Años invertido</span>
				<input type="number" bind:value={anios} min="0" max="60" step="1" />
			</label>
			<label>
				<span>Rentabilidad anual total (%)</span>
				<input type="number" bind:value={rentabilidad} min="-20" max="20" step="0.1" />
			</label>
			<label>
				<span>De la cual, dividendo (%)</span>
				<input type="number" bind:value={dividendo} min="0" max={Math.max(0, rentabilidad)} step="0.1" />
			</label>
		</section>

		<section>
			<Respuesta etiqueta="Ventaja de acumular" valor={eur(r.diferencia)}>
				<p>{formatPercent(r.diferenciaPct, 1)} más en el bolsillo, después de vender y pagar.</p>
			</Respuesta>

			<table>
				<thead>
					<tr><th></th><th>Acumulación</th><th>Distribución</th></tr>
				</thead>
				<tbody>
					<tr>
						<th scope="row">Valor a los {anios} años</th>
						<td>{eur(r.acumulacion.valorFinal)}</td>
						<td>{eur(r.distribucion.valorFinal)}</td>
					</tr>
					<tr>
						<th scope="row">Impuestos por el camino</th>
						<td>{eur(r.acumulacion.impuestoPorDividendos)}</td>
						<td>{eur(r.distribucion.impuestoPorDividendos)}</td>
					</tr>
					<tr>
						<th scope="row">Impuestos al vender</th>
						<td>{eur(r.acumulacion.impuestoAlVender)}</td>
						<td>{eur(r.distribucion.impuestoAlVender)}</td>
					</tr>
					<tr class="total">
						<th scope="row">Neto final</th>
						<td>{eur(r.acumulacion.neto)}</td>
						<td>{eur(r.distribucion.neto)}</td>
					</tr>
				</tbody>
			</table>
		</section>
	</div>

	<section class="letra">
		<h2 class="pub-seccion">Qué hace y qué no hace este cálculo</h2>
		<div>
			<ul>
				<li>
					Aplica la escala progresiva del ahorro vigente desde {r.escalaDesde} año a año, no un tipo fijo: un
					dividendo de 300 € y otro de 30.000 € no pagan lo mismo.
				</li>
				<li>
					Supone que <strong>reinviertes el dividendo neto</strong>. Si te lo gastas, no hay
					comparación posible: son dos cosas distintas.
				</li>
				<li>
					Cuenta que el dividendo reinvertido <strong>sube tu base de coste</strong> y por tanto no
					vuelve a tributar al vender. Olvidarlo es el error habitual, y exagera la ventaja de
					acumular.
				</li>
				<li>
					<strong>No</strong> modela las retenciones que soporta el propio fondo sobre los
					dividendos que cobra: las pagan las dos versiones por igual y viven en la <em
						>tracking difference</em
					>, no en tu declaración.
				</li>
				<li>Es una estimación, no asesoramiento fiscal.</li>
			</ul>
			<p class="siguiente">
				Esta calculadora es el ejercicio de la lección 5 del curso gratuito
				<a href="/cursos/de-cero-a-tu-primera-aportacion">De cero a tu primera aportación</a>. Si
				quieres el razonamiento completo, empieza por ahí. Y si prefieres el detalle del producto,
				está en <a href="/blog/msci-world-acc-vs-dist">MSCI World Acc vs Dist</a>.
			</p>
		</div>
	</section>
</main>

<Cierre
	titulo="Y con tu cartera entera, ¿qué toca este mes?"
	texto="Apunta tus fondos y sus pesos, y la calculadora te dice qué comprar o qué traspasar."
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
	input {
		width: 100%;
		padding: 0.7rem 0.85rem;
		border: 1px solid var(--border-strong);
		border-radius: var(--radio-m);
		background: var(--bg-card);
		color: var(--text-primary);
		font-size: var(--texto-base);
		font-variant-numeric: tabular-nums;
	}
	table {
		width: 100%;
		border-collapse: collapse;
		margin-top: 1.5rem;
		font-variant-numeric: tabular-nums;
	}
	th,
	td {
		padding: 0.7rem 0 0.7rem 0.5rem;
		border-bottom: 1px solid var(--border-subtle);
		font-size: var(--texto-m);
		text-align: right;
	}
	tbody th {
		padding-left: 0;
		font-weight: 400;
		text-align: left;
		color: var(--text-secondary);
	}
	thead th {
		border-bottom: 2px solid var(--text-primary);
	}
	tr.total > * {
		border-bottom: none;
		font-weight: 700;
		color: var(--text-primary);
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
