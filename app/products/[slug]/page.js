import '../../home-v2.css'; // .v2-head, reviews tints
import '../../product-detail.css';
import BtnRoll from '../../components/BtnRoll';
import { catalog, bySlug, priceNumber } from '../../data/details';
import { ICONS, iconFor } from '../../lib/pluginIcons';
import { pluginImage, pluginIcon } from '../../lib/pluginImages';
import { productLogoSrc } from '../../lib/productLogos';

// no `dynamicParams = false`: with output "export" it trips next dev's fallback check (blog/[slug] does the same)
export function generateStaticParams() {
  return catalog.map((p) => ({ slug: p.slug }));
}

export function generateMetadata({ params }) {
  const p = bySlug(params.slug);
  return {
    title: `${p.title || `${p.name} for WooCommerce`} | WPExperts`,
    description: p.meta || p.desc,
    alternates: { canonical: `https://store.wpexperts.io/products/${p.slug}` },
  };
}

const BUNDLE = 'https://store.wpexperts.io/woocommerce-all-access/';
const PRESALE = 'https://objectsws.atlassian.net/servicedesk/customer/portal/1/group/1/create/4';
const STRIP = 6; // chips in the capability strip under the hero
const MAX_SHOTS = 6;

const Ic = ({ name, size = 18 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ICONS[name] || '' }} />
);
const shorten = (s, n = 240) => (s.length <= n ? s : (s.slice(0, n).match(/^.*[.!?](?=\s|$)/) || [s.slice(0, n).replace(/\s+\S*$/, '') + '…'])[0]);
const perSite = (price, sites) => {
  const n = parseInt((sites.match(/\d+/) || [1])[0], 10);
  const v = parseFloat(price.replace(/[^\d.]/g, ''));
  return n > 1 && v ? `$${(v / n).toFixed(2)} per site` : null;
};

// Used when the scraped page has no FAQs. Only facts already stated elsewhere on the site.
const defaultFaqs = (p) => [
  { q: 'Is there a money-back guarantee?', a: `Yes. ${p.name} is covered by a 14-day money-back guarantee, so you can try it on your store with no risk.` },
  { q: 'What is included in every plan?', a: 'Every plan includes all features, priority support and regular updates. Plans differ only by the number of sites.' },
  { q: 'How does the license work?', a: 'Plans are annual subscriptions that include updates and priority support while active. They auto-renew, and you can cancel anytime.' },
  { q: p.demo ? 'Can I try it before buying?' : 'I have a question before buying. Who do I ask?', a: p.demo ? 'Yes, open the live demo to explore the plugin, or send a pre-sale question and the team will help you.' : 'Send a pre-sale question and the WPExperts team will get back to you.' },
];

