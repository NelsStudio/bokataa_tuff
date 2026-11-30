import type { Country, Currency, Order, Product, Vendor } from '../types';
import { formatMoney, stageIndex } from './format';
import { ORDER_STAGES } from '../types';
import { RATES } from '../data/seed';

export interface AiResult {
  text: string;
  productIds: string[];
  orderId?: string;
  waitlist?: boolean;
  suggestions: string[];
}

export interface AiContext {
  products: Product[];
  orders: Order[];
  vendors: Vendor[];
  countries: Country[];
  currency: Currency;
  activeCountry: string;
}

const REGION_TERMS: Array<{ keys: string[]; region: string; city?: string }> = [
  { keys: ['hunza', 'karimabad', 'gilgit', 'baltistan', 'skardu', 'northern areas'], region: 'Gilgit-Baltistan' },
  { keys: ['multan', 'khewra', 'sargodha', 'bahawalpur', 'lahore', 'faisalabad', 'gujranwala', 'sialkot', 'punjab'], region: 'Punjab' },
  { keys: ['karachi', 'sindh', 'bhit shah', 'hyderabad', 'thatta'], region: 'Sindh' },
  { keys: ['peshawar', 'chitral', 'swat', 'kpk', 'khyber', 'pakhtunkhwa'], region: 'KPK' },
  { keys: ['quetta', 'balochistan', 'zhob', 'panjgur', 'chagai'], region: 'Balochistan' },
];

const CITY_TERMS = [
  'hunza',
  'skardu',
  'multan',
  'khewra',
  'sargodha',
  'bahawalpur',
  'lahore',
  'faisalabad',
  'gujranwala',
  'sialkot',
  'karachi',
  'bhit shah',
  'peshawar',
  'chitral',
  'swat',
  'quetta',
];

const KEYWORD_MAP: Array<{ match: string[]; terms: string[] }> = [
  { match: ['salt', 'himalayan'], terms: ['salt', 'grinder', 'lamp'] },
  { match: ['mango', 'chaunsa', 'preserve', 'jam'], terms: ['mango', 'preserve', 'marmalade'] },
  { match: ['rice', 'basmati', 'biriani', 'biryani rice'], terms: ['rice', 'basmati'] },
  { match: ['tea', 'chai', 'pink tea'], terms: ['chai', 'tea'] },
  { match: ['honey', 'sidr'], terms: ['honey', 'sidr'] },
  { match: ['oil', 'apricot', 'cold pressed', 'cold-pressed'], terms: ['oil', 'apricot'] },
  { match: ['nut', 'nuts', 'walnut', 'almond', 'fig', 'dried fruit', 'apricot'], terms: ['nuts', 'walnut', 'figs', 'apricot', 'dried'] },
  { match: ['shoe', 'shoes', 'footwear', 'chappal', 'khussa', 'sandal'], terms: ['chappal', 'khussa', 'footwear', 'leather'] },
  { match: ['leather'], terms: ['leather'] },
  { match: ['pottery', 'ceramic', 'vase', 'blue pottery'], terms: ['pottery', 'vase', 'blue pottery'] },
  { match: ['cricket', 'sports', 'ball', 'gloves', 'bat'], terms: ['cricket', 'sports', 'gloves', 'ball'] },
  { match: ['shawl', 'embroider', 'textile', 'ajrak', 'fabric', 'wool', 'pakol', 'hat'], terms: ['shawl', 'ajrak', 'textile', 'embroidery', 'wool', 'pakol'] },
  { match: ['spice', 'masala', 'biryani'], terms: ['spice', 'masala', 'biryani'] },
  { match: ['saffron', 'kesar', 'zafran'], terms: ['saffron'] },
  { match: ['organic', 'farm', 'natural', 'clean'], terms: ['organic', 'raw', 'natural'] },
  { match: ['gift', 'hamper', 'present'], terms: ['gift', 'hamper', 'box'] },
  { match: ['wellness', 'skincare', 'beauty'], terms: ['wellness', 'skincare', 'oil', 'honey'] },
];

