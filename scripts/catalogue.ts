/* ===========================================================================
   SEED CATALOGUE  —  GENERATED, DO NOT EDIT BY HAND

   Source : scripts/data/shopify-products.json (snapshot of azmiq.com/products.json)
            + the leather line, authored in scripts/build-catalogue.ts
   Rebuild: npm run catalogue:build

   The 13 copper products are exactly those on azmiq.com — nothing added; their
   prices, compare-at prices, variants and descriptions come from the live store.
   The 3 leather jackets are authored in the build script. All imagery lives in
   public/images/products/<slug>/. Edit products in the admin panel once the
   site is running; re-running the build overwrites this file.

   Hand edits since the last build (carry them over if you rebuild): the
   rebranded names, the photo refresh (removed and reordered gallery images)
   and the Shoes category with its two Kolhapuri chappals, seeded as drafts,
   and the Toys category with the Bluebell squishy cow.
   Live databases get the same changes from db/migrations.
   =========================================================================== */

export type SeedVariant = {
  sku: string;
  title: string;
  capacityMl?: number;
  priceGbp: number;      // pence
  compareAtGbp?: number; // pence
  inventory: number;
};

export type SeedImage = {
  file: string;   // path under /public
  alt: string;
  kind: string;   // hero | macro | lifestyle | scale | gallery
  width: number;
  height: number;
};

export type SeedProduct = {
  slug: string;
  title: string;
  seoTitle: string;
  /** The grey text under the title in Google. Falls back to the summary. */
  seoDescription?: string;
  subtitle: string;
  summary: string;
  description: string;
  wellnessStory?: string;
  careInstructions: string | null;
  /** Overrides the category default ("100% pure copper" / acacia). */
  material?: string;
  /** Drinkware is food-grade; apparel is not. Defaults to true. */
  foodGrade?: boolean;
  /** Made by hand. Defaults to true; bought-in toys are not. */
  handcrafted?: boolean;
  finish: string;
  dimensions: string | null;
  weightGrams: number | null;
  capacityMl?: number;
  leakProof: boolean;
  categories: string[];
  featured?: boolean;
  /** Seeded as "active" unless set; new lines start as drafts. */
  status?: "draft" | "active";
  position: number;
  images: SeedImage[];
  variants: SeedVariant[];
};

const LACQUERED_CARE = "Outside: wipe with a soft damp cloth and dry. Do not use lemon, salt, vinegar or abrasives on the outside, as they can damage the lacquer.\n\nInside: the bare copper will darken naturally. Clean it with lemon and salt, then rinse thoroughly and dry.\n\nHand wash only, never in a dishwasher. Dry it fully before storing, with any cap or lid off so air can circulate.";
const COPPER_CARE = "Hand wash only, in warm water with a little mild soap. Copper is a living metal: it darkens as it ages, and that patina is a sign of authenticity rather than a fault.\n\nTo bring back the shine, cut a lemon in half, dip it in salt and work it gently over the surface, then rinse thoroughly and dry with a soft cloth. A paste of equal parts flour, salt and white vinegar does the same job on heavier tarnish.\n\nNever put copper in a dishwasher, never use abrasive scourers or bleach, and dry it fully before storing. Store with the cap off so air can circulate.";

const ACACIA_CARE = "Hand wash in warm soapy water and dry immediately — never leave acacia to soak, and never put it in a dishwasher.\n\nEvery few weeks, rub in a thin coat of food-safe mineral oil with a soft cloth, leave it overnight and wipe away the excess. This keeps the grain sealed and stops it drying out or splitting.";

const LEATHER_CARE = "Genuine leather is a natural material and softens and develops a patina with wear — that is the point of it.\n\nWipe with a dry or barely damp cloth. Every few months, work a small amount of leather conditioner in with a soft cloth and buff off the excess. Keep it away from prolonged rain and direct heat; if it does get wet, let it dry naturally, away from a radiator.\n\nStore on a wide or padded hanger so the shoulders hold their shape. Do not wash, tumble dry or dry-clean.";

const KOLHAPURI_CARE = "Wipe with a soft, dry cloth after wearing. Kolhapuri leather is a natural material: it softens and moulds to your foot with wear, and darkens a little with age.\n\nKeep them out of heavy rain. If they get wet, stuff them with paper and let them dry naturally, away from a radiator or direct sun. Every couple of months, rub in a little leather conditioner or a drop of coconut oil with a soft cloth.\n\nThe first few wears can feel firm while the leather breaks in; that is normal.";

export const CATEGORIES = [
  {
    slug: "copper-water-bottles",
    menuLabel: "Copperware",
    showInMenu: true,
    title: "Copper Water Bottles",
    subtitle: "Tamra jal, every morning",
    description: "Handcrafted 100% pure copper bottles — hammered, hand-etched, matte and dual-finish, from 500ml to 950ml. Bare copper inside, protective lacquer outside and leak-proof, made for the Ayurvedic practice of storing water overnight.",
  },
  {
    slug: "copper-jugs-pitchers",
    menuLabel: "Jugs & Pitchers",
    showInMenu: true,
    title: "Copper Jugs & Pitchers",
    subtitle: "For the table, and for the night",
    description: "Generous copper jugs and lidded pitchers, hand-hammered by artisans who have worked the metal for generations. Beautiful enough for the table, practical enough for the bedside.",
  },
  {
    slug: "wellness-gift-sets",
    menuLabel: "Gifts",
    showInMenu: true,
    title: "Wellness Gift Sets",
    subtitle: "Complete, and considered",
    description: "Matched sets of jug, bottle and tumblers — the traditional way copper is served, and the gift people remember. Our best value per piece.",
  },
  {
    slug: "copper-accessories",
    menuLabel: null,
    showInMenu: false,
    title: "Copper Accessories",
    subtitle: "The quieter objects",
    description: "Solid copper pieces for the daily ritual — drop-in copper balls that bring the benefits of a copper vessel to the glass bottle you already own.",
  },
  {
    slug: "kitchen-utensils",
    menuLabel: "Kitchen",
    showInMenu: true,
    title: "Kitchen Utensils",
    subtitle: "Warm grain, honest tools",
    description: "Utensils turned from sustainably sourced acacia — dense, close-grained, non-stick safe and warm against copper.",
  },
  {
    slug: "leather-jackets",
    menuLabel: "Leather",
    showInMenu: true,
    title: "Leather",
    subtitle: "Genuine leather, made to last",
    description: "Genuine leather outerwear in clean, modern cuts — a café-racer jacket for men, and belted double-breasted trenches for women in black and deep burgundy. Full-grain hide, a soft full lining, a tailored fit. Five sizes, S to XXL.",
  },
  {
    slug: "shoes",
    menuLabel: "Shoes",
    showInMenu: true,
    title: "Shoes",
    subtitle: "Kolhapuri chappals, handmade",
    description: "Kolhapuri chappals for men and women: open-toe leather sandals cut, stitched and braided by hand in the tradition of Kolhapur, India. Comfortable on a hot day, smart enough for a wedding.",
  },
  {
    slug: "toys",
    menuLabel: "Toys",
    showInMenu: true,
    title: "Toys",
    subtitle: "Small joys to squeeze and give",
    description: "Fun little toys for desks, pockets and party bags. Soft to squeeze, easy to give and priced as a small treat.",
  },
];

