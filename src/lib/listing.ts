/**
 * AI Listing Generator — writes origin-led copy from the structured listing fields.
 * Runs fully client-side so the Vendor Portal works on static hosting with no API key.
 */

export interface ListingInput {
  title: string;
  category: string;
  region: string;
  city: string;
  unit: string;
  tags: string;
}

export interface ListingOutput {
  description: string;
  bullets: string[];
  harvest: string;
  storage: string;
  shelfLife: string;
  tags: string[];
}

const CATEGORY_STORY: Record<string, { craft: string; harvest: string; storage: string; shelfLife: string }> = {
  'Gourmet & Pantry': {
    craft: 'small-batch, traditionally prepared and packed at origin',
    harvest: 'Current-season harvest, batch-coded at the sourcing hub',
    storage: 'Store airtight, away from direct sunlight and strong odours',
    shelfLife: 'Best within 9 months of packing',
  },
  'Natural Wellness & Oils': {
    craft: 'cold-processed without synthetic additives',
    harvest: 'Single-origin raw material, pressed in small lots',
    storage: 'Keep sealed in a cool, dark place; refrigerate after opening',
    shelfLife: 'Best within 12 months of pressing',
  },
  'Regional Crafts & Heritage': {
    craft: 'hand-finished by artisans using techniques passed down through generations',
    harvest: 'Artisan batch, individually inspected before dispatch',
    storage: 'Keep dry; dust with a soft cloth. Avoid harsh detergents',
    shelfLife: 'Heirloom quality — no expiry',
  },
  'Textiles & Leather': {
    craft: 'hand-woven and hand-finished in the origin workshop',
    harvest: 'Loom batch, numbered and quality-checked at source',
    storage: 'Store folded in a dry place; air occasionally',
    shelfLife: 'No expiry — crafted to last',
  },
  'Sports & Handcrafted Goods': {
    craft: 'hand-stitched and hand-shaped by Sialkot craft workers',
    harvest: 'Workshop batch, match-grade inspection',
    storage: 'Keep dry and away from prolonged direct heat',
    shelfLife: 'No expiry',
  },
};

const DEFAULT_STORY = {
  craft: 'produced by a verified origin vendor and inspected before dispatch',
  harvest: 'Batch-coded at the sourcing hub',
  storage: 'Store in a cool, dry place',
  shelfLife: 'See pack label',
};

function titleCase(s: string) {
  return s.replace(/\b\w/g, (c) => c.toUpperCase());
}

export function generateListing(input: ListingInput): ListingOutput {
  const story = CATEGORY_STORY[input.category] ?? DEFAULT_STORY;
  const place = [input.city, input.region].filter(Boolean).join(', ') || 'the origin region';
  const name = input.title.trim() || 'This listing';
  const unit = input.unit.trim() || '1 unit';
  const tagSeed = input.tags
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);

  const description = [
    `${name} comes to you directly from ${place}. Sourced through Bokataa's verified origin network, it is ${story.craft}.`,
    `Each ${unit} is packed close to where it was made, so the batch number on your pack traces back to a named producer rather than a distribution warehouse. Expect the character of a real regional product: honest texture, seasonal variation and the kind of detail that only shows up when a maker works at their own scale.`,
    `Bokataa inspects origin documentation before a listing goes live, and every order ships with a traceability passport covering the sourcing hub, batch code and handling specification.`,
  ].join('\n\n');

  const bullets = [
    `Sourced from ${place} through a verified origin vendor`,
    `Sold as ${unit} — ${story.harvest.toLowerCase()}`,
    'Origin Traceability Passport included with every order',
    `Quality checked at the ${input.region || 'regional'} sourcing hub before dispatch`,
    'Packed for transit and backed by Bokataa buyer protection',
  ];

  const derivedTags = [
    ...new Set(
      [
        ...tagSeed,
        input.region,
        input.city,
        input.category,
        'origin-verified',
      ]
        .filter(Boolean)
        .map((t) => titleCase(t.trim())),
    ),
  ].slice(0, 8);

  return {
    description,
    bullets,
    harvest: story.harvest,
    storage: story.storage,
    shelfLife: story.shelfLife,
    tags: derivedTags,
  };
}
