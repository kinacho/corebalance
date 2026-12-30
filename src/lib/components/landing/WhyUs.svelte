<script lang="ts">
  import { LL } from '$lib/i18n/i18n-svelte';
</script>

<section id="why-us" class="why-us">
  <div class="container">
    <div class="content-grid">
      <div class="text-content">
        <span class="eyebrow">{$LL.why_us.eyebrow()}</span>
        <h2>{$LL.why_us.title()} <span class="text-gradient">CoreBalance</span></h2>
        <div class="story">
          <p>{$LL.why_us.story_p1()}</p>
          <p>
            {@html $LL.why_us.story_p2({ highlight: `<span class="text-highlight">${$LL.why_us.story_p2_highlight()}</span>` })}
          </p>
          <p>{$LL.why_us.story_p3()}</p>
        </div>
        <div class="signature">
          <div class="avatar">KN</div>
          <div class="author">
            <strong>kinacho</strong>
            <span>{$LL.why_us.author_role()}</span>
          </div>
        </div>
      </div>
      <div class="image-content">
        <div class="experience-card">
          <div class="exp-header">
            <span class="exp-icon">✨</span>
            <h3>{$LL.why_us.exp_native_title()}</h3>
          </div>
          <p>{$LL.why_us.exp_native_desc()}</p>
        </div>
        <div class="experience-card">
          <div class="exp-header">
            <span class="exp-icon">🛠️</span>
            <h3>{$LL.why_us.exp_evolution_title()}</h3>
          </div>
          <p>{$LL.why_us.exp_evolution_desc()}</p>
        </div>
      </div>
    </div>
  </div>
</section>

<style>
  .why-us {
    padding: 80px 1rem;
    background: linear-gradient(to bottom, transparent, rgba(59, 130, 246, 0.05), transparent);
  }

  @media (min-width: 768px) {
    .why-us {
      padding: 100px 1.5rem;
    }
  }

  .container {
    max-width: 1200px;
    margin: 0 auto;
  }

  .content-grid {
    display: grid;
    grid-template-columns: 1fr;
    gap: 3rem;
    align-items: center;
  }

  @media (min-width: 1024px) {
    .content-grid {
      grid-template-columns: 1.2fr 0.8fr;
      gap: 4rem;
    }
  }

  .eyebrow {
    color: var(--accent-blue-ink);
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    font-size: var(--texto-s);
    margin-bottom: 1rem;
    display: block;
  }

  h2 {
    font-size: clamp(1.75rem, 5vw, 3rem);
    font-weight: 800;
    margin-bottom: 1.5rem;
    color: var(--text-primary);
    letter-spacing: -0.02em;
    line-height: 1.2;
  }

  @media (min-width: 768px) {
    h2 {
      margin-bottom: 2rem;
    }
  }

  .text-gradient {
    color: var(--accent-blue-ink);
  }

  :global(.text-highlight) {
    color: var(--accent-blue-ink);
    font-weight: 700;
  }

  .story p {
    color: var(--text-secondary);
    font-size: var(--texto-base);
    line-height: 1.7;
    margin-bottom: 1.25rem;
  }

  @media (min-width: 768px) {
    .story p {
      font-size: var(--texto-l);
      margin-bottom: 1.5rem;
    }
  }

  .signature {
    display: flex;
    align-items: center;
    gap: 1rem;
    margin-top: 2rem;
  }

  @media (min-width: 768px) {
    .signature {
      margin-top: 3rem;
    }
  }

  .avatar {
    width: 44px;
    height: 44px;
    background: var(--accent-blue);
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: 800;
    color: var(--text-on-accent);
    font-size: var(--texto-m);
  }

  @media (min-width: 768px) {
    .avatar {
      width: 48px;
      height: 48px;
      font-size: var(--texto-m);
    }
  }

  .author strong {
    display: block;
    color: var(--text-primary);
    font-size: var(--texto-base);
  }

  @media (min-width: 768px) {
    .author strong {
      font-size: var(--texto-base);
    }
  }

  .author span {
    color: var(--text-muted);
    font-size: var(--texto-s);
  }

  @media (min-width: 768px) {
    .author span {
      font-size: var(--texto-m);
    }
  }

  .image-content {
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
  }

  @media (min-width: 768px) {
    .image-content {
      gap: 1.5rem;
    }
  }

  .experience-card {
    background: var(--bg-card);
    border: 1px solid var(--border-subtle);
    padding: 1.5rem;
    border-radius: var(--radio-l);
    transition: all 0.3s ease;
  }

  @media (min-width: 768px) {
    .experience-card {
      padding: 2rem;
    }
  }

  .experience-card:hover {
    background: var(--bg-card-hover);
  }

  .exp-header {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    margin-bottom: 0.75rem;
  }

  @media (min-width: 768px) {
    .exp-header {
      margin-bottom: 1rem;
    }
  }

  .exp-icon {
    font-size: var(--texto-xl);
  }

  @media (min-width: 768px) {
    .exp-icon {
      font-size: var(--titulo-s);
    }
  }

  h3 {
    margin: 0;
    color: var(--text-primary);
    font-weight: 700;
    font-size: var(--texto-l);
  }

  @media (min-width: 768px) {
    h3 {
      font-size: var(--texto-l);
    }
  }

  .experience-card p {
    color: var(--text-muted);
    font-size: var(--texto-m);
    line-height: 1.5;
    margin: 0;
  }

  @media (min-width: 768px) {
    .experience-card p {
      font-size: var(--texto-base);
    }
  }
</style>