function detectCurrency(q: string, fallback: Currency): Currency {
  if (/\b(sar|riyal|saudi riyal)\b/i.test(q)) return 'SAR';
  if (/\b(usd|dollar|\$)\b/i.test(q)) return 'USD';
  if (/\b(pkr|rupees?|rs\.?)\b/i.test(q)) return 'PKR';
  return fallback;
}

function parseBudget(q: string, currency: Currency): number | null {
  const patterns = [
    /(?:under|below|less than|upto|up to|max|maximum|budget of|within)\s*(?:rs\.?|pkr|sar|usd|\$)?\s*([0-9][0-9,.]*)/i,
    /(?:rs\.?|pkr|sar|usd|\$)\s*([0-9][0-9,.]*)/i,
  ];
  for (const p of patterns) {
    const m = q.match(p);
    if (m) {
      const raw = Number(m[1].replace(/,/g, ''));
      if (!Number.isFinite(raw) || raw <= 0) continue;
      return raw / RATES[currency];
    }
  }
  return null;
}

function scoreProduct(p: Product, opts: { region?: string; city?: string; terms: string[]; vendorBrand: string }) {
  let score = 0;
  if (opts.region && p.region === opts.region) score += 6;
  if (opts.city && p.city.toLowerCase() === opts.city) score += 5;
  for (const term of opts.terms) {
    const t = term.toLowerCase();
    if (p.title.toLowerCase().includes(t)) score += 4;
    if (p.category.toLowerCase().includes(t)) score += 2;
    if (p.tags.some((tag) => tag.toLowerCase().includes(t))) score += 2;
    if (p.description.toLowerCase().includes(t)) score += 1;
    if (opts.vendorBrand.toLowerCase().includes(t)) score += 2;
  }
  score += p.rating * 0.6;
  if (p.featured) score += 0.8;
  return score;
}

