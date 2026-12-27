/* ===========================================================================
   SEARCH SNIPPETS AND GUIDE COPY (from Search Console, Dec 2026)

   Google was showing these pages but searchers were not clicking: the
   leather collection ranked as plain "Leather", and several copper
   bottles competed for the same generic words. The overrides below give
   each page one clear job in the results. They live in code, not the
   database, so a product rename in admin cannot silently undo them.

   The copper bottles are distinct products (different finishes, sizes and
   prices), so they are deliberately NOT redirected into each other -
   that would break existing links and orders for the other finishes.
   Instead each title names its finish/size, every product canonicalises
   to itself, and the collection page is the hub for the generic
   "copper water bottle" search.

   Copy rule: traditional use may be described as tradition. No health,
   purification, immunity or digestion claims anywhere in this file.
   =========================================================================== */

export type SeoFaq = { question: string; answer: string };
export type SeoLink = { label: string; href: string };

export type CollectionSeo = {
  title: string;
  description: string;
  heading: string;
  intro: string[];
  faqs: SeoFaq[];
  links: SeoLink[];
};

export const COLLECTION_SEO: Record<string, CollectionSeo> = {
  "leather-jackets": {
    title: "Men's & Women's Leather Jackets UK",
    description:
      "Lightweight lambskin leather jackets for men and women, including a men's café racer and a women's belted trench. Free UK delivery in 10–14 calendar days and 14-day returns.",
    heading: "Men's & women's leather jackets",
    intro: [
      "AZMIQ leather jackets are made to be worn every day, not saved for best. The men's café racer is cut from soft, lightweight lambskin, so it drapes rather than stands away from the body, and the women's Roma is a belted leather trench with a tailored fit.",
      "Every jacket is fully lined, finished by hand and available in sizes S to XXL. UK delivery is free and takes 10–14 calendar days, and you have 14 days to return a jacket that is not right.",
    ],
    faqs: [
      {
        question: "Are AZMIQ leather jackets lightweight?",
        answer:
          "Yes. The men's café racer is lambskin leather, which is naturally soft and very lightweight compared with heavier cowhide jackets, while keeping a tailored fit.",
      },
      {
        question: "What sizes do the leather jackets come in?",
        answer:
          "Men's and women's leather jackets are available in sizes S, M, L, XL and XXL. If you are between sizes, contact us before ordering and we will help you choose.",
      },
      {
        question: "How long does UK delivery take?",
        answer:
          "UK delivery is free on every order and takes 10–14 calendar days. You will receive a tracking ID by email as soon as your jacket is shipped.",
      },
      {
        question: "Can I return a leather jacket if the fit is wrong?",
        answer:
          "Yes. You have 14 days to return it, and UK return postage is free. Start the return from the returns page or email shop@azmiq.com.",
      },
    ],
    links: [
      { label: "Men's lambskin café racer jacket", href: "/products/mens-leather-jacket" },
      { label: "Women's belted leather trench", href: "/products/womens-leather-jacket" },
      { label: "Delivery information", href: "/policies/shipping" },
      { label: "Returns and refunds", href: "/returns" },
      { label: "Contact AZMIQ", href: "/contact" },
    ],
  },

  "copper-water-bottles": {
    title: "Pure Copper Water Bottles UK — Tamra Jal Bottles",
    description:
      "Handcrafted 100% pure copper water bottles in smooth, matte, hammered and hand-etched finishes, including 500ml and 950ml sizes. Free UK delivery in 10–14 calendar days.",
    heading: "Pure copper water bottles",
    intro: [
      "Every AZMIQ copper water bottle is handcrafted from 100% pure copper with no lining or coating inside and a leak-proof, silicone-sealed cap. Choose a smooth 500ml bottle for a bag, a matte velvet finish that resists fingerprints, a hand-hammered bottle, a hand-etched design, or the larger 950ml size for home and longer days.",
      "Copper bottles are traditionally used for tamra jal — water stored overnight in a copper vessel as part of an Ayurvedic routine. We describe that tradition as tradition only and make no health claims for it. UK delivery is free and takes 10–14 calendar days, with 14-day returns.",
    ],
    faqs: [
      {
        question: "What is tamra jal?",
        answer:
          "Tamra jal is the Ayurvedic tradition of storing plain drinking water overnight in a copper vessel, typically for six to eight hours at room temperature, and drinking it in the morning. Our tamra jal guide explains the practice and how to look after the vessel.",
      },
      {
        question: "Which copper bottle size should I choose?",
        answer:
          "The 500ml smooth bottle suits a bag or desk. The 950ml hand-hammered bottle holds nearly a litre for home or a full day out. Matte and hand-etched finishes are there if the look of the bottle matters as much as the size.",
      },
      {
        question: "How do I clean a pure copper water bottle?",
        answer:
          "Hand wash only, never in a dishwasher. Wipe a lacquered outside with a soft damp cloth, and clean the bare copper inside with lemon and salt, then rinse and dry fully. The copper care guide has the full routine.",
      },
      {
        question: "Can I put juice or fizzy drinks in a copper bottle?",
        answer:
          "No. Use plain drinking water only. Acidic drinks such as citrus juice or vinegar react with copper, and a sealed bottle should never hold boiling or fizzy liquid.",
      },
      {
        question: "How long does UK delivery take?",
        answer:
          "UK delivery is free on every order and takes 10–14 calendar days. You will receive a tracking ID by email as soon as your bottle is shipped.",
      },
    ],
    links: [
      { label: "Tamra jal guide", href: "/ayurveda" },
      { label: "Copper care guide", href: "/copper-care" },
      { label: "Copper jugs & pitchers", href: "/collections/copper-jugs-pitchers" },
      { label: "Pure copper balls with cotton pouch", href: "/products/azmiq-pure-copper-balls-handmade-with-cotton-pouch" },
      { label: "Contact AZMIQ", href: "/contact" },
    ],
  },

  "kitchen-utensils": {
    title: "Acacia Wood Kitchen Utensils UK",
    description:
      "Acacia wood kitchen utensils and serving pieces, including a 10-piece utensil set with holder. Gentle on non-stick pans, plastic-free, with free UK delivery in 10–14 calendar days.",
    heading: "Acacia wood kitchen utensils",
    intro: [
      "Acacia is a dense, hard-wearing wood with a rich natural grain, which is why it is widely used for kitchen utensils and serving boards. It is gentle on non-stick pans, does not conduct heat into the handle the way metal does, and each piece has its own grain pattern.",
      "Look after acacia by hand washing, drying it straight away and never leaving it to soak. UK delivery is free and takes 10–14 calendar days, with 14-day returns.",
    ],
    faqs: [
      {
        question: "Is acacia wood good for kitchen utensils?",
        answer:
          "Yes. Acacia is dense and hard-wearing, resists everyday kitchen knocks well, and is gentle on non-stick and coated pans. Its natural grain also means no two utensils look exactly alike.",
      },
      {
        question: "How do I care for acacia wood utensils?",
        answer:
          "Hand wash in warm soapy water, dry immediately and store somewhere airy. Do not soak acacia or put it in a dishwasher. If the wood starts to look dry, rub in a little food-safe oil and wipe off the excess.",
      },
      {
        question: "How long does UK delivery take?",
        answer:
          "UK delivery is free on every order and takes 10–14 calendar days. You will receive a tracking ID by email as soon as your order is shipped.",
      },
    ],
    links: [
      { label: "Acacia wood utensil set, 10 piece", href: "/products/azmiq-acacia-wood-kitchen-utensil-set-10-piece" },
      { label: "All products", href: "/collections/all" },
      { label: "Delivery information", href: "/policies/shipping" },
      { label: "Contact AZMIQ", href: "/contact" },
    ],
  },

  "copper-jugs-pitchers": {
    title: "Copper Jugs & Pitchers UK — Lidded Water Pitchers",
    description:
      "Handcrafted pure copper jugs and lidded water pitchers for the table and for storing water overnight. Free UK delivery in 10–14 calendar days and 14-day returns.",
    heading: "Copper jugs & pitchers",
    intro: [
      "A copper jug or lidded pitcher is the tabletop version of the tamra jal tradition: fill it with plain drinking water in the evening, cover it, and pour in the morning. Each piece is handcrafted from pure copper and finished by hand, so small variations are part of the character.",
      "UK delivery is free and takes 10–14 calendar days, with 14-day returns.",
    ],
    faqs: [
      {
        question: "What is a copper pitcher used for?",
        answer:
          "For storing and serving plain drinking water, including the traditional tamra jal practice of leaving water in a copper vessel overnight. We make no health claims for the practice.",
      },
      {
        question: "How do I clean a copper jug?",
        answer:
          "Hand wash only. Clean the bare copper inside with lemon and salt, rinse and dry fully, and wipe any lacquered outside with a soft damp cloth only.",
      },
    ],
    links: [
      { label: "Pure copper water bottles", href: "/collections/copper-water-bottles" },
      { label: "Tamra jal guide", href: "/ayurveda" },
      { label: "Copper care guide", href: "/copper-care" },
    ],
  },

  all: {
    title: "All Products — Copper Drinkware, Leather Jackets & Acacia",
    description:
      "The complete AZMIQ collection: pure copper water bottles, jugs and pitchers, men's and women's leather jackets, and acacia wood kitchen utensils. Free UK delivery in 10–14 calendar days.",
    heading: "Everything",
    intro: [
      "The complete AZMIQ collection in one place: handcrafted pure copper drinkware, lightweight lambskin leather jackets for men and women, and acacia wood kitchen utensils. UK delivery is free on every order and takes 10–14 calendar days.",
    ],
    faqs: [],
    links: [
      { label: "Pure copper water bottles", href: "/collections/copper-water-bottles" },
      { label: "Men's & women's leather jackets", href: "/collections/leather-jackets" },
      { label: "Acacia wood kitchen utensils", href: "/collections/kitchen-utensils" },
    ],
  },
};