export const CATALOGUE: SeedProduct[] = [
  {
    slug: "azmiq-pure-copper-balls-handmade-with-cotton-pouch",
    title: "Bindu · Pure Copper Water Pearls",
    seoTitle: "Pure Copper Balls for Water Bottles – Handmade",
    seoDescription: "Handmade pure copper balls for your glass water bottle, for copper water the Ayurvedic way. Reusable, with a cotton pouch. UK delivery.",
    subtitle: "Pure copper, wherever you go.",
    summary: "Handmade pure copper pearls for the glass bottle you already own, with a cotton pouch to carry them.",
    description: "Enjoy the ancient practice of storing drinking water in copper with AZMIQ's handcrafted Pure Copper Balls. Simply drop them into your glass water bottle to infuse your water with the natural benefits of copper — the traditional way, reimagined for everyday modern life.\n\n• 100% Pure Copper – Made from solid copper, free from alloys or coatings\n\n• Handmade – Crafted by skilled artisans with precision and care\n\n• Reusable – Designed for daily use, built to last\n\n• Lightweight & Portable – Easy to carry anywhere, perfect for travel\n\n• Cotton Pouch Included – Comes with a premium cotton drawstring pouch for safe storage and travel\n\nA beautiful wellness gift or a daily ritual upgrade — these copper balls are as elegant as they are functional.",
    careInstructions: COPPER_CARE,
    finish: "Solid pure copper",
    weightGrams: null,
    dimensions: null,
    leakProof: false,
    categories: ["copper-accessories", "copper-water-bottles"],
    position: 0,
    images: [
      { file: "/images/products/azmiq-pure-copper-balls-handmade-with-cotton-pouch/00-ball_1.png", alt: "AZMIQ Pure Copper Balls – Handmade with Cotton Pouch, photographed on warm linen", kind: "hero", width: 417, height: 514 },
      { file: "/images/products/azmiq-pure-copper-balls-handmade-with-cotton-pouch/01-ball2.png", alt: "Close-up of the surface texture on the AZMIQ Pure Copper Balls – Handmade with Cotton Pouch", kind: "macro", width: 496, height: 517 },
      { file: "/images/products/azmiq-pure-copper-balls-handmade-with-cotton-pouch/02-ball3.png", alt: "AZMIQ Pure Copper Balls – Handmade with Cotton Pouch in use", kind: "lifestyle", width: 524, height: 507 },
      { file: "/images/products/azmiq-pure-copper-balls-handmade-with-cotton-pouch/03-ball4.png", alt: "AZMIQ Pure Copper Balls – Handmade with Cotton Pouch shown for scale", kind: "scale", width: 354, height: 518 },
      { file: "/images/products/azmiq-pure-copper-balls-handmade-with-cotton-pouch/04-ball5.png", alt: "AZMIQ Pure Copper Balls – Handmade with Cotton Pouch — view 5", kind: "gallery", width: 384, height: 517 },
      { file: "/images/products/azmiq-pure-copper-balls-handmade-with-cotton-pouch/05-ball7.png", alt: "AZMIQ Pure Copper Balls – Handmade with Cotton Pouch — view 6", kind: "gallery", width: 407, height: 498 },
    ],
    variants: [
      { sku: "AZMIQ-PURCOPBALHANWITCOTPO", title: "Standard", priceGbp: 2500, compareAtGbp: 3500, inventory: 40 },
    ],
  },
  {
    slug: "azmiq-pure-copper-water-bottle-500ml",
    title: "Prana Petite · Signature Copper Bottle, 500ml",
    seoTitle: "Pure Copper Water Bottle 500ml – Leak-Proof",
    seoDescription: "Handmade 500ml water bottle in 100% pure copper, unlined and leak-proof. A slim Ayurvedic copper bottle for every day. Free UK delivery.",
    subtitle: "Small in size. Grand in ritual.",
    summary: "The everyday bottle in 100% pure copper: smooth, seamless and leak-proof, sized to go everywhere with you.",
    description: "Its smooth, polished finish and minimalist silhouette make it as elegant on your desk as it is in your gym bag. Fill it the night before, wake up to naturally copper-charged water, and feel the difference.\n\n• 100% Pure Copper Body – No lining or coating inside; pure copper in direct contact with your water for maximum Ayurvedic benefit\n\n• Handmade Plain Finish – Clean, smooth, and polished for a premium, understated look\n\n• 500ml Capacity – The ideal size for daily hydration at home, work, or on the go\n\n• Leakproof Cap – Secure, food-grade sealing component for a reliable, leak-resistant closure\n\n• Lightweight & Portable – Easy to carry in any bag or bottle holder\n\nDrink pure. Live well. The AZMIQ way.",
    wellnessStory: "Carry the ancient wisdom of Ayurveda wherever you go. The AZMIQ Pure Copper Water Bottle is a sleek, handcrafted 500ml bottle made entirely from pure copper — designed for those who take their wellness seriously without compromising on style.\n\nStoring water in a copper vessel overnight — known as Tamra Jal — is a centuries-old Ayurvedic practice. Copper naturally ionises the water, which is believed to support digestion, boost immunity, and promote overall vitality.",
    careInstructions: LACQUERED_CARE,
    finish: "Smooth pure copper",
    capacityMl: 500,
    weightGrams: null,
    dimensions: null,
    leakProof: true,
    categories: ["copper-water-bottles"],
    featured: true,
    position: 1,
    images: [
      { file: "/images/products/azmiq-pure-copper-water-bottle-500ml/00-500_ml_bottle.png", alt: "AZMIQ Pure Copper Water Bottle 500ml, photographed on warm linen", kind: "hero", width: 1254, height: 1254 },
      { file: "/images/products/azmiq-pure-copper-water-bottle-500ml/01-500_ml_hand_holding.png", alt: "Close-up of the surface texture on the AZMIQ Pure Copper Water Bottle 500ml", kind: "macro", width: 1122, height: 1402 },
      { file: "/images/products/azmiq-pure-copper-water-bottle-500ml/02-500ml_with_measurement.png", alt: "AZMIQ Pure Copper Water Bottle 500ml in use", kind: "lifestyle", width: 908, height: 1731 },
      { file: "/images/products/azmiq-pure-copper-water-bottle-500ml/03-pomelli_photoshoot-1.png", alt: "AZMIQ Pure Copper Water Bottle 500ml shown for scale", kind: "scale", width: 768, height: 1365 },
      { file: "/images/products/azmiq-pure-copper-water-bottle-500ml/04-pomelli_photoshoot-2.png", alt: "AZMIQ Pure Copper Water Bottle 500ml — view 5", kind: "gallery", width: 768, height: 1365 },
      { file: "/images/products/azmiq-pure-copper-water-bottle-500ml/05-pomelli_photoshoot-3.png", alt: "AZMIQ Pure Copper Water Bottle 500ml — view 6", kind: "gallery", width: 768, height: 1365 },
      { file: "/images/products/azmiq-pure-copper-water-bottle-500ml/06-pomelli_photoshoot-4.png", alt: "AZMIQ Pure Copper Water Bottle 500ml — view 7", kind: "gallery", width: 768, height: 1365 },
      { file: "/images/products/azmiq-pure-copper-water-bottle-500ml/08-copper_oxidation.png", alt: "AZMIQ Pure Copper Water Bottle 500ml — view 9", kind: "gallery", width: 1254, height: 1254 },
    ],
    variants: [
      { sku: "AZMIQ-CWB-500", title: "Standard", capacityMl: 500, priceGbp: 2500, compareAtGbp: 3200, inventory: 40 },
    ],
  },
  {
    slug: "hammered-copper-jug",
    title: "Maison Ganga · Hand-Hammered Copper Jug",
    seoTitle: "Hammered Copper Jug – 100% Pure Copper Pitcher",
    seoDescription: "Hand-hammered jug in 100% pure copper with a fitted lid, for drinking water the Ayurvedic way. A beautiful table piece and a lovely gift.",
    subtitle: "The heart of every table.",
    summary: "A lidded, hand-hammered jug in pure copper, poured at breakfast and admired all day.",
    description: "• Pure Copper Construction — Naturally antimicrobial and Ayurvedic-approved for copper-charged water\n\n• Hand-Hammered Finish — Each dimple is individually crafted, making every jug uniquely beautiful\n\n• Elegant Lidded Design — Keeps water clean and free from dust and contaminants\n\n• Ergonomic Handle — Comfortable, balanced grip for effortless pouring\n\n• Polished Copper Lustre — A warm, radiant finish that looks stunning on any table or countertop\n\nA statement piece for the wellness-conscious home. Perfect as a gift or a luxurious addition to your own kitchen.",
    wellnessStory: "Elevate your daily hydration ritual with this exquisitely crafted Hammered Copper Jug. Inspired by centuries of Ayurvedic tradition, this jug is designed to store and naturally infuse water with the health-enhancing properties of pure copper.\n\nStoring water overnight in a copper vessel — known as Tamra Jal — is a time-honoured Ayurvedic practice believed to support digestion, immunity, and overall vitality.",
    careInstructions: LACQUERED_CARE,
    finish: "Hand-hammered",
    weightGrams: 1200,
    dimensions: null,
    leakProof: false,
    categories: ["copper-jugs-pitchers"],
    featured: true,
    position: 2,
    images: [
      { file: "/images/products/hammered-copper-jug/00-dbfac89b-65db-4146-a9c0-9fb1f6f43ddb.png", alt: "Hammered Copper Jug, photographed on warm linen", kind: "hero", width: 1254, height: 1254 },
      { file: "/images/products/hammered-copper-jug/01-06c8b413-171d-4550-bf1e-8fad4bcce5f3.png", alt: "Close-up of the surface texture on the Hammered Copper Jug", kind: "macro", width: 1536, height: 1024 },
      { file: "/images/products/hammered-copper-jug/02-15722797-9d33-4f02-baa2-8754ee51ee37.png", alt: "Hammered Copper Jug in use", kind: "lifestyle", width: 1536, height: 1024 },
      { file: "/images/products/hammered-copper-jug/03-37620a7b-1f62-4804-8f45-235ad264256a.png", alt: "Hammered Copper Jug shown for scale", kind: "scale", width: 1536, height: 1024 },
      { file: "/images/products/hammered-copper-jug/04-70255e22-d5b6-44b0-86ca-ffb8ba21ba90.png", alt: "Hammered Copper Jug — view 5", kind: "gallery", width: 1536, height: 1024 },
      { file: "/images/products/hammered-copper-jug/05-de11df3b-8563-41f7-bad7-e7048a2fd38e.png", alt: "Hammered Copper Jug — view 6", kind: "gallery", width: 1402, height: 1122 },
      { file: "/images/products/hammered-copper-jug/06-e9301581-9ff8-43da-aa4d-1848d2bafb0d.png", alt: "Hammered Copper Jug — view 7", kind: "gallery", width: 1536, height: 1024 },
    ],
    variants: [
      { sku: "AZMIQ-HAMCOPJUG", title: "Standard", priceGbp: 8000, compareAtGbp: 9500, inventory: 40 },
    ],
  },
  {
    slug: "azmiq-acacia-wood-kitchen-utensil-set-10-piece-with-holder",
    title: "Cucina Bosco · Acacia Wood Utensil Collection, 10 Pieces",
    seoTitle: "Acacia Wood Kitchen Utensil Set – 10 Pieces",
    seoDescription: "10-piece acacia wood kitchen utensil set with holder. Sustainably sourced, plastic-free and safe on non-stick pans. A warm, natural kitchen gift.",
    subtitle: "From the forest, with care.",
    summary: "Ten kitchen tools in sustainably sourced acacia with a matching holder: warm in the hand and safe on non-stick pans.",
    description: "Elevate your kitchen with the Azmiq Acacia Wood Kitchen Utensil Set — a beautifully crafted 10-piece collection made from premium natural acacia wood. Each utensil is hand-finished to bring warmth, elegance, and functionality to your cooking space.\n\nThe set includes a slotted spoon, solid spoon, slotted spatula, solid spatula, slotted turner, pasta server, skimmer, and more.\n\n• Natural Acacia Wood — sustainably sourced, durable, and beautiful\n\n• Eco-Friendly — free from harmful chemicals and plastics\n\n• Safe for Non-Stick Cookware — won't scratch your pans\n\n• 10-Piece Set — everything you need in one elegant set\n\n• Easy to Clean — hand wash recommended to preserve the natural wood grain\n\nA perfect gift for home cooks and a timeless addition to any kitchen.",
    careInstructions: ACACIA_CARE,
    finish: "Sustainably sourced acacia",
    weightGrams: 1200,
    dimensions: null,
    leakProof: false,
    categories: ["kitchen-utensils"],
    position: 3,
    images: [
      { file: "/images/products/azmiq-acacia-wood-kitchen-utensil-set-10-piece-with-holder/11-sooonnew3.jpg", alt: "Acacia wood kitchen utensil set standing in its matching holder on a kitchen worktop", kind: "hero", width: 848, height: 568 },
      { file: "/images/products/azmiq-acacia-wood-kitchen-utensil-set-10-piece-with-holder/12-sooonnew7.jpg", alt: "The acacia utensils in their holder beside a chopping board and herbs", kind: "lifestyle", width: 499, height: 459 },
      { file: "/images/products/azmiq-acacia-wood-kitchen-utensil-set-10-piece-with-holder/13-spoongreen.jpg", alt: "Acacia spoons and spatulas in their wooden holder, photographed in a garden", kind: "lifestyle", width: 1200, height: 1600 },
      { file: "/images/products/azmiq-acacia-wood-kitchen-utensil-set-10-piece-with-holder/00-sooonnew5.png", alt: "Azmiq Acacia Wood Kitchen Utensil Set – 10 Piece, photographed on warm linen", kind: "hero", width: 515, height: 443 },
      { file: "/images/products/azmiq-acacia-wood-kitchen-utensil-set-10-piece-with-holder/02-sooonnew4.png", alt: "Azmiq Acacia Wood Kitchen Utensil Set – 10 Piece in use", kind: "lifestyle", width: 695, height: 559 },
      { file: "/images/products/azmiq-acacia-wood-kitchen-utensil-set-10-piece-with-holder/03-sooonnew6.png", alt: "Azmiq Acacia Wood Kitchen Utensil Set – 10 Piece shown for scale", kind: "scale", width: 512, height: 455 },
      { file: "/images/products/azmiq-acacia-wood-kitchen-utensil-set-10-piece-with-holder/05-spoon105.jpg", alt: "Azmiq Acacia Wood Kitchen Utensil Set – 10 Piece — view 6", kind: "gallery", width: 1024, height: 559 },
      { file: "/images/products/azmiq-acacia-wood-kitchen-utensil-set-10-piece-with-holder/06-spoon107.jpg", alt: "Azmiq Acacia Wood Kitchen Utensil Set – 10 Piece — view 7", kind: "gallery", width: 1024, height: 683 },
      { file: "/images/products/azmiq-acacia-wood-kitchen-utensil-set-10-piece-with-holder/07-spoon108.jpg", alt: "Azmiq Acacia Wood Kitchen Utensil Set – 10 Piece — view 8", kind: "gallery", width: 1024, height: 683 },
      { file: "/images/products/azmiq-acacia-wood-kitchen-utensil-set-10-piece-with-holder/08-spoon109.jpg", alt: "Azmiq Acacia Wood Kitchen Utensil Set – 10 Piece — view 9", kind: "gallery", width: 1024, height: 559 },
      { file: "/images/products/azmiq-acacia-wood-kitchen-utensil-set-10-piece-with-holder/09-spoon102.png", alt: "Azmiq Acacia Wood Kitchen Utensil Set – 10 Piece — view 10", kind: "gallery", width: 1536, height: 1024 },
      { file: "/images/products/azmiq-acacia-wood-kitchen-utensil-set-10-piece-with-holder/10-measurements_2.jpg", alt: "Azmiq Acacia Wood Kitchen Utensil Set – 10 Piece — view 11", kind: "gallery", width: 1500, height: 1483 },
    ],
    variants: [
      { sku: "AZMIQ-ACAWOOKITUTESET10PIE", title: "Standard", priceGbp: 3200, compareAtGbp: 4000, inventory: 40 },
    ],
  },
  {
    slug: "hammered-copper-jug-with-brass-accents-tumblers-luxury-ayurvedic-set",
    title: "Maharaja Royale · Copper & Brass Jug Set",
    seoTitle: "Copper Jug & Tumblers with Brass – Gift Set",
    seoDescription: "Hammered copper jug with brass handle, spout and base, plus two copper tumblers. A luxury Ayurvedic drinkware gift set. Free UK delivery.",
    subtitle: "Our most regal creation.",
    summary: "A hammered copper jug with brass handle, spout and base, and two matching tumblers: a set made to be given.",
    description: "The warm rose-gold of the copper body, paired with gleaming brass handle, spout, and base, makes this far more than a water jug. It is a statement piece.\n\n• 1 x Large Hammered Copper Jug with brass handle, spout & pedestal base\n\n• 2 x Hammered Copper Tumblers\n\n• 100% pure copper body — no lining or coating inside\n\n• Brass handle, spout tip & pedestal base — for a regal, antique finish\n\n• Hand-hammered texture — every piece is unique\n\n• Wide-mouth opening for easy filling and cleaning\n\n• Protective lacquer outside; the bare copper inside darkens naturally\n\n• Includes 2 matching hammered copper tumblers\n\nPicture your morning: sunlight catching the warm glow of your copper jug, pouring cool, copper-charged water into a matching tumbler. It is not just hydration — it is a ritual worth waking up for.\n\nA perfect luxury gift for wellness enthusiasts, yoga practitioners, and those who appreciate artisan craftsmanship and conscious living.",
    wellnessStory: "Elevate your daily hydration ritual with our luxury hammered copper jug with brass accents. Inspired by centuries of Ayurvedic tradition, this stunning pure copper water pitcher is hand-crafted by master artisans — each dimple pressed by hand, each curve shaped with intention.\n\nStoring water overnight in a pure copper vessel naturally infuses it with beneficial copper ions — a practice rooted in Ayurvedic medicine and supported by modern science. Copper is naturally antimicrobial and is believed to support digestion, boost immunity, and promote overall wellness.",
    careInstructions: LACQUERED_CARE,
    finish: "Copper with brass accents",
    weightGrams: 1200,
    dimensions: null,
    leakProof: false,
    categories: ["wellness-gift-sets"],
    position: 4,
    images: [
      { file: "/images/products/hammered-copper-jug-with-brass-accents-tumblers-luxury-ayurvedic-set/00-jug7.png", alt: "Hammered Copper Jug with Brass Accents & Tumblers – Luxury Ayurvedic Set, photographed on warm linen", kind: "hero", width: 1254, height: 1254 },
      { file: "/images/products/hammered-copper-jug-with-brass-accents-tumblers-luxury-ayurvedic-set/01-mug_jug3.jpg", alt: "Close-up of the surface texture on the Hammered Copper Jug with Brass Accents & Tumblers – Luxury Ayurvedic Set", kind: "macro", width: 1000, height: 1000 },
      { file: "/images/products/hammered-copper-jug-with-brass-accents-tumblers-luxury-ayurvedic-set/02-mug_jug2.png", alt: "Hammered Copper Jug with Brass Accents & Tumblers – Luxury Ayurvedic Set in use", kind: "lifestyle", width: 1122, height: 1402 },
      { file: "/images/products/hammered-copper-jug-with-brass-accents-tumblers-luxury-ayurvedic-set/03-mug_jug4.png", alt: "Hammered Copper Jug with Brass Accents & Tumblers – Luxury Ayurvedic Set shown for scale", kind: "scale", width: 1122, height: 1402 },
      { file: "/images/products/hammered-copper-jug-with-brass-accents-tumblers-luxury-ayurvedic-set/04-muglai_jug_1.png", alt: "Hammered Copper Jug with Brass Accents & Tumblers – Luxury Ayurvedic Set — view 5", kind: "gallery", width: 1159, height: 1356 },
      { file: "/images/products/hammered-copper-jug-with-brass-accents-tumblers-luxury-ayurvedic-set/05-jug8.png", alt: "Hammered Copper Jug with Brass Accents & Tumblers – Luxury Ayurvedic Set — view 6", kind: "gallery", width: 1402, height: 1122 },
      { file: "/images/products/hammered-copper-jug-with-brass-accents-tumblers-luxury-ayurvedic-set/06-matt4.jpg", alt: "Hammered Copper Jug with Brass Accents & Tumblers – Luxury Ayurvedic Set — view 7", kind: "gallery", width: 1024, height: 1024 },
      { file: "/images/products/hammered-copper-jug-with-brass-accents-tumblers-luxury-ayurvedic-set/07-gemini_generated_image_ipc8vipc8vipc8vi_f14a2b7a-790b-42ae-87d1-229a3fd1af53.png", alt: "Hammered Copper Jug with Brass Accents & Tumblers – Luxury Ayurvedic Set — view 8", kind: "gallery", width: 2048, height: 2048 },
    ],
    variants: [
      { sku: "AZMIQ-HAMCOPJUGWITBRAACCTU", title: "Standard", priceGbp: 6500, compareAtGbp: 7500, inventory: 40 },
    ],
  },
  {
    slug: "hammered-copper-jug-tumbler-set-ayurvedic-drinkware-collection",
    title: "Maison Ganga · Copper Jug & Tumbler Service",
    seoTitle: "Copper Jug and 3 Tumblers Set – Hammered",
    seoDescription: "Hammered pure copper jug with lid and three matching tumblers. An Ayurvedic copper drinking set for the whole family, and a thoughtful gift.",
    subtitle: "Pour. Share. Gather.",
    summary: "A lidded hammered jug with three matching tumblers in 100% pure copper, made to bring people to the table.",
    description: "• 1 x Large Hammered Copper Jug with fitted lid & brass knob\n\n• 3 x Hammered Copper Tumblers\n\n• 100% pure copper — no lining or coating inside\n\n• Hand-hammered antique finish — each piece is unique\n\n• Secure fitted lid with brass knob to keep water clean\n\n• Ergonomic handles for a comfortable, drip-free pour\n\n• Protective lacquer outside; the bare copper inside darkens naturally\n\n• Ideal for daily Ayurvedic wellness rituals\n\nA perfect gift for wellness lovers, yoga practitioners, and those who appreciate artisan craftsmanship.",
    wellnessStory: "Bring the timeless wisdom of Ayurveda into your home with our hand-hammered pure copper jug and tumbler set. Crafted by skilled artisans using traditional techniques, each piece is hammered by hand — making every set truly one of a kind.\n\nStoring water in pure copper vessels overnight infuses it with natural copper ions — a practice rooted in Ayurvedic tradition and supported by modern science. Copper is naturally antimicrobial and is believed to support digestion, immunity, and overall wellness.\n\nFill your copper jug each evening. Wake up to naturally charged water and pour into your copper tumbler to start the day the Ayurvedic way. A simple, beautiful habit with lasting benefits.",
    careInstructions: LACQUERED_CARE,
    finish: "Hand-hammered",
    weightGrams: null,
    dimensions: null,
    leakProof: false,
    categories: ["wellness-gift-sets"],
    position: 5,
    images: [
      { file: "/images/products/hammered-copper-jug-tumbler-set-ayurvedic-drinkware-collection/00-il_1588xn.7847039660_53v9.webp", alt: "Hammered Copper Jug & Tumbler Set – Ayurvedic Drinkware Collection, photographed on warm linen", kind: "hero", width: 1588, height: 1588 },
      { file: "/images/products/hammered-copper-jug-tumbler-set-ayurvedic-drinkware-collection/01-il_1588xn.7895005591_mfya.webp", alt: "Close-up of the surface texture on the Hammered Copper Jug & Tumbler Set – Ayurvedic Drinkware Collection", kind: "macro", width: 1588, height: 1447 },
      { file: "/images/products/hammered-copper-jug-tumbler-set-ayurvedic-drinkware-collection/02-il_1588xn.7847039660_53v9_fd3b188d-bb03-48ca-a70d-2bb10731f930.webp", alt: "Hammered Copper Jug & Tumbler Set – Ayurvedic Drinkware Collection in use", kind: "lifestyle", width: 1588, height: 1588 },
    ],
    variants: [
      { sku: "AZMIQ-HAMCOPJUGTUMSETAYUDR", title: "Standard", priceGbp: 5000, compareAtGbp: 6500, inventory: 40 },
    ],
  },
  {
    slug: "hammered-copper-jug-with-lid-ayurvedic-water-pitcher",
    title: "Maison Jal · Lidded Overnight Copper Pitcher",
    seoTitle: "Copper Water Jug with Lid – Hammered Pure Copper",
    seoDescription: "Lidded, hand-hammered pure copper water jug for overnight Ayurvedic water. In 1, 1.5 and 2 litre sizes. Free UK delivery.",
    subtitle: "Fill at night. Pour at dawn.",
    summary: "Jal is Hindi for water: a lidded, hand-hammered copper pitcher for overnight water, in three sizes from one to two litres.",
    description: "• 100% pure copper — no lining or coating inside\n\n• Hand-hammered antique finish — each jug is unique\n\n• Secure fitted lid with brass knob — keeps water dust-free\n\n• Ergonomic curved handle — comfortable, drip-free pour\n\n• Protective lacquer outside; the bare copper inside darkens naturally\n\n• Large capacity — ideal for family use\n\nPerfect as a wellness gift, a kitchen centrepiece, or a daily health ritual. Loved by those who value quality, heritage, and conscious living.",
    wellnessStory: "Discover the ancient art of copper hydration with our hand-hammered pure copper jug. Trusted by Ayurvedic tradition for centuries, a copper water pitcher naturally purifies water, supports digestion, and promotes overall wellness — all while looking stunning on your kitchen counter.\n\nCopper is naturally antimicrobial. Storing water overnight in a pure copper vessel infuses it with beneficial copper ions, a practice backed by both Ayurvedic medicine and modern science. It is one of the simplest wellness upgrades you can make.\n\nFill your copper water jug each evening. Wake up to naturally charged water, ready to start your day the Ayurvedic way. A simple habit with lasting benefits.",
    careInstructions: LACQUERED_CARE,
    finish: "Hand-hammered",
    weightGrams: null,
    dimensions: null,
    leakProof: false,
    categories: ["copper-jugs-pitchers"],
    position: 6,
    images: [
      { file: "/images/products/hammered-copper-jug-with-lid-ayurvedic-water-pitcher/00-jugant1.png", alt: "Hammered Copper Jug with Lid – Ayurvedic Water Pitcher, photographed on warm linen", kind: "hero", width: 1254, height: 1254 },
      { file: "/images/products/hammered-copper-jug-with-lid-ayurvedic-water-pitcher/01-jugantique.png", alt: "Close-up of the surface texture on the Hammered Copper Jug with Lid – Ayurvedic Water Pitcher", kind: "macro", width: 1254, height: 1254 },
      { file: "/images/products/hammered-copper-jug-with-lid-ayurvedic-water-pitcher/02-jug3.png", alt: "Hammered Copper Jug with Lid – Ayurvedic Water Pitcher in use", kind: "lifestyle", width: 1254, height: 1254 },
      { file: "/images/products/hammered-copper-jug-with-lid-ayurvedic-water-pitcher/03-jug4.png", alt: "Hammered Copper Jug with Lid – Ayurvedic Water Pitcher shown for scale", kind: "scale", width: 1254, height: 1254 },
      { file: "/images/products/hammered-copper-jug-with-lid-ayurvedic-water-pitcher/04-jug5.png", alt: "Hammered Copper Jug with Lid – Ayurvedic Water Pitcher — view 5", kind: "gallery", width: 1254, height: 1254 },
    ],
    variants: [
      { sku: "AZMIQ-HAMCOPJUGWITLIDAYUWA-1000ML", title: "1000 ML", capacityMl: 1000, priceGbp: 4500, compareAtGbp: 5500, inventory: 40 },
      { sku: "AZMIQ-HAMCOPJUGWITLIDAYUWA-1500ML", title: "1500 ML", capacityMl: 1500, priceGbp: 4800, compareAtGbp: 6500, inventory: 40 },
      { sku: "AZMIQ-HAMCOPJUGWITLIDAYUWA-2000ML", title: "2000 ML", capacityMl: 2000, priceGbp: 5200, compareAtGbp: 6900, inventory: 40 },
    ],
  },
  {
    slug: "ayurvedic-copper-water-set",
    title: "Le Rituel · The Complete Copper Water Collection",
    seoTitle: "Copper Water Set: Jug, Bottle & 2 Glasses",
    seoDescription: "Complete copper water set: a 1.1L jug, a bottle and two glasses in pure copper. Hand-finished Ayurvedic drinkware that makes a lovely gift.",
    subtitle: "The gift of a better morning.",
    summary: "A 1.1L jug, a bottle and two glasses in pure copper: everything the daily ritual needs, in one set.",
    description: "Each piece is artisan‑made with a warm, lustrous finish. The exterior is lightly lacquered to help preserve shine; the interior remains raw copper for traditional use. Expect subtle variations—your set is genuinely one of a kind.\n\n• Complete copper water set: 1 x Jug (1.1L), 1 x Bottle, 2 x Glasses\n\n• Pure copper interior for Ayurveda‑inspired water storage\n\n• Leak‑resistant, quiet‑close bottle cap\n\n• Handcrafted detail—no two sets are exactly alike\n\n• Lacquered exterior slows tarnishing; wipe clean with a soft damp cloth\n\n• Thoughtful wellness gift for home, office, or entertaining\n\nBring timeless craft and naturally refreshing hydration into your day—make this copper jug set part of your daily ritual now.",
    wellnessStory: "Our Ayurvedic Copper Water Set turns everyday sipping into a calming wellness ritual. Handcrafted from pure copper, this elegant trio—1.1L jug, matching copper bottle, and two copper glasses—brings fresh, clean-tasting water to your counter, desk, or dining table.\n\nInspired by time‑honoured Ayurveda, storing water in a copper water jug can naturally enhance freshness, while copper's antimicrobial properties help keep the vessel cleaner between washes. It's a beautiful, plastic‑free upgrade that encourages you to drink more, stay hydrated, and feel good about your routine.",
    careInstructions: LACQUERED_CARE,
    finish: "Hand-hammered",
    capacityMl: 1100,
    weightGrams: 1200,
    dimensions: null,
    leakProof: false,
    categories: ["wellness-gift-sets"],
    featured: true,
    position: 7,
    images: [
      { file: "/images/products/ayurvedic-copper-water-set/00-copper-jug-set_d7bc5f9a-0bf4-4637-b6c2-7b6ec5d62ab9.png", alt: "Ayurvedic Copper Water Set — Handcrafted Pure Copper Jug (1.1L), Bottle & 2 Glasses | Natural Hydration Wellness Gift, photographed on warm linen", kind: "hero", width: 1024, height: 1024 },
      { file: "/images/products/ayurvedic-copper-water-set/01-jugcombo.png", alt: "Close-up of the surface texture on the Ayurvedic Copper Water Set — Handcrafted Pure Copper Jug (1.1L), Bottle & 2 Glasses | Natural Hydration Wellness Gift", kind: "macro", width: 1024, height: 1536 },
      { file: "/images/products/ayurvedic-copper-water-set/02-jugphoto2.png", alt: "Ayurvedic Copper Water Set — Handcrafted Pure Copper Jug (1.1L), Bottle & 2 Glasses | Natural Hydration Wellness Gift in use", kind: "lifestyle", width: 1024, height: 1536 },
      { file: "/images/products/ayurvedic-copper-water-set/03-glass.png", alt: "Ayurvedic Copper Water Set — Handcrafted Pure Copper Jug (1.1L), Bottle & 2 Glasses | Natural Hydration Wellness Gift shown for scale", kind: "scale", width: 399, height: 672 },
      { file: "/images/products/ayurvedic-copper-water-set/06-jug_bottle.png", alt: "Ayurvedic Copper Water Set — Handcrafted Pure Copper Jug (1.1L), Bottle & 2 Glasses | Natural Hydration Wellness Gift — view 7", kind: "gallery", width: 372, height: 334 },
      { file: "/images/products/ayurvedic-copper-water-set/07-jug.png", alt: "Ayurvedic Copper Water Set — Handcrafted Pure Copper Jug (1.1L), Bottle & 2 Glasses | Natural Hydration Wellness Gift — view 8", kind: "gallery", width: 377, height: 672 },
      { file: "/images/products/ayurvedic-copper-water-set/08-1mqjarr4bqrxmtup3qmwkas_0_gps_generated.png", alt: "Ayurvedic Copper Water Set — Handcrafted Pure Copper Jug (1.1L), Bottle & 2 Glasses | Natural Hydration Wellness Gift — view 9", kind: "gallery", width: 1024, height: 1024 },
      { file: "/images/products/ayurvedic-copper-water-set/10-1mqjarr4bqrxmtup3qmwkas_2_gps_generated.png", alt: "Ayurvedic Copper Water Set — Handcrafted Pure Copper Jug (1.1L), Bottle & 2 Glasses | Natural Hydration Wellness Gift — view 11", kind: "gallery", width: 1024, height: 1024 },
    ],
    variants: [
      { sku: "AZMIQ-AYUCOPWATSET", title: "Standard", capacityMl: 1100, priceGbp: 5900, compareAtGbp: 6900, inventory: 40 },
    ],
  },
  {
    slug: "pure-copper-water-bottle",
    title: "Layla Velours · Velvet-Matte Copper Bottle",
    seoTitle: "Matte Pure Copper Water Bottle – Leak-Proof",
    seoDescription: "Pure copper water bottle with a velvet-matte, fingerprint-resistant finish and a leak-proof cap. Unlined copper inside for Ayurvedic water.",
    subtitle: "Soft to the touch. Pure at heart.",
    summary: "Pure copper inside, a velvet-matte finish outside that resists fingerprints, with a leak-proof lid.",
    description: "Meet your new daily ritual: a pure copper water bottle that blends ancient wisdom with modern ease. Handcrafted from 100% copper and finished with a sleek, fingerprint‑resistant matte coat, it keeps hydration simple, stylish, and leak‑proof—whether you’re at your desk, in the studio, or commuting.\n\n• 100% pure copper interior for the classic copper vessel experience\n\n• Matte, lacquered exterior slows tarnish and resists fingerprints\n\n• Leak‑proof screw cap with food‑grade lining—no squeaks, no spills\n\n• Comfortable, carry‑friendly silhouette with ideal daily capacity\n\n• Reusable, plastic‑free alternative to disposable bottles\n\n• Easy care: wipe the outside with a soft damp cloth; the copper inside darkens naturally\n\nElevate your hydration ritual with a matte, leak‑proof copper bottle that looks as good as it performs—add this copper drink bottle to your cart and sip with intention every day.",
    wellnessStory: "Rooted in Ayurveda, many enjoy storing water overnight to prepare traditional Tamra Jal and sip first thing in the morning. If you use RO or filtered water, this Ayurvedic copper bottle adds a mindful, heritage‑inspired touch to your routine. Copper’s naturally antimicrobial surface helps keep things fresh, and every bottle is uniquely handcrafted with subtle variations for character.",
    careInstructions: LACQUERED_CARE,
    finish: "Matte lacquered",
    weightGrams: 600,
    dimensions: null,
    leakProof: true,
    categories: ["copper-water-bottles"],
    position: 8,
    images: [
      { file: "/images/products/pure-copper-water-bottle/00-shopify_plain_copper_1.png", alt: "Pure Copper Water Bottle with Matte Finish & Leak-Proof Lid - Ayurvedic-Inspired Hydration, photographed on warm linen", kind: "hero", width: 1024, height: 1536 },
      { file: "/images/products/pure-copper-water-bottle/01-matt7.jpg", alt: "Close-up of the surface texture on the Pure Copper Water Bottle with Matte Finish & Leak-Proof Lid - Ayurvedic-Inspired Hydration", kind: "macro", width: 908, height: 1024 },
      { file: "/images/products/pure-copper-water-bottle/02-matt2.jpg", alt: "Pure Copper Water Bottle with Matte Finish & Leak-Proof Lid - Ayurvedic-Inspired Hydration in use", kind: "lifestyle", width: 1024, height: 1024 },
      { file: "/images/products/pure-copper-water-bottle/03-matt1.jpg", alt: "Pure Copper Water Bottle with Matte Finish & Leak-Proof Lid - Ayurvedic-Inspired Hydration shown for scale", kind: "scale", width: 1024, height: 1024 },
      { file: "/images/products/pure-copper-water-bottle/04-matt4.jpg", alt: "Pure Copper Water Bottle with Matte Finish & Leak-Proof Lid - Ayurvedic-Inspired Hydration — view 5", kind: "gallery", width: 1024, height: 1024 },
      { file: "/images/products/pure-copper-water-bottle/05-matt8.jpg", alt: "Pure Copper Water Bottle with Matte Finish & Leak-Proof Lid - Ayurvedic-Inspired Hydration — view 6", kind: "gallery", width: 908, height: 1024 },
      { file: "/images/products/pure-copper-water-bottle/08-mattplain_1.jpg", alt: "Pure Copper Water Bottle with Matte Finish & Leak-Proof Lid - Ayurvedic-Inspired Hydration — view 9", kind: "gallery", width: 794, height: 896 },
      { file: "/images/products/pure-copper-water-bottle/09-1-photoroom_1.jpg", alt: "Pure Copper Water Bottle with Matte Finish & Leak-Proof Lid - Ayurvedic-Inspired Hydration — view 10", kind: "gallery", width: 794, height: 896 },
      { file: "/images/products/pure-copper-water-bottle/10-chatgpt_image_sep_27_2025_10_22_24_pm.png", alt: "Pure Copper Water Bottle with Matte Finish & Leak-Proof Lid - Ayurvedic-Inspired Hydration — view 11", kind: "gallery", width: 1024, height: 1536 },
      { file: "/images/products/pure-copper-water-bottle/11-matte-copper-water-bottle.png", alt: "Pure Copper Water Bottle with Matte Finish & Leak-Proof Lid - Ayurvedic-Inspired Hydration — view 12", kind: "gallery", width: 1024, height: 1024 },
      { file: "/images/products/pure-copper-water-bottle/13-plain_copper.png", alt: "Pure Copper Water Bottle with Matte Finish & Leak-Proof Lid - Ayurvedic-Inspired Hydration — view 14", kind: "gallery", width: 1024, height: 1536 },
      { file: "/images/products/pure-copper-water-bottle/07-copper_oxidation_79ae5e9b-795e-4c11-ae84-edef8635010f.png", alt: "Pure Copper Water Bottle with Matte Finish & Leak-Proof Lid - Ayurvedic-Inspired Hydration — view 8", kind: "gallery", width: 1254, height: 1254 },
    ],
    variants: [
      { sku: "AZMIQ-PURCOPWATBOT", title: "Standard", priceGbp: 3200, compareAtGbp: 3499, inventory: 40 },
    ],
  },
  {
    slug: "pure-copper-water-bottle-set",
    title: "Prana Duo · Hammered & Etched Copper Bottle Pair",
    seoTitle: "Copper Water Bottle Set of 2 – 750ml",
    seoDescription: "Set of two 750ml pure copper water bottles, one hammered and one hand-etched. Leak-proof, unlined copper inside. Made for sharing or gifting.",
    subtitle: "One to keep, one to give.",
    summary: "Two 750ml pure copper bottles, one hand-hammered and one etched, made for sharing the ritual.",
    description: "Fill and rest overnight to enjoy crisp‑tasting water, naturally. Each 750ml bottle features a 100% pure, unlined copper interior and a protective exterior lacquer to help preserve the finish. The leak‑resistant, easy‑twist cap with a quiet inner liner delivers a smooth, anti‑squeak close. Because they're artisan‑made, subtle variations, light marks, and hammering patterns make every copper water bottle uniquely yours.\n\n• Pure copper interior; no lining or coatings inside\n\n• Handcrafted finishes; natural variations add character\n\n• Leak‑resistant, easy‑twist cap; quiet close\n\n• Protective outer lacquer slows tarnish; the copper inside darkens with use\n\n• Plastic‑free, eco‑friendly hydration; easy to clean\n\n• Ideal for home, office, gym, travel, and gifting\n\n• 2‑bottle flexibility — rotate, keep one at work, or share\n\n• Thoughtful, wellness‑led design inspired by Ayurveda\n\nMake hydration a habit you love. Add this copper water bottle set to your cart and sip with purpose—style, substance, and tradition in one smart bundle.",
    wellnessStory: "Meet your daily ritual upgrade: our Pure Copper Water Bottle Set pairs a handcrafted hammered bottle with an elegantly etched twin for Ayurvedic‑inspired, plastic‑free hydration. Rotate them between home, office, or gym, or share the wellness—beautifully made pieces that make drinking water feel intentional, fresh, and effortless.",
    careInstructions: LACQUERED_CARE,
    finish: "Hand-hammered",
    weightGrams: 1000,
    dimensions: null,
    leakProof: false,
    categories: ["wellness-gift-sets"],
    position: 9,
    images: [
      { file: "/images/products/pure-copper-water-bottle-set/00-download_1.jpg", alt: "Pure Copper Water Bottle Set | Handcrafted Hammered & Etched 2-Bottle Bundle for Ayurvedic Hydration, photographed on warm linen", kind: "hero", width: 487, height: 487 },
      { file: "/images/products/pure-copper-water-bottle-set/01-copper-water-bottle-bundle.png", alt: "Close-up of the surface texture on the Pure Copper Water Bottle Set | Handcrafted Hammered & Etched 2-Bottle Bundle for Ayurvedic Hydration", kind: "macro", width: 331, height: 869 },
      { file: "/images/products/pure-copper-water-bottle-set/02-copperbottle.jpg", alt: "Pure Copper Water Bottle Set | Handcrafted Hammered & Etched 2-Bottle Bundle for Ayurvedic Hydration in use", kind: "lifestyle", width: 945, height: 1280 },
      { file: "/images/products/pure-copper-water-bottle-set/03-newhammered.png", alt: "Pure Copper Water Bottle Set | Handcrafted Hammered & Etched 2-Bottle Bundle for Ayurvedic Hydration shown for scale", kind: "scale", width: 1024, height: 1536 },
      { file: "/images/products/pure-copper-water-bottle-set/04-photoroom.jpg", alt: "Pure Copper Water Bottle Set | Handcrafted Hammered & Etched 2-Bottle Bundle for Ayurvedic Hydration — view 5", kind: "gallery", width: 1500, height: 1500 },
      { file: "/images/products/pure-copper-water-bottle-set/05-copper_bottle_300x399_461ca99f-b8d2-494a-9f57-d788df573e45.png", alt: "Pure Copper Water Bottle Set | Handcrafted Hammered & Etched 2-Bottle Bundle for Ayurvedic Hydration — view 6", kind: "gallery", width: 300, height: 399 },
    ],
    variants: [
      { sku: "AZMIQ-PURCOPWATBOTSET", title: "Standard", priceGbp: 7000, compareAtGbp: 9000, inventory: 40 },
    ],
  },
  {
    slug: "premium-handcrafted-hammered-copper-water-bottle-leak-proof-rust-resistant",
    title: "Tamra Atelier · Hand-Hammered Copper Bottle",
    seoTitle: "Hammered Copper Water Bottle – 100% Pure Copper",
    seoDescription: "Hand-hammered water bottle in 100% pure copper, seamless and leak-proof, so no two are alike. Ayurvedic copper water every day. Free UK delivery.",
    subtitle: "Shaped by hand, strike by strike.",
    summary: "Tamra is Sanskrit for copper: seamless 100% pure copper, hammered by hand so no two bottles are alike. Leak-proof.",
    description: "Meet your everyday upgrade: our Hammered Copper Water Bottle. Handcrafted from 100% pure copper with a striking hammered finish, it blends timeless craftsmanship with a modern, leak‑proof design you can trust at the gym, office, or bedside.\n\n• 100% pure copper interior (no inner lining)\n\n• Hand‑hammered finish for durability and character\n\n• Leak‑proof cap with smooth inner lining for a secure, quiet seal\n\n• Naturally antimicrobial metal; odor‑resistant and easy to maintain\n\n• Eco‑friendly, reusable alternative to plastic bottles\n\n• Protective lacquer on the exterior to help preserve shine\n\nHow to use: Fill with cool or room‑temp water and let it rest 6–8 hours for a traditional copper infusion; sip throughout the day. Care: Hand wash with warm water and mild soap. Wipe the lacquered outside with a soft damp cloth. Avoid dishwasher and abrasives. The bare copper inside darkens naturally, and subtle hammer marks are normal—each bottle is uniquely yours.\n\nIf you value thoughtful design, clean materials, and everyday rituals that feel good, this handcrafted copper water bottle is the one you’ll reach for again and again. Add it to your routine today.",
    wellnessStory: "Rooted in centuries‑old Ayurvedic practice, this pure copper bottle makes hydration feel intentional. It’s reusable, naturally antimicrobial, and thoughtfully made to replace single‑use plastics—so you drink cleaner and live lighter.",
    careInstructions: "Outside: wipe with a soft damp cloth and dry. Do not use lemon, salt, vinegar or abrasives on the outside, as they can damage the lacquer.\n\nInside: the bare copper will darken naturally. Clean it with lemon and salt, then rinse thoroughly and dry.\n\nHand wash only, never in a dishwasher. Store with the cap off so air can circulate.",
    finish: "Hand-hammered",
    weightGrams: null,
    dimensions: null,
    leakProof: true,
    categories: ["copper-water-bottles"],
    position: 10,
    images: [
      { file: "/images/products/premium-handcrafted-hammered-copper-water-bottle-leak-proof-rust-resistant/00-hammered_copper_new7.jpg", alt: "Hammered Copper Water Bottle – Handcrafted 100% Pure Copper, Leak‑Proof Design, photographed on warm linen", kind: "hero", width: 1024, height: 1024 },
      { file: "/images/products/premium-handcrafted-hammered-copper-water-bottle-leak-proof-rust-resistant/01-hammered_copper_bottle.webp", alt: "Close-up of the surface texture on the Hammered Copper Water Bottle – Handcrafted 100% Pure Copper, Leak‑Proof Design", kind: "macro", width: 1588, height: 1588 },
      { file: "/images/products/premium-handcrafted-hammered-copper-water-bottle-leak-proof-rust-resistant/03-hammered_copper_new2.jpg", alt: "Hammered Copper Water Bottle – Handcrafted 100% Pure Copper, Leak‑Proof Design shown for scale", kind: "scale", width: 1024, height: 1024 },
      { file: "/images/products/premium-handcrafted-hammered-copper-water-bottle-leak-proof-rust-resistant/06-hammered_copper_new1.jpg", alt: "Hammered Copper Water Bottle – Handcrafted 100% Pure Copper, Leak‑Proof Design — view 7", kind: "gallery", width: 1024, height: 1024 },
      { file: "/images/products/premium-handcrafted-hammered-copper-water-bottle-leak-proof-rust-resistant/07-newhammered.png", alt: "Hammered Copper Water Bottle – Handcrafted 100% Pure Copper, Leak‑Proof Design — view 8", kind: "gallery", width: 1024, height: 1536 },
      { file: "/images/products/premium-handcrafted-hammered-copper-water-bottle-leak-proof-rust-resistant/08-hammerred_copper2.jpg", alt: "Hammered Copper Water Bottle – Handcrafted 100% Pure Copper, Leak‑Proof Design — view 9", kind: "gallery", width: 388, height: 1280 },
      { file: "/images/products/premium-handcrafted-hammered-copper-water-bottle-leak-proof-rust-resistant/09-photoroom.jpg", alt: "Hammered Copper Water Bottle – Handcrafted 100% Pure Copper, Leak‑Proof Design — view 10", kind: "gallery", width: 1500, height: 1500 },
      { file: "/images/products/premium-handcrafted-hammered-copper-water-bottle-leak-proof-rust-resistant/10-copperbottle.jpg", alt: "Hammered Copper Water Bottle – Handcrafted 100% Pure Copper, Leak‑Proof Design — view 11", kind: "gallery", width: 945, height: 1280 },
      { file: "/images/products/premium-handcrafted-hammered-copper-water-bottle-leak-proof-rust-resistant/11-hammerred_copper1.jpg", alt: "Hammered Copper Water Bottle – Handcrafted 100% Pure Copper, Leak‑Proof Design — view 12", kind: "gallery", width: 520, height: 1367 },
      { file: "/images/products/premium-handcrafted-hammered-copper-water-bottle-leak-proof-rust-resistant/12-hammerred_copper3.jpg", alt: "Hammered Copper Water Bottle – Handcrafted 100% Pure Copper, Leak‑Proof Design — view 13", kind: "gallery", width: 1080, height: 1084 },
      { file: "/images/products/premium-handcrafted-hammered-copper-water-bottle-leak-proof-rust-resistant/13-hammerred_copper4.jpg", alt: "Hammered Copper Water Bottle – Handcrafted 100% Pure Copper, Leak‑Proof Design — view 14", kind: "gallery", width: 1500, height: 1500 },
      { file: "/images/products/premium-handcrafted-hammered-copper-water-bottle-leak-proof-rust-resistant/02-copper_oxidation_79ae5e9b-795e-4c11-ae84-edef8635010f.png", alt: "Hammered Copper Water Bottle – Handcrafted 100% Pure Copper, Leak‑Proof Design in use", kind: "lifestyle", width: 1254, height: 1254 },
    ],
    variants: [
      { sku: "AZMIQ-PREHANHAMCOPWATBOTLE", title: "920ml", capacityMl: 920, priceGbp: 3500, compareAtGbp: 4000, inventory: 40 },
    ],
  },
  {
    slug: "premium-dual-hammered-copper-water-bottle-100-pure-copper-ayurvedic-health-benefits-leak-proof-eco-friendly-design-950ml",
    title: "Tamra Grande · Hand-Hammered Copper Bottle, 950ml",
    seoTitle: "Large Copper Water Bottle 950ml – Hammered",
    seoDescription: "Large 950ml pure copper water bottle with a dual hammered finish. Leak-proof, unlined copper inside, for all-day Ayurvedic hydration.",
    subtitle: "For long days and longer journeys.",
    summary: "A generous 950ml in pure copper with two hammered textures, handcrafted and leak-proof.",
    description: "From morning commutes to evening wind-downs, this pure copper water bottle helps you drink more water and waste less. The durable threaded cap prevents leaks in your bag, the eco-friendly build replaces disposable plastic, and the artisan texture offers a comfortable, slip-resistant grip—beauty, function, and sustainability in one refined copper bottle.\n\n• 100% pure copper interior (no lining) for traditional water storage\n\n• Dual-hammered artisan finish; each piece is uniquely handcrafted\n\n• 950ml (32 oz) capacity for all-day hydration\n\n• Leak-proof, rust-resistant threaded cap\n\n• Sustainable, reusable alternative to plastic bottles\n\n• Natural variations and minor marks celebrate handcraft\n\n• Protective outer lacquer preserves exterior shine; interior stays pure copper\n\n• Cap’s inner lining ensures a smooth, quiet, secure seal\n\nCare is simple: hand-wash daily, wipe the lacquered outside with a soft damp cloth, and let the copper inside darken naturally. Pro tip: fill at night, enjoy in the morning, then refill throughout the day.\n\nBring home the beauty of real copper—choose the bottle that looks stunning, performs daily, and helps you hydrate mindfully.",
    wellnessStory: "Meet your new everyday essential: a premium dual hammered copper water bottle that blends timeless craftsmanship with modern convenience. Handcrafted from 100% pure copper and finished in a striking dual-hammered pattern, it holds a generous 950ml—perfect for all-day hydration—while honoring Ayurvedic-inspired water storage in a sleek, leak-proof design.",
    careInstructions: LACQUERED_CARE,
    finish: "Dual-hammered",
    capacityMl: 950,
    weightGrams: 450,
    dimensions: null,
    leakProof: true,
    categories: ["copper-water-bottles"],
    position: 11,
    images: [
      { file: "/images/products/premium-dual-hammered-copper-water-bottle-100-pure-copper-ayurvedic-health-benefits-leak-proof-eco-friendly-design-950ml/00-premium-dual-hammered-copper-water-bottle.png", alt: "Dual Hammered Copper Water Bottle (950ml) - 100% Pure Copper, Leak-Proof, Handcrafted, photographed on warm linen", kind: "hero", width: 1024, height: 1024 },
      { file: "/images/products/premium-dual-hammered-copper-water-bottle-100-pure-copper-ayurvedic-health-benefits-leak-proof-eco-friendly-design-950ml/01-dual_tone_bottle_300x300_e2b2b7de-9c0d-4605-ba0c-568305bfda7c.png", alt: "Close-up of the surface texture on the Dual Hammered Copper Water Bottle (950ml) - 100% Pure Copper, Leak-Proof, Handcrafted", kind: "macro", width: 300, height: 300 },
      { file: "/images/products/premium-dual-hammered-copper-water-bottle-100-pure-copper-ayurvedic-health-benefits-leak-proof-eco-friendly-design-950ml/02-dual_bottle_white_background.png", alt: "Dual Hammered Copper Water Bottle (950ml) - 100% Pure Copper, Leak-Proof, Handcrafted in use", kind: "lifestyle", width: 1024, height: 1024 },
      { file: "/images/products/premium-dual-hammered-copper-water-bottle-100-pure-copper-ayurvedic-health-benefits-leak-proof-eco-friendly-design-950ml/04-dualtonebottle.png", alt: "Dual Hammered Copper Water Bottle (950ml) - 100% Pure Copper, Leak-Proof, Handcrafted — view 5", kind: "gallery", width: 1024, height: 1024 },
    ],
    variants: [
      { sku: "AZMIQ-PREDUAHAMCOPWATBOT10", title: "Standard", capacityMl: 950, priceGbp: 3800, compareAtGbp: 4500, inventory: 40 },
    ],
  },
  {
    slug: "ayurvedic-copper-water-bottle",
    title: "Noor Heirloom · Hand-Etched Copper Bottle",
    seoTitle: "Ayurvedic Copper Water Bottle – Hand-Etched",
    seoDescription: "Ayurvedic copper water bottle with hand-etched patterns and an antique finish. Pure copper inside and a leak-proof cap. A striking gift.",
    subtitle: "Art you carry every day.",
    summary: "Noor means light in Arabic: patterns etched by hand into pure copper, with an antique finish and a leak-proof cap.",
    description: "• 100% pure copper interior (no inner coating) for traditional copper drinking\n\n• Hand‑etched antique pattern—each bottle’s markings are uniquely artisan‑made\n\n• Leak‑proof, quiet‑twist cap with inner lining to prevent squeaks and spills\n\n• Protective lacquer on the outside preserves shine; interior remains pure copper\n\n• Durable, rust‑resistant build; a sustainable, plastic‑free alternative\n\n• Natural antimicrobial copper surface for fresher, cleaner‑tasting water\n\n• Thoughtful gift for wellness seekers and design lovers alike\n\nCare is simple: hand wash with mild soap, wipe the lacquered outside with a soft damp cloth, and avoid acidic drinks. Subtle surface variations, and darkening inside, are normal hallmarks of real copper and hand craftsmanship.",
    wellnessStory: "This Ayurvedic copper water bottle turns everyday hydration into a simple wellness ritual. Hand‑etched by artisans and crafted from pure, unlined copper, it blends timeless beauty with practical, leak‑proof performance in a bottle you’ll love to carry.\n\nFill it at night, let the water rest for 6–8 hours, then sip in the morning to start fresh. For centuries, copper has been valued in Ayurveda for its naturally antimicrobial surface and support of healthy digestion and metabolism. While experiences vary, many enjoy the crisper taste and a lighter, more balanced feel throughout the day.\n\nBring artistry and Ayurveda‑inspired hydration into your day. Elevate your routine with this hand‑etched copper drinking bottle—and feel the difference. Add it to cart now.",
    careInstructions: LACQUERED_CARE,
    finish: "Hand-etched, antique",
    weightGrams: 450,
    dimensions: null,
    leakProof: true,
    categories: ["copper-water-bottles"],
    position: 12,
    images: [
      { file: "/images/products/ayurvedic-copper-water-bottle/00-antique_new_shape.png", alt: "Ayurvedic Copper Water Bottle - Hand-Etched, Pure Copper, Leak-Proof, photographed on warm linen", kind: "hero", width: 1023, height: 1537 },
      { file: "/images/products/ayurvedic-copper-water-bottle/01-bag_antique.jpg", alt: "Close-up of the surface texture on the Ayurvedic Copper Water Bottle - Hand-Etched, Pure Copper, Leak-Proof", kind: "macro", width: 505, height: 452 },
      { file: "/images/products/ayurvedic-copper-water-bottle/02-hand_antique.jpg", alt: "Ayurvedic Copper Water Bottle - Hand-Etched, Pure Copper, Leak-Proof in use", kind: "lifestyle", width: 502, height: 496 },
      { file: "/images/products/ayurvedic-copper-water-bottle/03-mountain_antique.jpg", alt: "Ayurvedic Copper Water Bottle - Hand-Etched, Pure Copper, Leak-Proof shown for scale", kind: "scale", width: 500, height: 534 },
      { file: "/images/products/ayurvedic-copper-water-bottle/04-office_table_antique.jpg", alt: "Ayurvedic Copper Water Bottle - Hand-Etched, Pure Copper, Leak-Proof — view 5", kind: "gallery", width: 504, height: 534 },
      { file: "/images/products/ayurvedic-copper-water-bottle/05-tea_antique.jpg", alt: "Ayurvedic Copper Water Bottle - Hand-Etched, Pure Copper, Leak-Proof — view 6", kind: "gallery", width: 509, height: 501 },
      { file: "/images/products/ayurvedic-copper-water-bottle/06-pouring_antique.jpg", alt: "Ayurvedic Copper Water Bottle - Hand-Etched, Pure Copper, Leak-Proof — view 7", kind: "gallery", width: 494, height: 464 },
    ],
    variants: [
      { sku: "AZMIQ-AYUCOPWATBOT", title: "Standard", priceGbp: 4000, compareAtGbp: 5000, inventory: 40 },
    ],
  },
  {
    slug: "mens-leather-jacket",
    title: "Milano · Men's Café Racer Leather Jacket",
    seoTitle: "Men's Black Leather Jacket – Café Racer",
    seoDescription: "Men's black leather jacket in a café racer cut: genuine leather, stand collar, zip pockets, fully lined. Sizes S to XXL. Free UK delivery.",
    subtitle: "Tailored with Italian attitude.",
    summary: "A clean-lined café racer in genuine leather, with a low stand collar, twin zip pockets and a tailored fit.",
    description: "Cut as a café-racer: a low stand collar, a clean centre zip and twin zip hand pockets, with almost no extra hardware. It is made to sit close without pulling, and to layer over a tee or a light knit.\n\n• Genuine leather outer with a soft full lining\n• Low stand collar with a single stud tab\n• Metal zips at the front and pockets\n• Tailored modern fit — size up for a relaxed fit\n• Interior pocket\n\nEvery jacket is cut and finished by hand, so the grain and the break of the leather vary slightly from one to the next.",
    careInstructions: LEATHER_CARE,
    material: "Genuine leather",
    finish: "Genuine sheepskin leather",
    dimensions: null,
    weightGrams: 1400,
    leakProof: false,
    foodGrade: false,
    categories: ["leather-jackets"],
    featured: true,
    position: 13,
    images: [
      { file: "/images/products/mens-leather-jacket/04-studio.jpg", alt: "Men's black leather café-racer jacket with a stand collar and silver zips, studio view", kind: "hero", width: 1024, height: 1536 },
      { file: "/images/products/mens-leather-jacket/05-street.jpg", alt: "The black leather jacket worn open over a grey tee on a cobbled street", kind: "lifestyle", width: 1024, height: 1024 },
      { file: "/images/products/mens-leather-jacket/06-back.jpg", alt: "Back view of the black leather jacket, showing the shoulder seams and hem", kind: "lifestyle", width: 1024, height: 1024 },
      { file: "/images/products/mens-leather-jacket/00-hero.png", alt: "Men's black leather jacket, front view on a plain ground", kind: "hero", width: 1024, height: 1536 },
      { file: "/images/products/mens-leather-jacket/01-flat.jpg", alt: "The jacket laid flat, showing the cut, collar and zip hardware", kind: "gallery", width: 1600, height: 1192 },
      { file: "/images/products/mens-leather-jacket/02-brand.png", alt: "AZMIQ leather — crafted for confidence, durability and refined style", kind: "lifestyle", width: 512, height: 512 },
      { file: "/images/products/mens-leather-jacket/03-why.png", alt: "Why AZMIQ leather: genuine hide, durable metal zips, soft inner lining, tailored fit", kind: "gallery", width: 512, height: 512 },
    ],
    variants: [
      { sku: "AZMIQ-MLJ-S", title: "S", priceGbp: 13900, inventory: 20 },
      { sku: "AZMIQ-MLJ-M", title: "M", priceGbp: 13900, inventory: 20 },
      { sku: "AZMIQ-MLJ-L", title: "L", priceGbp: 13900, inventory: 20 },
      { sku: "AZMIQ-MLJ-XL", title: "XL", priceGbp: 13900, inventory: 20 },
      { sku: "AZMIQ-MLJ-XXL", title: "XXL", priceGbp: 13900, inventory: 20 },
    ],
  },
  {
    slug: "womens-leather-jacket",
    title: "Roma · Women's Belted Leather Trench",
    seoTitle: "Women's Black Leather Trench Coat",
    seoDescription: "Women's black leather trench coat, double-breasted with notch lapels and a self-tie belt. Genuine leather, fully lined. Sizes S to XXL.",
    subtitle: "Effortless, the Roman way.",
    summary: "A double-breasted leather trench with notch lapels and a soft self-tie belt, worn open or knotted.",
    description: "A leather trench that keeps the codes and loses the bulk: double-breasted front, notch lapels with a back storm flap, and a soft self-tie belt rather than a buckle. Softly structured through the shoulder, close through the waist, and cut long, to fall below the knee.\n\n• Full-grain leather outer, fully lined\n• Double-breasted, with tonal buttons\n• Soft self-tie belt; buttoned cuff tabs\n• Notch lapels and a back storm flap\n• Flap hip pockets\n• Size up to layer a knit underneath\n\nCut and finished by hand, so the grain and the fall of the leather vary a little from one to the next.",
    careInstructions: LEATHER_CARE,
    material: "Genuine leather",
    finish: "Full-grain leather",
    dimensions: null,
    weightGrams: 1400,
    leakProof: false,
    foodGrade: false,
    categories: ["leather-jackets"],
    position: 14,
    images: [
      { file: "/images/products/womens-leather-jacket/00-hero.jpg", alt: "Women's black leather trench with a self-tie belt, front view on a dark ground", kind: "hero", width: 1200, height: 1351 },
      { file: "/images/products/womens-leather-jacket/01-editorial.jpg", alt: "The black leather trench shown full length against a concrete wall", kind: "gallery", width: 1700, height: 932 },
      { file: "/images/products/womens-leather-jacket/02-london.jpg", alt: "AZMIQ leather styled with boots and a portfolio on a London street", kind: "lifestyle", width: 1700, height: 950 },
    ],
    variants: [
      { sku: "AZMIQ-WLT-S", title: "S", priceGbp: 15000, inventory: 20 },
      { sku: "AZMIQ-WLT-M", title: "M", priceGbp: 15000, inventory: 20 },
      { sku: "AZMIQ-WLT-L", title: "L", priceGbp: 15000, inventory: 20 },
      { sku: "AZMIQ-WLT-XL", title: "XL", priceGbp: 15000, inventory: 20 },
      { sku: "AZMIQ-WLT-XXL", title: "XXL", priceGbp: 15000, inventory: 20 },
    ],
  },
  {
    slug: "womens-burgundy-leather-jacket",
    title: "Firenze Rosso · Women's Burgundy Leather Trench",
    seoTitle: "Women's Burgundy Leather Trench Coat",
    seoDescription: "Women's burgundy leather trench coat: double-breasted, belted with an antique-brass buckle, knee-length. Genuine leather, sizes S to XXL.",
    subtitle: "Deep wine. Pure confidence.",
    summary: "A double-breasted trench in deep wine-burgundy leather, with notch lapels, a buckled belt and a knee-skimming line.",
    description: "A leather trench in the classic register: double-breasted front, notch lapels with a storm flap, and a self-belt drawn through an antique-brass buckle. Knee-length, softly structured through the shoulder, and cut close through the waist.\n\n• Full-grain leather outer in a deep wine burgundy, fully lined\n• Double-breasted, with horn-look buttons\n• Self-belt with an antique-brass buckle; buttoned cuff tabs\n• Notch lapels and a back storm flap\n• Flap hip pockets\n• Knee-length — size up to layer a knit underneath\n\nCut and finished by hand, so the grain and the depth of colour vary a little from one to the next.",
    careInstructions: LEATHER_CARE,
    material: "Genuine leather",
    finish: "Burgundy full-grain leather",
    dimensions: null,
    weightGrams: 1400,
    leakProof: false,
    foodGrade: false,
    categories: ["leather-jackets"],
    position: 15,
    images: [
      { file: "/images/products/womens-burgundy-leather-jacket/00-hero.jpg", alt: "Burgundy leather trench coat on a wooden hanger in a linen-lined display niche", kind: "hero", width: 1180, height: 1264 },
      { file: "/images/products/womens-burgundy-leather-jacket/01-flat.jpg", alt: "The burgundy leather trench laid flat, showing the double-breasted front, belt and lapels", kind: "gallery", width: 1300, height: 1457 },
      { file: "/images/products/womens-burgundy-leather-jacket/02-detail.jpg", alt: "Close detail of the antique-brass belt buckle, horn-look buttons and topstitching", kind: "macro", width: 1600, height: 900 },
      { file: "/images/products/womens-burgundy-leather-jacket/03-boutique.jpg", alt: "The burgundy leather trench displayed on a form in a wood-panelled boutique", kind: "lifestyle", width: 1600, height: 898 },
    ],
    variants: [
      { sku: "AZMIQ-WLT-BUR-S", title: "S", priceGbp: 15000, inventory: 20 },
      { sku: "AZMIQ-WLT-BUR-M", title: "M", priceGbp: 15000, inventory: 20 },
      { sku: "AZMIQ-WLT-BUR-L", title: "L", priceGbp: 15000, inventory: 20 },
      { sku: "AZMIQ-WLT-BUR-XL", title: "XL", priceGbp: 15000, inventory: 20 },
      { sku: "AZMIQ-WLT-BUR-XXL", title: "XXL", priceGbp: 15000, inventory: 20 },
    ],
  },
  {
    slug: "kolhapuri-chappal",
    title: "Sahyadri Heritage · Men's Handcrafted Leather Kolhapuri Chappal",
    seoTitle: "Kolhapuri Chappal for Men | Handmade Leather Sandals",
    seoDescription: "Handmade men's Kolhapuri chappal in genuine leather, hand-stitched with a braided toe ring. Traditional Indian leather sandals. UK delivery.",
    subtitle: "Made by hand. Worn with pride.",
    summary: "A classic men's Kolhapuri in leather, hand-stitched with a braided toe ring. In natural, tan and brown.",
    description: "The Kolhapuri is India's most famous sandal: a flat leather sole, a wide hand-punched upper strap and a braided toe ring, made by families of artisans who have shaped it for generations.\n\n\n• Leather upper and sole, stitched by hand\n\n• Hand-punched and braided detailing on the strap\n\n• Braided toe loop for a secure, barefoot feel\n\n• Natural, tan or brown\n\n• Wear with linen trousers, jeans or a kurta\n\nEvery pair is made by hand, so the colour, punching and stitching vary a little from one to the next. The leather softens and shapes to your foot as you wear it.",
    careInstructions: KOLHAPURI_CARE,
    material: "Leather",
    foodGrade: false,
    finish: "Hand-stitched leather",
    dimensions: null,
    weightGrams: null,
    leakProof: false,
    categories: ["shoes"],
    status: "draft",
    position: 16,
    images: [
      { file: "/images/products/kolhapuri-chappal/00-tan-studio.jpg", alt: "A pair of tan Kolhapuri chappals with gold-thread detailing, from above", kind: "hero", width: 853, height: 1280 },
      { file: "/images/products/kolhapuri-chappal/01-natural-worn.jpg", alt: "Natural Kolhapuri chappals worn with linen trousers", kind: "lifestyle", width: 378, height: 687 },
      { file: "/images/products/kolhapuri-chappal/02-brown-top-and-sole.jpg", alt: "Brown Kolhapuri chappal from above beside its leather sole", kind: "gallery", width: 1216, height: 1567 },
      { file: "/images/products/kolhapuri-chappal/03-brown-single.jpg", alt: "A single brown Kolhapuri chappal showing the braided strap and toe ring", kind: "gallery", width: 899, height: 1599 },
      { file: "/images/products/kolhapuri-chappal/04-natural-heritage.jpg", alt: "Natural leather Kolhapuri chappals on a stone ledge", kind: "gallery", width: 668, height: 687 },
      { file: "/images/products/kolhapuri-chappal/05-craftsmanship.jpg", alt: "The stitched leather sole and an artisan hand-making a Kolhapuri", kind: "gallery", width: 489, height: 546 },
    ],
    variants: [
      { sku: "AZMIQ-KOLM-NAT-6", title: "Natural · UK 6", priceGbp: 4500, inventory: 0 },
      { sku: "AZMIQ-KOLM-NAT-7", title: "Natural · UK 7", priceGbp: 4500, inventory: 0 },
      { sku: "AZMIQ-KOLM-NAT-8", title: "Natural · UK 8", priceGbp: 4500, inventory: 0 },
      { sku: "AZMIQ-KOLM-NAT-9", title: "Natural · UK 9", priceGbp: 4500, inventory: 0 },
      { sku: "AZMIQ-KOLM-NAT-10", title: "Natural · UK 10", priceGbp: 4500, inventory: 0 },
      { sku: "AZMIQ-KOLM-NAT-11", title: "Natural · UK 11", priceGbp: 4500, inventory: 0 },
      { sku: "AZMIQ-KOLM-TAN-6", title: "Tan · UK 6", priceGbp: 4500, inventory: 0 },
      { sku: "AZMIQ-KOLM-TAN-7", title: "Tan · UK 7", priceGbp: 4500, inventory: 0 },
      { sku: "AZMIQ-KOLM-TAN-8", title: "Tan · UK 8", priceGbp: 4500, inventory: 0 },
      { sku: "AZMIQ-KOLM-TAN-9", title: "Tan · UK 9", priceGbp: 4500, inventory: 0 },
      { sku: "AZMIQ-KOLM-TAN-10", title: "Tan · UK 10", priceGbp: 4500, inventory: 0 },
      { sku: "AZMIQ-KOLM-TAN-11", title: "Tan · UK 11", priceGbp: 4500, inventory: 0 },
      { sku: "AZMIQ-KOLM-BRO-6", title: "Brown · UK 6", priceGbp: 4500, inventory: 0 },
      { sku: "AZMIQ-KOLM-BRO-7", title: "Brown · UK 7", priceGbp: 4500, inventory: 0 },
      { sku: "AZMIQ-KOLM-BRO-8", title: "Brown · UK 8", priceGbp: 4500, inventory: 0 },
      { sku: "AZMIQ-KOLM-BRO-9", title: "Brown · UK 9", priceGbp: 4500, inventory: 0 },
      { sku: "AZMIQ-KOLM-BRO-10", title: "Brown · UK 10", priceGbp: 4500, inventory: 0 },
      { sku: "AZMIQ-KOLM-BRO-11", title: "Brown · UK 11", priceGbp: 4500, inventory: 0 },
    ],
  },
  {
    slug: "ladies-kolhapuri-chappal",
    title: "Sahyadri Belle · Women's Handcrafted Leather Kolhapuri Chappal",
    seoTitle: "Kolhapuri Chappal for Women | Handmade Leather Sandals",
    seoDescription: "Handmade women's Kolhapuri chappal in tan leather, with a braided toe ring and hand-tooled medallion. Light, elegant Indian leather sandals.",
    subtitle: "Light on the foot. Rich in heritage.",
    summary: "A slim women's Kolhapuri in tan leather, hand-stitched with a braided toe ring and a medallion strap.",
    description: "A lighter, slimmer take on the Kolhapuri: a narrow leather strap with a hand-tooled medallion, a braided toe ring and a flat leather sole, made by hand in the Kolhapur tradition.\n\n\n• Leather upper and sole, stitched by hand\n\n• Slim strap with a hand-tooled medallion\n\n• Braided toe loop\n\n• Pairs with a summer dress, jeans or a salwar suit\n\nEvery pair is made by hand, so small variations in colour and stitching are part of its character. The leather softens with wear.",
    careInstructions: KOLHAPURI_CARE,
    material: "Leather",
    foodGrade: false,
    finish: "Hand-stitched leather",
    dimensions: null,
    weightGrams: null,
    leakProof: false,
    categories: ["shoes"],
    status: "draft",
    position: 17,
    images: [
      { file: "/images/products/ladies-kolhapuri-chappal/00-tan-steps.jpg", alt: "Women's tan Kolhapuri chappals worn with jeans on stone steps", kind: "hero", width: 559, height: 678 },
      { file: "/images/products/ladies-kolhapuri-chappal/01-tan-seated.jpg", alt: "Tan Kolhapuri chappals worn with an embroidered dress", kind: "lifestyle", width: 561, height: 728 },
      { file: "/images/products/ladies-kolhapuri-chappal/02-tan-close.jpg", alt: "Close view of the tan Kolhapuri's medallion strap and braided toe ring", kind: "lifestyle", width: 559, height: 662 },
    ],
    variants: [
      { sku: "AZMIQ-KOLW-TAN-3", title: "UK 3", priceGbp: 3900, inventory: 0 },
      { sku: "AZMIQ-KOLW-TAN-4", title: "UK 4", priceGbp: 3900, inventory: 0 },
      { sku: "AZMIQ-KOLW-TAN-5", title: "UK 5", priceGbp: 3900, inventory: 0 },
      { sku: "AZMIQ-KOLW-TAN-6", title: "UK 6", priceGbp: 3900, inventory: 0 },
      { sku: "AZMIQ-KOLW-TAN-7", title: "UK 7", priceGbp: 3900, inventory: 0 },
      { sku: "AZMIQ-KOLW-TAN-8", title: "UK 8", priceGbp: 3900, inventory: 0 },
    ],
  },
  {
    slug: "squishy-cow",
    title: "Bluebell · Shimmering Highland Squishy Cow",
    seoTitle: "Squishy Cow Toy | Sparkly Blue Highland Cow Squeeze Toy",
    seoDescription: "Squishy cow toy: a sparkly, glitter-filled blue Highland cow to squeeze and stretch. A fun desk toy and party bag gift. Not for under 3s.",
    subtitle: "Squeeze it. Watch it sparkle.",
    summary: "A soft, stretchy squishy cow with a see-through blue body full of glitter. Squeeze it, squish it and watch it pop back into shape.",
    description: "Meet Bluebell, a pocket-sized Highland cow with a see-through blue body full of shimmering glitter. Give her a squeeze and she squishes softly in your hand, then pops back into shape, ready for the next one.\n\n• Soft, stretchy and satisfying to squeeze\n\n• See-through blue body that sparkles in the light\n\n• Shiny horns, little ears, clear legs and a cute cream snout\n\n• Stands on her own four legs on a desk, shelf or bedside table\n\n• About 10 × 7 × 4.5 cm and 110g, so she fits in a hand or a pocket\n\nKeep her on your desk for busy days, squeeze her on long calls, or give her as a birthday treat, a party bag filler or a little gift for anyone who loves cows.\n\nNot suitable for children under 3 years: contains small parts.",
    careInstructions: "Wipe clean with a damp cloth and let her air-dry.\n\nKeep her away from sharp objects, pets, direct sun and heat, and never put her in a microwave or oven. Squeeze her, but do not bite, pierce or overstretch her.\n\nIf the skin ever splits, stop using her and throw her away. Not suitable for children under 3 years: contains small parts. Adult supervision recommended.",
    material: "Soft, stretchy rubber",
    foodGrade: false,
    handcrafted: false,
    finish: "Glitter-filled, see-through blue",
    dimensions: "10 × 7 × 4.5 cm",
    weightGrams: 110,
    leakProof: false,
    categories: ["toys"],
    position: 18,
    images: [
      { file: "/images/products/squishy-cow/00-azmiq-studio.jpg", alt: "Bluebell, the blue squishy Highland cow, side view on white with the AZMIQ logo", kind: "hero", width: 1536, height: 1920 },
      { file: "/images/products/squishy-cow/01-front.jpg", alt: "Front view of the blue squishy cow, showing its eyes, cream snout and shiny horns", kind: "gallery", width: 1536, height: 1920 },
      { file: "/images/products/squishy-cow/02-three-quarter.jpg", alt: "The blue squishy cow from the front left, showing its glittery, bubbly texture", kind: "gallery", width: 1536, height: 1920 },
      { file: "/images/products/squishy-cow/03-on-a-rock.jpg", alt: "The sparkly blue squishy cow standing on a mossy rock in a garden", kind: "lifestyle", width: 1536, height: 1920 },
      { file: "/images/products/squishy-cow/04-features.jpg", alt: "Feature guide for the squishy cow: soft and squeezable, sparkly texture, cute horns and ears, and clear legs", kind: "gallery", width: 1536, height: 1920 },
    ],
    variants: [
      { sku: "AZMIQ-TOY-COW-BLU", title: "Blue", priceGbp: 299, inventory: 15 },
    ],
  },
];

// Presentment pricing lives in lib/presentment.ts so the admin panel can use
// the same rounding when a product is added or repriced.
export { PRESENTMENT_MULTIPLIERS, presentmentPrice } from "../lib/presentment";