export function askBokataa(query: string, ctx: AiContext): AiResult {
  const q = query.trim();
  const baseSuggestions = [
    'Show me organic items from Hunza under PKR 3,000',
    'Compare your Basmati rice options',
    'Track order BKT-PK-84920',
    'When is Saudi Arabia launching?',
  ];

  if (!q) {
    return {
      text: 'I am the Bokataa Origin Concierge. Ask me to find products by country, region, craft or budget, compare options, or track an order.',
      productIds: [],
      suggestions: baseSuggestions,
    };
  }

  // 1. Order tracking
  const trackingMatch = q.match(/BKT-[A-Za-z]{2}-\d{3,6}/i);
  const wantsTracking = /\btrack\b|\bwhere is\b|\bstatus of\b|\border\b/i.test(q);
  if (trackingMatch || (wantsTracking && /\d{4,}/.test(q))) {
    const rawId = trackingMatch ? trackingMatch[0].toUpperCase() : null;
    const digits = !rawId ? (q.match(/\d{4,6}/) || [])[0] : null;
    const order = ctx.orders.find(
      (o) =>
        (rawId && o.trackingId.toUpperCase() === rawId) ||
        (digits && (o.trackingId.endsWith(digits) || o.id.endsWith(digits))),
    );
    if (order) {
      const idx = stageIndex(order);
      const latest = order.timeline[order.timeline.length - 1];
      const stageLabel = order.status === 'CANCELLED' ? 'Cancelled' : ORDER_STAGES[idx] ?? order.status;
      return {
        text: `Order ${order.trackingId} is currently **${stageLabel.replace(/_/g, ' ')}** (step ${Math.max(
          idx + 1,
          0,
        )} of ${ORDER_STAGES.length}).\n\nCustomer: ${order.customerName} · ${order.city}\nCourier: ${order.courier}\nRider: ${order.rider}\nLast update: ${latest ? latest.note : 'Awaiting first scan'}\nOrder value: ${formatMoney(
          order.total,
          ctx.currency,
        )}\n\nI have attached the live tracking panel below — courier milestones update in real time as the vendor advances the parcel.`,
        productIds: order.items.map((i) => i.productId).slice(0, 3),
        orderId: order.id,
        suggestions: ['Track another order', 'Show me bestsellers from Lahore', 'Compare your honey options'],
      };
    }
    if (rawId) {
      return {
        text: `I could not find **${rawId}** in the live order database. Bokataa tracking IDs look like BKT-PK-84920. Check the digits, or open the Order Tracker in the top bar to search by email.`,
        productIds: [],
        suggestions: ['Track order BKT-PK-84920', 'Show me bestsellers', 'When is Saudi Arabia launching?'],
      };
    }
  }

  // 2. Country expansion
  if (/saudi|riyadh|jeddah|al-ahsa|taif|khawlani|sidr|launch|expansion|when.*open|coming soon/i.test(q)) {
    const sa = ctx.countries.find((c) => c.code === 'SA');
    const status = sa?.status ?? 'COMING_SOON';
    if (status === 'LIVE') {
      return {
        text: 'Saudi Arabia is **live right now** on Bokataa. The first Saudi drop covers Al-Ahsa Khalas dates, Taif rosewater, Khawlani mountain coffee, Sidr honey and Najdi Sadu crafts. Switch your country selector to 🇸🇦 to browse it.',
        productIds: [],
        suggestions: ['Show me Saudi dates', 'Compare your honey options', 'Track order BKT-PK-84920'],
      };
    }
    const cats = sa?.comingSoonCategories ?? [];
    return {
      text: `Saudi Arabia is the **next Bokataa launch** and is currently marked *${
        status === 'MAINTENANCE' ? 'in maintenance' : 'coming soon'
      }*. We are onboarding origin-verified producers for:\n\n${cats
        .map((c) => `- ${c}`)
        .join('\n')}\n\nJoin the early access list and I will register you for launch-day pricing and first access to the first drops.`,
      productIds: [],
      waitlist: true,
      suggestions: ['Notify me about Saudi Arabia', 'Show me Pakistani honey instead', 'What is live now?'],
    };
  }

  // 3. Comparison
  const currency = detectCurrency(q, ctx.currency);
  const budget = parseBudget(q, currency);
  const regionHit = REGION_TERMS.find((r) => r.keys.some((k) => q.toLowerCase().includes(k)));
  const cityHit = CITY_TERMS.find((c) => q.toLowerCase().includes(c));
  const keywordSets = KEYWORD_MAP.filter((k) => k.match.some((m) => q.toLowerCase().includes(m)));
  const terms = Array.from(new Set(keywordSets.flatMap((k) => k.terms)));

  const vendorBrand = (p: Product) => ctx.vendors.find((v) => v.id === p.vendorId)?.brand ?? '';

  let pool = ctx.products.filter((p) => p.published && p.country === ctx.activeCountry);
  if (pool.length === 0) pool = ctx.products.filter((p) => p.published);

  if (regionHit) pool = pool.filter((p) => p.region === regionHit.region);
  if (cityHit) {
    const cityPool = pool.filter((p) => p.city.toLowerCase() === cityHit);
    if (cityPool.length) pool = cityPool;
  }
  if (budget) {
    const budgetPool = pool.filter((p) => p.price <= budget);
    if (budgetPool.length) pool = budgetPool;
  }
  if (terms.length) {
    const termPool = pool.filter((p) =>
      terms.some(
        (t) =>
          p.title.toLowerCase().includes(t) ||
          p.tags.some((tag) => tag.toLowerCase().includes(t)) ||
          p.category.toLowerCase().includes(t),
      ),
    );
    if (termPool.length) pool = termPool;
  }

  const ranked = [...pool]
    .map((p) => ({ p, score: scoreProduct(p, { region: regionHit?.region, city: cityHit, terms, vendorBrand: vendorBrand(p) }) }))
    .sort((a, b) => b.score - a.score)
    .map((x) => x.p);

  const isCompare = /compare|versus|\bvs\b|difference|which.*better|options/i.test(q);
  const results = ranked.slice(0, isCompare ? 3 : 4);
  const scopeBits: string[] = [];
  if (regionHit) scopeBits.push(regionHit.region);
  if (cityHit) scopeBits.push(cityHit);
  if (budget) scopeBits.push(`under ${formatMoney(budget, currency)}`);
  const scope = scopeBits.length ? ` in ${scopeBits.join(' · ')}` : '';

  if (results.length === 0) {
    return {
      text: `I searched the live ${ctx.activeCountry === 'PK' ? 'Pakistan' : ctx.activeCountry} catalog${scope} and found no exact match. Try widening the budget, or I can show you what is trending from that origin.`,
      productIds: [],
      suggestions: baseSuggestions,
    };
  }

  if (isCompare && results.length >= 2) {
    const [a, b] = results;
    const lines = [
      `Here is how the top ${results.length} origin matches compare:`,
      '',
      `**${a.title}** — ${formatMoney(a.price, ctx.currency)} · ${a.unit} · ${a.rating}★ (${a.reviewsCount}) · ${a.region}`,
      `• ${a.bullets[0] ?? a.description.slice(0, 90)}`,
      '',
      `**${b.title}** — ${formatMoney(b.price, ctx.currency)} · ${b.unit} · ${b.rating}★ (${b.reviewsCount}) · ${b.region}`,
      `• ${b.bullets[0] ?? b.description.slice(0, 90)}`,
      '',
      `Pick **${a.title}** for the higher-rated origin and shorter shelf story; pick **${b.title}** if ${
        b.price < a.price ? 'budget and volume' : 'a different regional profile'
      } matters more. Both carry a verifiable batch card.`,
    ];
    return {
      text: lines.join('\n'),
      productIds: results.map((r) => r.id),
      suggestions: ['Add the top pick to my cart', 'Show me something under PKR 2,000', 'Which vendor is most rated?'],
    };
  }

  const lead = results[0];
  const originLabels = Array.from(new Set(results.map((r) => `${r.city}, ${r.region}`))).join(' · ');
  const text = `I found ${results.length} verified origin ${
    results.length === 1 ? 'match' : 'matches'
  }${scope} on the live ${ctx.activeCountry === 'PK' ? 'Pakistan' : ctx.activeCountry} storefront.\n\n${results
    .map(
      (p) =>
        `**${p.title}** — ${formatMoney(p.price, ctx.currency)} · ${p.unit}\n${p.region} · ${stars(
          p.rating,
        )} ${p.rating} (${p.reviewsCount} verified reviews) · ${p.stock > 0 ? `${p.stock} in stock` : 'Restocking'}`,
    )
    .join(
      '\n\n',
    )}\n\nTop pick: **${lead.title}** from ${originLabels}. Every listing has a batch card and origin seal, so you can trace it before you buy.`
  return {
    text,
    productIds: results.map((r) => r.id),
    suggestions: ['Add the top pick to my cart', 'Compare the top two', 'Show me gift boxes'],
  };
}

