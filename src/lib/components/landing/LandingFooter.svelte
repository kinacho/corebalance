<script lang="ts">
	import Logo from '$lib/components/Logo.svelte';
  import { ui } from '$lib/stores/ui.svelte';
  import { LL, locale } from '$lib/i18n/i18n-svelte';
  import { link } from '$lib/i18n/link';

  let isEs = $derived($locale === 'es');
</script>

<footer class="landing-footer">
  <div class="container">
    <div class="footer-grid">
      <div class="brand-col">
        <div class="logo-group">
          <Logo size={36} clase="logo" />
          <span class="brand-name">CoreBalance</span>
        </div>
        <p>{$LL.footer.tagline()}</p>
      </div>

      <div class="links-col">
        <h3>{$LL.nav.product()}</h3>
        <ul>
          <li><a href={$link('/#features')}>{$LL.nav.features()}</a></li>
          <li><a href={$link('/#how-it-works')}>{$LL.nav.how_it_works()}</a></li>
          <li><a href={$link('/#why-us')}>{$LL.nav.why_us()}</a></li>
          <li>
            <button 
              class="footer-btn" 
              onclick={() => ui.showChangelog = true}
            >
              {$LL.nav.changelog()}
            </button>
          </li>
        </ul>
      </div>

      <div class="links-col">
        <h3>{isEs ? 'Recursos' : 'Resources'}</h3>
        <ul>
          <li><a href={$link('/blog')}>{$LL.nav.blog()}</a></li>
          <li><a href={$link('/herramientas/calculadora-ter')}>{isEs ? 'Calculadora TER' : 'TER Calculator'}</a></li>
          <li><a href={$link('/herramientas/checklist-rebalanceo')}>{isEs ? 'Checklist Rebalanceo' : 'Rebalancing Checklist'}</a></li>
          <li><a href={$link('/herramientas/simulador-crisis')}>{isEs ? 'Simulador de crisis' : 'Crash simulator'}</a></li>
          <li><a href={$link('/herramientas/calculadora-precio-medio')}>{isEs ? 'Calculadora de precio medio' : 'Average cost calculator'}</a></li>
          <li><a href={$link('/autor/kinacho')}>{isEs ? 'Sobre el autor' : 'About the author'}</a></li>
          <li><a href={isEs ? '/rss.xml' : '/en/rss.xml'}>RSS</a></li>
        </ul>
      </div>

      <div class="links-col">
        <h3>{isEs ? 'Comparativas' : 'Comparisons'}</h3>
        <ul>
          <li><a href={$link('/comparativas/corebalance-vs-excel')}>vs Excel / Sheets</a></li>
          <li><a href={$link('/comparativas/corebalance-vs-indexa-capital')}>vs Indexa Capital</a></li>
          <li><a href={$link('/comparativas/corebalance-vs-portfolio-performance')}>vs Portfolio Performance</a></li>
          <li><a href={$link('/comparativas/corebalance-vs-justetf')}>vs JustETF</a></li>
          <li><a href={$link('/comparativas/corebalance-vs-ghostfolio')}>vs Ghostfolio</a></li>
        </ul>
      </div>

      <div class="links-col">
        <h3>{$LL.nav.legal()}</h3>
        <ul>
          <li><a href={$link('/privacy')}>{$LL.footer.privacy()}</a></li>
          <li><a href={$link('/terms')}>{$LL.footer.terms()}</a></li>
          <li><a href={$link('/cookies')}>{$LL.footer.cookies()}</a></li>
        </ul>
      </div>

      <div class="links-col">
        <h3>{$LL.nav.community()}</h3>
        <ul>
          <li>
            <button 
              class="footer-btn" 
              onclick={() => { ui.supportType = 'bug'; ui.showSupportModal = true; }}
            >
              {$LL.footer.report_bug()}
            </button>
          </li>
          <li><a href="https://paypal.me/kinacho" target="_blank" rel="noopener noreferrer">{$LL.footer.support_project()}</a></li>
          <li>
            <button 
              class="footer-btn" 
              onclick={() => { ui.supportType = 'contact'; ui.showSupportModal = true; }}
            >
              {$LL.footer.contact()}
            </button>
          </li>
        </ul>
      </div>
    </div>

    <div class="footer-bottom">
      <p>© {new Date().getFullYear()} CoreBalance. {$LL.footer.made_with()}</p>
      <div class="legal-notice">
        {$LL.footer.legal_notice()}
      </div>
    </div>
  </div>
</footer>

<style>
  .landing-footer {
    background: var(--bg-primary);
    border-top: 2px solid var(--text-primary);
  }

  .container {
    max-width: 1320px;
    margin: 0 auto;
    padding: 3.5rem 1.5rem 2.5rem;
  }

  .footer-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 2.5rem 1.5rem;
    margin-bottom: 3rem;
  }

  .brand-col {
    grid-column: 1 / -1;
  }

  .logo-group {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    margin-bottom: 1rem;
  }

  .brand-name {
    font-size: var(--texto-xl);
    font-weight: 800;
    letter-spacing: -0.02em;
    color: var(--text-primary);
  }

  .brand-col p {
    max-width: 22rem;
    margin: 0;
    line-height: 1.6;
    color: var(--text-muted);
  }

  h3 {
    margin: 0 0 0.75rem;
    font-size: var(--texto-m);
    font-weight: 700;
    color: var(--text-primary);
  }

  ul {
    list-style: none;
    padding: 0;
    margin: 0;
  }

  /* El alto va en el enlace y no en un margen: es lo que recibe el dedo. */
  li a,
  .footer-btn {
    display: inline-flex;
    align-items: center;
    min-height: 40px;
    padding: 0.25rem 0;
    border: none;
    background: none;
    font: inherit;
    font-size: var(--texto-m);
    line-height: 1.35;
    text-align: left;
    text-decoration: none;
    color: var(--text-muted);
    cursor: pointer;
  }

  li a:hover,
  .footer-btn:hover {
    color: var(--text-primary);
    text-decoration: underline;
    text-underline-offset: 0.25em;
  }

  .footer-bottom {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    padding-top: 1.5rem;
    border-top: 1px solid var(--border-subtle);
    font-size: var(--texto-s);
    line-height: 1.6;
    color: var(--text-faint);
  }

  .footer-bottom p {
    margin: 0;
  }

  @media (min-width: 640px) {
    .footer-grid {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }

  @media (min-width: 1024px) {
    .container {
      padding: 4rem 2.5rem 2.5rem;
    }

    .footer-grid {
      grid-template-columns: repeat(5, auto);
      justify-content: space-between;
      gap: 3rem 2rem;
    }

    li a,
    .footer-btn {
      min-height: 32px;
    }

    .footer-bottom {
      flex-direction: row;
      justify-content: space-between;
      gap: 2rem;
    }
  }

  @media (min-width: 1200px) {
    .footer-grid {
      grid-template-columns: minmax(0, 17rem) repeat(5, auto);
    }

    .brand-col {
      grid-column: auto;
    }
  }
</style>
