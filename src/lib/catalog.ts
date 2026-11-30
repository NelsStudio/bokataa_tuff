/**
 * Editorial metadata for the discovery layer: category landing pages, regional
 * origin pages and the curated boxes used on /collections. Product data itself
 * stays in the store — this file only supplies the story around it.
 */

export interface CategoryMeta {
  slug: string;
  label: string;
  eyebrow: string;
  headline: string;
  blurb: string;
  highlights: string[];
  chips: string[];
  motif: string;
  palette: string;
}

export const CATEGORIES: CategoryMeta[] = [
  {
    slug: 'regional-crafts-heritage',
    label: 'Regional Crafts & Heritage',
    eyebrow: 'Hands, not factories',
    headline: 'Craft that still remembers the hand that made it',
    blurb:
      'Multani blue pottery, indigo ajrak, Chitrali wool and Sialkot leather. Every piece is made in a workshop we can name, by makers whose family has held the craft for generations.',
    highlights: [
      'Workshop-level traceability on every listing',
      'Natural dyes and hand-blocked or hand-thrown finishes',
      'Packed with a maker card and batch passport',
    ],
    chips: ['pottery', 'ajrak', 'handmade', 'heritage', 'leather'],
    motif: 'pottery',
    palette: 'cobalt',
  },
  {
    slug: 'gourmet-pantry',
    label: 'Gourmet & Pantry',
    eyebrow: 'Harvest to pantry',
    headline: 'The pantry of a country, sealed at the source',
    blurb:
      'Chaunsa mango preserve, Hunza apricots, Kunri chilli, Sidr honey and single-origin saffron. Harvest dates travel with every jar, so you know exactly which window you are eating.',
    highlights: [
      'Harvest window and batch lot printed on the label',
      'No blending across districts or seasons',
      'Cold-chain and food-grade packing on dispatch',
    ],
    chips: ['honey', 'preserve', 'spice', 'tea', 'dry fruit', 'saffron'],
    motif: 'mango',
    palette: 'amber',
  },
  {
    slug: 'natural-wellness-oils',
    label: 'Natural Wellness & Oils',
    eyebrow: 'Cold-pressed at origin',
    headline: 'Oils and remedies pressed where the tree grows',
    blurb:
      'Apricot kernel, walnut and black seed oils pressed in village mills, plus herbal infusions from Swat and Chitral. Minimal processing, dated pressing runs, no refill blending.',
    highlights: [
      'Cold-pressed in small village batches',
      'Pressing date and mill named on the batch card',
      'Glass, UV-safe bottles with sealed caps',
    ],
    chips: ['oil', 'cold-pressed', 'wellness', 'herbal', 'natural'],
    motif: 'oil',
    palette: 'gold',
  },
  {
    slug: 'textiles-leather',
    label: 'Textiles & Leather',
    eyebrow: 'Loom and tannery',
    headline: 'Cloth and leather with a district on the label',
    blurb:
      'Hand-loomed shawls, block-printed ajrak, Sindhi ralli quilts and Sialkot leather. Natural fibre, hand finishing and a maker named on the passport.',
    highlights: [
      'Hand-loomed or hand-finished, never factory seconds',
      'Natural dye lots with slight, honest variation',
      'Care card written for the specific fibre',
    ],
    chips: ['textile', 'shawl', 'leather', 'cotton', 'wool', 'block print'],
    motif: 'ajrak',
    palette: 'indigoDeep',
  },
  {
    slug: 'sports-handcrafted-goods',
    label: 'Sports & Handcrafted Goods',
    eyebrow: 'Sialkot standard',
    headline: 'Match-grade gear, stitched by hand',
    blurb:
      'Sialkot footballs, gloves and boxing kit built in the same cluster that supplies international leagues — plus handcrafted goods from the same workshops.',
    highlights: [
      'Hand-stitched panels and reinforced bladders',
      'Workshop and batch listed on every item',
      'Tested for shape and weight retention before dispatch',
    ],
    chips: ['sports', 'football', 'gloves', 'handcrafted', 'training'],
    motif: 'leather',
    palette: 'clay',
  },
];