function stars(rating: number): string {
  return '★'.repeat(Math.round(rating)) + '☆'.repeat(5 - Math.round(rating));
}

/**
 * Optional provider adapter. If an API key is present the app asks the provider
 * for a short narrative; catalogue grounding, product cards and Add-to-Cart are
 * always resolved locally so the assistant never invents inventory.
 */
export async function askProvider(
  query: string,
  ctx: AiContext,
  key: string,
  provider: 'openai' | 'gemini',
): Promise<string | null> {
  const grounded = askBokataa(query, ctx);
  const catalogDigest = grounded.productIds
    .map((id) => ctx.products.find((p) => p.id === id))
    .filter(Boolean)
    .map((p) => `${p!.title} | ${p!.region} | PKR ${p!.price}`)
    .join('\n');
  const system =
    'You are the Bokataa Origin Concierge. Answer in under 90 words using ONLY the catalogue facts provided. Never invent products or prices.';
  const user = `Shopper question: ${query}\n\nCatalogue matches:\n${catalogDigest}\n\nLocal assistant draft: ${grounded.text}`;
  try {
    if (provider === 'openai') {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [
            { role: 'system', content: system },
            { role: 'user', content: user },
          ],
          temperature: 0.4,
          max_tokens: 260,
        }),
      });
      if (!res.ok) return null;
      const data = await res.json();
      return data?.choices?.[0]?.message?.content ?? null;
    }
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${encodeURIComponent(
        key,
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: `${system}\n\n${user}` }] }],
        }),
      },
    );
    if (!res.ok) return null;
    const data = await res.json();
    return data?.candidates?.[0]?.content?.parts?.[0]?.text ?? null;
  } catch {
    return null;
  }
}