/** Per-product search titles/descriptions. Each names the thing that makes
    that product different, so near-identical bottles stop competing for
    the same snippet. Products not listed keep their database SEO fields. */
export const PRODUCT_SEO: Record<string, { title: string; description: string }> = {
  "azmiq-pure-copper-water-bottle-500ml": {
    title: "500ml Pure Copper Water Bottle — Smooth & Leak-Proof",
    description:
      "Prana Petite: a smooth, polished 500ml bottle in 100% pure copper with no lining inside and a leak-proof cap. Handcrafted, with free UK delivery in 10–14 calendar days.",
  },
  "pure-copper-water-bottle": {
    title: "Matte Pure Copper Water Bottle — Velvet Finish, Leak-Proof",
    description:
      "Layla Velours: pure copper inside with a velvet-matte, fingerprint-resistant finish outside and a leak-proof lid. Handcrafted, with free UK delivery in 10–14 calendar days.",
  },
  "ayurvedic-copper-water-bottle": {
    title: "Hand-Etched Copper Water Bottle — Noor Heirloom",
    description:
      "Noor Heirloom: patterns etched by hand into pure copper with an antique finish, no lining inside and a leak-proof cap. Free UK delivery in 10–14 calendar days.",
  },
  "premium-handcrafted-hammered-copper-water-bottle-leak-proof-rust-resistant": {
    title: "Hand-Hammered Copper Water Bottle — Tamra Atelier",
    description:
      "Tamra Atelier: a hand-hammered bottle in 100% pure copper, shaped strike by strike, with no lining inside and a leak-proof cap. Free UK delivery in 10–14 calendar days.",
  },
  "premium-dual-hammered-copper-water-bottle-100-pure-copper-ayurvedic-health-benefits-leak-proof-eco-friendly-design-950ml": {
    title: "950ml Hand-Hammered Copper Water Bottle — Tamra Grande",
    description:
      "Tamra Grande: the large 950ml hand-hammered bottle in 100% pure copper with no lining inside and a leak-proof cap. Free UK delivery in 10–14 calendar days.",
  },
  "azmiq-pure-copper-balls-handmade-with-cotton-pouch": {
    title: "Pure Copper Balls for Bottles & Jugs — With Cotton Pouch",
    description:
      "Handmade pure copper balls with a cotton pouch, for use in a water bottle or jug as part of the traditional tamra jal routine. Free UK delivery in 10–14 calendar days.",
  },
  "mens-leather-jacket": {
    title: "Men's Lambskin Leather Café Racer Jacket UK",
    description:
      "Milano: a men's café racer in soft, very lightweight lambskin leather with a tailored fit, sizes S to XXL. Free UK delivery in 10–14 calendar days and 14-day returns.",
  },
  "womens-leather-jacket": {
    title: "Women's Belted Leather Trench Coat UK",
    description:
      "Roma: a women's belted leather trench with a tailored fit, sizes S to XXL. Free UK delivery in 10–14 calendar days and 14-day returns.",
  },
  "azmiq-acacia-wood-kitchen-utensil-set-10-piece": {
    title: "Acacia Wood Kitchen Utensil Set — 10 Piece With Holder",
    description:
      "A 10-piece acacia wood kitchen utensil set with holder. Dense, hard-wearing wood that is gentle on non-stick pans. Free UK delivery in 10–14 calendar days.",
  },
};

/** Guide links shown under copper bottle products, so the generic search
    intent lands on the collection and guides as well as the product. */
export const COPPER_BOTTLE_LINKS: SeoLink[] = [
  { label: "Compare all pure copper water bottles", href: "/collections/copper-water-bottles" },
  { label: "Tamra jal guide: storing water in copper", href: "/ayurveda" },
  { label: "How to clean and care for copper", href: "/copper-care" },
  { label: "Copper jugs & pitchers", href: "/collections/copper-jugs-pitchers" },
];

export const LEATHER_LINKS: SeoLink[] = [
  { label: "Men's & women's leather jackets", href: "/collections/leather-jackets" },
  { label: "Delivery information", href: "/policies/shipping" },
  { label: "Returns and refunds", href: "/returns" },
  { label: "Contact AZMIQ about sizing", href: "/contact" },
];
