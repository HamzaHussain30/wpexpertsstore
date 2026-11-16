// One merged record per plugin: app/data/plugins.js (name, price, category) + product-details.json
// (copy scraped from the store by scripts/scrape-products.py). Plugins with no store page get a lean record.
import raw from './product-details.json';
import { plugins } from './plugins';
import { iconFor } from '../lib/pluginIcons';

const slugify = (n) => n.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Facts checked on the live store page that the scraper can't read (prices are filled in by script there).
const EXTRA = {
  'B2B Wholesale for WooCommerce': {
    demo: 'https://wpedemo.com/wholesale-for-woocommerce',
    // optional extra sections, copied from the store page; a plugin without them just skips the block
    workflow: {
      t: 'One workflow for B2B + B2C ecommerce',
      d: 'Run DTC and B2B customers from the same WooCommerce store, without separate systems. B2C buyers shop normally, while approved B2B buyers get role-based pricing, private access, quotes, product tables, and bulk ordering.',
      // the store's nine steps, read in order; the three phase titles only group them
      phases: [
        { t: 'Onboard buyers', steps: [['Buyer registers', 'edit'], ['Admin approves', 'checkcircle'], ['Role pricing applies', 'dollar']] },
        { t: 'Order faster', steps: [['Dynamic rules adjust automatically', 'sliders'], ['Buyer uses Product Table or Quick Order Form', 'table'], ['Buyer requests a quote or adds to cart', 'cart']] },
        { t: 'Check out & manage', steps: [['PO gateway available at checkout', 'card'], ['AI helps admin manage', 'ai'], ['Quote converts to order', 'invoice']] },
      ],
    },
    audience: {
      t: 'Who is B2B Wholesale for WooCommerce for?',
      d: 'Built for store owners who want to manage retail and wholesale from one WooCommerce store. Whether you sell to distributors, retailers, resellers, or bulk buyers, it simplifies pricing, quoting, ordering, registration, and management.',
      pick: 'Who should get B2B for WooCommerce extension?',
      tabs: [
        { label: 'B2B + B2C Store Owners', icon: 'store', h: 'Run retail and wholesale from one WooCommerce store', d: 'Run retail and wholesale customers from one WooCommerce store without creating separate systems.', pts: ['Run retail and wholesale together', 'Manage buyers from one store', 'Show prices by customer type', 'Keep retail checkout working normally', 'Add wholesale without rebuilding everything'] },
        { label: 'Wholesalers & Distributors', icon: 'truck', h: 'Sell in bulk and make repeat ordering effortless', d: 'Sell in bulk, manage buyer pricing, and make repeat wholesale ordering easier.', pts: ['Sell products in larger quantities', 'Offer role-based wholesale prices', 'Handle repeat bulk buyers easily', 'Manage quotes before final orders', 'Speed up high-volume purchasing workflows'] },
        { label: 'Manufacturers & Suppliers', icon: 'inventory', h: 'Give dealers a smoother way to order', d: 'Give dealers, resellers, and bulk buyers a smoother way to request prices and place orders.', pts: ['Manage dealer and reseller pricing', 'Approve wholesale buyers before access', 'Offer custom quotes for quantities', 'Control product visibility by role', 'Process large orders more efficiently'] },
        { label: 'Agencies & Developers', icon: 'code', h: 'Build client-ready B2B stores faster', d: 'Build smarter B2B+B2C WooCommerce stores faster with pricing, quotes, AI, and product tables built in.', pts: ['Build B2B stores faster', 'Replace multiple wholesale plugins easily', 'Configure roles, quotes, pricing quickly', 'Deliver modern client-ready solutions', 'Scale stores with flexible features'] },
        { label: 'Growing Ecommerce Brands', icon: 'chart', h: 'Expand from DTC into wholesale', d: 'Expand from direct-to-consumer into wholesale without rebuilding your entire WooCommerce setup.', pts: ['Expand from DTC to wholesale', 'Increase average order value faster', 'Serve retailers, resellers, distributors', 'Automate routine B2B admin tasks', 'Create smoother bulk buying experiences'] },
      ],
    },
    compare: {
      t: 'How it compares to other WooCommerce B2B plugins',
      d: 'One complete, AI-powered B2B suite, instead of stitching together multiple plugins and manual workarounds.',
      rows: [
        ['PO-based checkout', 'Separate plugin or manual invoicing', 'Built-in PO gateway with document upload'],
        ['Automated pricing rules', 'Manual updates or spreadsheets', 'Dynamic Rules engine, runs automatically'],
        ['B2B + B2C selling', 'Separate or limited setup', 'One store for both'],
        ['Admin work', 'Manual updates', 'AI prompt-based management'],
        ['Quote requests', 'Extra plugin often needed', 'Built-in quote workflow'],
        ['Bulk ordering', 'Regular product pages', 'Fast Product Table'],
        ['Wholesale pricing', 'Basic role pricing', 'Role, tiered & bulk pricing'],
        ['Quote conversion', 'Manual follow-ups', 'Quote to order / checkout'],
        ['Store access', 'Basic restrictions', 'Role-based private access'],
        ['Growth insights', 'Limited visibility', 'Advanced B2B dashboard'],
        ['Best fit', 'Simple wholesale setup', 'Complete AI-powered B2B suite'],
      ],
    },
    tiers: [
      { name: 'Basic', sites: 'Single site', price: '$129.99' },
      { name: 'Pro', sites: '3 sites', price: '$199.99', was: '$387', off: '49% off', popular: true },
      { name: 'Agency', sites: '100 sites', price: '$249.99', was: '$1,290' },
    ],
  },
};