export default function ProductPage({ params }) {
  const p = bySlug(params.slug);
  const buy = p.storePage || p.href;
  const lead = shorten(p.lead || p.desc);
  const faqs = p.faqs.length ? p.faqs : defaultFaqs(p);
  const hero = pluginImage(p.slug, 'hero');
  const shots = Array.from({ length: MAX_SHOTS }, (_, i) => pluginImage(p.slug, `shot-${i + 1}`)).filter(Boolean);
  const from = p.price.replace('From ', '');
  const chips = (p.heroPoints.length ? p.heroPoints.map((t) => ({ t })) : p.features).slice(0, STRIP);
  const nav = [
    p.highlights.length && ['overview', 'Features'],
    p.workflow && ['workflow', 'How it works'],
    p.audience && ['audience', "Who it's for"],
    p.compare && ['compare', 'Compare'],
    p.features.length && ['all-features', 'All features'],
    ['pricing', 'Pricing'],
    ['reviews', 'Reviews'],
    shots.length && ['screenshots', 'Screenshots'],
    ['faq', 'FAQ'],
  ].filter(Boolean);

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: p.name,
      description: p.meta || p.desc,
      image: `https://store.wpexperts.io${hero || productLogoSrc(p.name)}`,
      brand: { '@type': 'Organization', name: 'WPExperts' },
      offers: { '@type': 'Offer', price: priceNumber(p), priceCurrency: 'USD', url: `https://store.wpexperts.io/products/${p.slug}`, availability: 'https://schema.org/InStock' },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
    },
  ];

  const Item = ({ h, i }) => {
    const img = pluginImage(p.slug, `section-${i + 1}`);
    return (
      <article className={`pd-row${i % 2 ? ' pd-row--flip' : ''}${img ? '' : ' pd-row--solo'}`}>
        <div className="pd-row__copy">
          <h3>{h.t}</h3>
          <p>{h.d}</p>
          {h.b.length ? <ul>{h.b.map((b) => <li key={b}>{b}</li>)}</ul> : null}
        </div>
        {img ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={img} alt={h.t} loading="lazy" /> : null}
      </article>
    );
  };

  const Tier = ({ name, sites, price, was, off, popular, href, label = `Get ${name}` }) => (
    <div className={`pd-tier${popular ? ' pd-tier--pop' : ''}`}>
      <p className="pd-tier__tag">{popular ? 'Most popular' : ' '}</p>
      <h3>{name}</h3>
      <p className="pd-tier__sites">{sites}</p>
      <p className="pd-tier__price"><b>{price}</b> / year</p>
      <p className="pd-tier__meta">
        {was ? <><s>{was}</s> <em>{off}</em></> : null}
        {perSite(price, sites) ? <span>{perSite(price, sites)}</span> : null}
      </p>
      <a className={`btn ${popular ? 'btn--primary' : 'btn--outline'} btn--block`} href={href} target="_blank" rel="noopener"><BtnRoll>{label}</BtnRoll></a>
    </div>
  );

  return (
    <main className="pd">
      {/* scraped copy goes in here, so "<" is escaped to keep a stray "</script>" from ending the tag */}
      {jsonLd.map((j, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(j).replace(/</g, '\\u003c') }} />)}

      {/* ============ HERO: what it is, what it costs, one way to buy ============ */}
      <section className="pd-hero">
        <div className="container pd-hero__inner">
          <div className="pd-hero__copy">
            <a className="pd-back" href="/products"><Ic name="arrow" size={16} /> All plugins</a>
            <h1>{p.name}</h1>
            <p className="pd-lead">{lead}</p>
            <div className="pd-cta">
              <a className="btn btn--primary btn--lg" href={buy} target="_blank" rel="noopener"><BtnRoll>{`Buy now · ${p.price}`}</BtnRoll></a>
              {p.demo ? <a className="btn btn--outline btn--lg" href={p.demo} target="_blank" rel="noopener"><BtnRoll>Live demo</BtnRoll></a> : null}
            </div>
            <p className="pd-assure">
              <span><Ic name="star" size={15} /> 4.6 from 5,000+ reviews</span>
              <span><Ic name="shield" size={15} /> 14-day money-back guarantee</span>
            </p>
          </div>
          <div className="pd-hero__visual">
            {hero ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={hero} alt={`${p.name} screenshot`} width="1100" height="642" />
            ) : (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img className="pd-hero__logo" src={productLogoSrc(p.name)} alt="" width="160" height="160" />
            )}
          </div>
        </div>
      </section>

      {/* ============ STICKY SECTION NAV (desktop) ============ */}
      <nav className="pd-nav" aria-label="On this page">
        <div className="container pd-nav__inner">
          <ul>{nav.map(([id, label]) => <li key={id}><a href={`#${id}`}>{label}</a></li>)}</ul>
          <a className="btn btn--primary btn--sm" href={buy} target="_blank" rel="noopener"><BtnRoll>{`Buy now · ${from}`}</BtnRoll></a>
        </div>
      </nav>

      {/* ============ CAPABILITY STRIP ============ */}
      {chips.length ? (
        <section className="pd-strip" aria-label="Key capabilities">
          <ul className="container">
            {chips.map((c) => {
              const icon = pluginIcon(p.slug, c.t);
              return (
                <li key={c.t}>
                  <span className="pd-strip__ic">
                    {icon ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={icon} alt="" width="24" height="24" /> : <Ic name={iconFor(c.t)} size={20} />}
                  </span>
                  <span>{c.t}</span>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      {/* ============ FEATURES: every highlight as a text + screenshot row, alternating sides ============ */}
      {p.highlights.length ? (
        <section className="pd-sec" id="overview">
          <div className="container">
            <div className="v2-head">
              <h2>Everything {p.name} does for your store</h2>
              <p>{p.highlights.length} core capabilities, each shown in the product.</p>
            </div>
            <div className="pd-rows">{p.highlights.map((h, i) => <Item key={h.t} h={h} i={i} />)}</div>
          </div>
        </section>
      ) : null}

      {/* ============ WORKFLOW + AUDIENCE (only plugins with that data) ============ */}
      {p.workflow ? (
        <section className="pd-sec pd-sec--tint" id="workflow">
          <div className="container">
            <div className="v2-head"><h2>{p.workflow.t}</h2><p>{p.workflow.d}</p></div>
            <div className="pd-flow">
              {p.workflow.phases.map((ph, pi) => (
                <div className="pd-flow__col" key={ph.t}>
                  <p className="pd-flow__phase"><span>Phase {pi + 1}</span>{ph.t}</p>
                  <ol>
                    {ph.steps.map(([t, icon]) => (
                      <li key={t}>
                        <span className="pd-flow__ic"><Ic name={icon} size={20} /></span>
                        <span>{t}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* ============ AUDIENCE: pick a buyer type, see how it fits (CSS-only radio tabs, no client JS) ============ */}
      {p.audience ? (
        <section className="pd-sec" id="audience">
          <div className="container">
            <div className="v2-head"><h2>{p.audience.t}</h2><p>{p.audience.d}</p></div>
            <div className="pd-aud">
              {p.audience.tabs.map((a, i) => (
                <input key={a.label} className="pd-aud__r" type="radio" name="pd-aud" id={`pd-aud-${i}`} defaultChecked={i === 0} aria-label={a.label} />
              ))}
              <div className="pd-aud__side">
                <h3>{p.audience.pick}</h3>
                <div className="pd-aud__tabs">
                  {p.audience.tabs.map((a, i) => (
                    <label key={a.label} htmlFor={`pd-aud-${i}`}>
                      <span className="pd-aud__ic"><Ic name={a.icon} size={20} /></span>
                      <span className="pd-aud__lb">{a.label}</span>
                      <Ic name="arrow" size={16} />
                    </label>
                  ))}
                </div>
              </div>
              <div className="pd-aud__panels">
                {p.audience.tabs.map((a) => (
                  <div className="pd-aud__panel" key={a.label}>
                    <div className="pd-aud__top">
                      <span className="pd-aud__ic pd-aud__ic--lg"><Ic name={a.icon} size={28} /></span>
                      <div>
                        <p className="pd-aud__eyebrow">{a.label}</p>
                        <h4>{a.h}</h4>
                      </div>
                    </div>
                    <p className="pd-aud__d">{a.d}</p>
                    <ul>{a.pts.map((t) => <li key={t}><Ic name="check" size={14} />{t}</li>)}</ul>
                    <div className="pd-aud__foot">
                      <a className="btn btn--primary btn--lg" href={buy} target="_blank" rel="noopener"><BtnRoll>{`Get started · ${from}`}</BtnRoll><Ic name="arrow" size={18} /></a>
                      {p.demo ? <a className="btn btn--outline btn--lg" href={p.demo} target="_blank" rel="noopener"><BtnRoll>Live demo</BtnRoll></a> : null}
                      <span className="pd-aud__note"><Ic name="shield" size={15} />14-day money-back guarantee</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {/* ============ COMPARISON ============ */}
      {p.compare ? (
        <section className="pd-sec" id="compare">
          <div className="container">
            <div className="v2-head"><h2>{p.compare.t}</h2><p>{p.compare.d}</p></div>
            <div className="pd-tb" role="table" aria-label="Comparison with other plugins">
              <div className="pd-tb__row pd-tb__head" role="row">
                <span role="columnheader">What your store needs</span>
                <span role="columnheader">Other plugins</span>
                <span role="columnheader" className="pd-tb__us">{p.name}</span>
              </div>
              {p.compare.rows.map(([need, other, ours], i, all) => (
                <div className={`pd-tb__row${i === all.length - 1 ? ' pd-tb__row--last' : ''}`} role="row" key={need}>
                  <b role="rowheader">{need}</b>
                  <span role="cell" data-l="Other plugins">{other}</span>
                  <span role="cell" data-l={p.name} className="pd-tb__us"><Ic name="check" size={16} />{ours}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* ============ ALL FEATURES: scannable grid ============ */}
      {p.features.length ? (
        <section className={`pd-sec${p.workflow ? '' : ' pd-sec--tint'}`} id="all-features">
          <div className="container">
            <div className="v2-head">
              <h2>Every feature, in one place</h2>
              <p>{p.features.length} features included in every plan.</p>
            </div>
            <ul className="pd-grid">
              {p.features.map((f) => {
                const icon = pluginIcon(p.slug, f.t); // the store's own icon; keyword icon if it has none
                return (
                <li key={f.t}>
                  <span className="pd-grid__ic">
                    {icon ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={icon} alt="" width="28" height="28" loading="lazy" /> : <Ic name={iconFor(f.t)} size={20} />}
                  </span>
                  <h3>{f.t}</h3>
                  {f.d ? <p>{shorten(f.d, 120)}</p> : null}
                </li>
                );
              })}
            </ul>
          </div>
        </section>
      ) : null}

      {/* ============ PRICING ============ */}
      <section className="pd-sec" id="pricing">
        <div className="container">
          <div className="v2-head">
            <h2>Pricing</h2>
            <p>Every plan includes all features, priority support and updates. Choose by the number of sites.</p>
          </div>
          {p.tiers ? (
            <div className="pd-tiers">{p.tiers.map((t) => <Tier key={t.name} {...t} href={buy} />)}</div>
          ) : (
            <div className="pd-tiers pd-tiers--2">
              <Tier name={p.name} sites={`Starting at ${from}`} price={from} href={buy} label="Buy now" />
              <Tier name="All Access Bundle" sites="All 40+ plugins" price="$399.99" popular href={BUNDLE} label="Get the bundle" />
            </div>
          )}
          <p className="pd-fine">
            <Ic name="shield" size={16} /> 14-day money-back guarantee. Annual subscription, cancel anytime.
            {p.tiers ? <> Need more than one plugin? <a href={BUNDLE} target="_blank" rel="noopener">All 40+ plugins from $399</a>.</> : null}
          </p>
        </div>
      </section>

      {/* ============ CTA BAND ============ */}
      <section className="pd-band">
        <div className="container">
          <h2>Ready to put {p.name} to work?</h2>
          <p>Every plan includes all features, priority support and a 14-day money-back guarantee.</p>
          <div className="pd-cta">
            <a className="btn btn--primary btn--lg" href={buy} target="_blank" rel="noopener"><BtnRoll>{`Buy now · ${p.price}`}</BtnRoll></a>
            {p.demo ? <a className="btn btn--lg pd-band__ghost" href={p.demo} target="_blank" rel="noopener"><BtnRoll>Live demo</BtnRoll></a> : null}
          </div>
        </div>
      </section>

      {/* ============ REVIEWS (homepage cards; filled by /js/main.js) ============ */}
      <section className="section v2-reviews pd-reviews" id="reviews">
        <div className="container">
          <div className="v2-head"><h2>Loved by merchants everywhere</h2></div>
        </div>
        <div className="reviews-marquee">
          <div className="reviews-row" id="reviewRowA"></div>
        </div>
      </section>

      {/* ============ SCREENSHOTS (only when files exist) ============ */}
      {shots.length ? (
        <section className="pd-sec pd-sec--tint" id="screenshots">
          <div className="container">
            <div className="v2-head"><h2>Plugin screenshots</h2></div>
            <div className="pd-gallery">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {shots.map((s, i) => <img key={s} src={s} alt={`${p.name} screenshot ${i + 1}`} loading="lazy" />)}
            </div>
          </div>
        </section>
      ) : null}

      {/* ============ FAQ ============ */}
      <section className="pd-sec" id="faq">
        <div className="container container--narrow">
          <div className="v2-head"><h2>Questions</h2></div>
          <div className="pd-faq">
            {faqs.map((f) => (
              <details key={f.q}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
          <p className="pd-fine pd-fine--left">
            Still unsure?{' '}
            <a href={PRESALE} target="_blank" rel="noopener">Ask the team</a>
            {p.docs ? <> · <a href={p.docs} target="_blank" rel="noopener">Read the docs</a></> : null}
            {p.demo ? <> · <a href={p.demo} target="_blank" rel="noopener">Try the demo</a></> : null}
          </p>
        </div>
      </section>

      {/* ============ CLOSE ============ */}
      <section className="pd-close">
        <div className="container">
          <h2>Try {p.name} risk-free</h2>
          <p>Every plan is covered by a 14-day money-back guarantee.</p>
          <a className="btn btn--primary btn--lg" href={buy} target="_blank" rel="noopener"><BtnRoll>{`Buy now · ${p.price}`}</BtnRoll></a>
        </div>
      </section>

      {/* mobile-only sticky buy bar */}
      <div className="pd-buybar">
        <span><small>{p.tiers ? 'Plans from' : 'Price'}</small><b>{from}<i> / year</i></b></span>
        <a className="btn btn--primary" href={buy} target="_blank" rel="noopener"><BtnRoll>Buy now</BtnRoll></a>
      </div>
    </main>
  );
}