export const REGIONS: Array<{
  slug: string;
  label: string;
  tagline: string;
  heritage: string;
  hubs: string[];
  signature: string[];
  motif: string;
  palette: string;
  accent: string;
}> = [
  {
    slug: 'punjab',
    label: 'Punjab',
    tagline: 'Aged basmati, Multani cobalt and Khewra salt',
    heritage:
      'Punjab is where the country eats, builds and decorates. Multan still throws blue pottery by hand, Sargodha picks citrus at first light, and Khewra sends pink salt up from the world’s second-largest mine.',
    hubs: ['Lahore', 'Multan', 'Sialkot', 'Sargodha', 'Khewra'],
    signature: ['Multani blue pottery', 'Chaunsa mango preserve', 'Khewra pink salt'],
    motif: 'pottery',
    palette: 'cobalt',
    accent: 'from-[#123c56] via-[#1d5a72] to-forest',
  },
  {
    slug: 'sindh',
    label: 'Sindh',
    tagline: 'Indigo ajrak, Kunri chilli and Karachi spice houses',
    heritage:
      'Sindh’s craft is rhythm: block, dye, dry, repeat. Ajrak is printed on both sides by hand in Bhit Shah, while Kunri supplies one of the hottest chillies on earth to spice houses in Karachi.',
    hubs: ['Karachi', 'Bhit Shah', 'Hyderabad', 'Kunri'],
    signature: ['Hand-blocked ajrak', 'Kunri chilli masala', 'Sindhi ralli quilt'],
    motif: 'ajrak',
    palette: 'indigoDeep',
    accent: 'from-[#1e1b4b] via-[#312e81] to-forest',
  },
  {
    slug: 'kpk',
    label: 'KPK',
    tagline: 'Sidr honey, pink chai and Chitrali wool',
    heritage:
      'Khyber Pakhtunkhwa is mountain and bazaar. Sidr honey is harvested from wild ber trees, Kashmiri chai is salted and pink, and Chitrali looms produce wool that holds its shape for decades.',
    hubs: ['Peshawar', 'Chitral', 'Swat', 'Mardan'],
    signature: ['Sidr honey', 'Kashmiri pink chai', 'Chitrali wool shawl'],
    motif: 'chappal',
    palette: 'clay',
    accent: 'from-[#4a2418] via-[#7c3f24] to-forest',
  },
  {
    slug: 'gilgit-baltistan',
    label: 'Gilgit-Baltistan',
    tagline: 'Hunza apricot, Skardu saffron and emerald terraces',
    heritage:
      'At 2,400 metres the harvest is short and intense. Hunza apricots are sun-dried on rooftops, walnuts are cracked by hand, and Skardu grows saffron in soil that spends winter under snow.',
    hubs: ['Hunza', 'Skardu', 'Gilgit', 'Nagar'],
    signature: ['Cold-pressed apricot oil', 'Hand-cracked walnuts', 'Skardu saffron'],
    motif: 'apricot',
    palette: 'gold',
    accent: 'from-[#5b3a0e] via-[#8a5a12] to-forest',
  },
  {
    slug: 'balochistan',
    label: 'Balochistan',
    tagline: 'Zhob figs, Panjgur almonds and desert dry fruit',
    heritage:
      'Balochistan dries fruit the slow way — sun, shade, then hand grading. Quetta’s dry-fruit bazaars still sort almonds and figs by hand before anything is boxed for travel.',
    hubs: ['Quetta', 'Zhob', 'Panjgur', 'Kalat'],
    signature: ['Zhob fig selection', 'Quetta dry fruit box', 'Panjgur almonds'],
    motif: 'figs',
    palette: 'sand',
    accent: 'from-[#5a3d14] via-[#8a6420] to-forest',
  },
];

export function categoryBySlug(slug: string): CategoryMeta | undefined {
  return CATEGORIES.find((c) => c.slug === slug);
}

export function regionBySlug(slug: string): (typeof REGIONS)[number] | undefined {
  return REGIONS.find((r) => r.slug === slug);
}

/** Category label → landing page path, with a readable slug fallback. */
export function categoryPath(label: string): string {
  const meta = CATEGORIES.find((c) => c.label === label);
  if (meta) return `/category/${meta.slug}`;
  return `/shop?category=${encodeURIComponent(label)}`;
}

/** Region label → landing page path, with a readable slug fallback. */
export function regionPath(label: string): string {
  const meta = REGIONS.find((r) => r.label === label);
  if (meta) return `/region/${meta.slug}`;
  return `/shop?region=${encodeURIComponent(label)}`;
}

export interface OriginBox {
  id: string;
  title: string;
  tagline: string;
  region: string;
  discount: number;
}

export const ORIGIN_BOXES: OriginBox[] = [
  { id: 'box-hunza', title: 'The Hunza Mountain Wellness Box', tagline: 'Apricot oil, walnuts and sun-dried fruit from one valley', region: 'Gilgit-Baltistan', discount: 0.12 },
  { id: 'box-multan', title: 'Royal Multan Pantry & Craft Set', tagline: 'Blue pottery, Chaunsa preserve and a serving piece', region: 'Punjab', discount: 0.1 },
  { id: 'box-lahore', title: 'Lahore Heritage Gift Hamper', tagline: 'Ajrak, hand-loomed shawl and citrus marmalade', region: 'Punjab', discount: 0.08 },
  { id: 'box-karachi', title: 'Sindh Spice & Indigo Box', tagline: 'Kunri chilli, ajrak and Karachi spice blends', region: 'Sindh', discount: 0.1 },
  { id: 'box-quetta', title: 'Quetta Dry Fruit Celebration Box', tagline: 'Figs, almonds and apricots graded by hand', region: 'Balochistan', discount: 0.09 },
];

/** Deterministic flash-drop deadline: the next local midnight. */
export function nextDropDeadline(from = new Date()): number {
  const end = new Date(from);
  end.setHours(24, 0, 0, 0);
  return end.getTime();
}

export function formatCountdown(ms: number): string {
  const clamped = Math.max(0, ms);
  const total = Math.floor(clamped / 1000);
  const h = String(Math.floor(total / 3600)).padStart(2, '0');
  const m = String(Math.floor((total % 3600) / 60)).padStart(2, '0');
  const s = String(total % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}