// Plugins other than the wholesale one get the same three sections, built only from their own scraped
// highlights/features (no invented claims). EXTRA above overrides any of it with hand-written copy.
// whole sentence if one ends within n chars, else cut at a word
const clip = (s, n) => (s.length <= n ? s : (s.slice(0, n).match(/^.*[.!?](?=\s|$)/) || [s.slice(0, n).replace(/\s+\S*$/, '') + '…'])[0]);
const uniq = (a) => [...new Set(a)];
const OTHER = ['Custom code or an extra plugin', 'Manual work and spreadsheets', 'Not available out of the box'];
const PHASES = ['Essentials', 'Everyday tools', 'Going further'];

function derive(p, d) {
  const hl = (d.highlights || []).map((h) => h.t);
  const ft = (d.features || []).map((f) => f.t);
  const steps = uniq(hl.length >= 3 ? hl : [...hl, ...ft]).slice(0, 9);
  const pool = uniq([...ft, ...hl]);
  if (steps.length < 3 || pool.length < 3) return {};

  const cut = [0, Math.ceil(steps.length / 3), Math.ceil((steps.length * 2) / 3), steps.length];
  const seen = new Set();
  const rows = (d.features || []).filter((f) => f.d && !seen.has(f.d) && seen.add(f.d)).slice(0, 8).map((f, i) => [f.t, OTHER[i % OTHER.length], clip(f.d, 110)]);
  const pts = (k) => Array.from({ length: Math.min(5, pool.length) }, (_, i) => clip(pool[(k * 3 + i) % pool.length], 60));

  return {
    workflow: {
      t: `How ${p.name} works`,
      d: `The core of ${p.name}, grouped by how you use it inside your WooCommerce store.`,
      phases: PHASES.map((t, i) => ({ t, steps: steps.slice(cut[i], cut[i + 1]).map((s) => [clip(s, 70), iconFor(s)]) })),
    },
    audience: {
      t: `Who is ${p.name} for?`,
      d: 'Built for WooCommerce stores of every size, from a single shop to a portfolio of client sites.',
      pick: `Who should get ${p.name}?`,
      tabs: [
        { label: 'Store owners', icon: 'store', h: `Get ${p.name} live without custom development`, d: 'Add it to your WooCommerce store and configure everything from the admin.', pts: pts(0) },
        { label: 'Agencies & developers', icon: 'code', h: 'Set it up for clients, ready to configure', d: 'Ship it on client stores with settings instead of custom code.', pts: pts(1) },
        { label: 'Growing brands', icon: 'chart', h: 'Keep up as your store grows', d: 'Add capability without rebuilding your setup or stacking more plugins.', pts: pts(2) },
        { label: 'Store managers', icon: 'users', h: 'Keep day-to-day work simple', d: 'Manage it from one place in the WooCommerce dashboard.', pts: pts(3) },
      ],
    },
    ...(rows.length >= 3 && {
      compare: {
        t: `How ${p.name} compares`,
        d: 'What you get built in, versus patching it together with custom code and extra plugins.',
        rows: [
          ...rows,
          ['Support & updates', 'Varies by vendor', 'Priority support, updates and a 14-day money-back guarantee'],
          ['Best fit', 'Simple, one-off setups', clip(d.lead || p.desc, 90)],
        ],
      },
    }),
  };
}

export const catalog = plugins.map((p) => {
  const d = raw[p.name] || {};
  return {
    ...p,
    ...d,
    ...derive(p, d),
    ...(EXTRA[p.name] || {}),
    slug: d.slug || slugify(p.name),
    storePage: d.slug ? `https://store.wpexperts.io/products/${d.slug}/` : null,
    heroPoints: d.heroPoints || [],
    highlights: d.highlights || [],
    features: d.features || [],
    faqs: d.faqs || [],
  };
});

export const bySlug = (slug) => catalog.find((p) => p.slug === slug);
export const relatedTo = (p, n = 3) => catalog.filter((x) => x.category === p.category && x.slug !== p.slug).slice(0, n);
export const priceNumber = (p) => (p.price.match(/[\d.]+/) || ['0'])[0];
