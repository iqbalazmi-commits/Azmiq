/* Verification for delivery pricing rules.
   Run: npx tsx scripts/check-delivered-pricing.ts
   Asserts copper prices as-is converted by currency with freight at
   checkout, jacket/leather rules, other-product delivered pricing,
   one-freight mixed carts, and UK GBP behaviour unchanged. */
import assert from "node:assert";
import {
  deliveredAmount,
  deliveredCompareAt,
  deliveredAdjustment,
  isCopper,
  isJacket,
  isLeather,
  includedShippingFor,
  bundleSaving,
  standardDeliveryCharge,
  leatherDelivery,
  leatherDeliveryAmounts,
  copperFreightAmounts,
  orderFreightCharge,
  LEATHER_FALLBACK_RATES_PER_USD,
} from "../lib/delivered-pricing";
import { computeTotals } from "../lib/pricing";

// Copper hero products: price stays as-is, only converted by currency.
// US list: 500ml $32, hammered $49, dual $58, jug+tumbler $64, complete
// set $76, pair $90, jug $102, jug set $109. No +16/+24 anywhere.
const copperHeroes: [string, Record<string, number>][] = [
  ["Bottle 500ml", { USD: 32, CAD: 44, EUR: 30, AUD: 48 }],
  ["Hammered 920ml", { USD: 49, CAD: 66, EUR: 45, AUD: 74 }],
  ["Dual 950ml", { USD: 58, CAD: 78, EUR: 53, AUD: 87 }],
  ["Jug + tumbler", { USD: 64, CAD: 87, EUR: 59, AUD: 97 }],
  ["Complete set", { USD: 76, CAD: 103, EUR: 70, AUD: 114 }],
  ["Bottle pair", { USD: 90, CAD: 122, EUR: 83, AUD: 136 }],
  ["Hammered jug", { USD: 102, CAD: 139, EUR: 94, AUD: 155 }],
  ["Copper & brass jug set", { USD: 109, CAD: 148, EUR: 100, AUD: 165 }],
];
assert.equal(isCopper(["copper-water-bottles"]), true);
assert.equal(isCopper(["copper-jugs-pitchers"]), true);
assert.equal(isCopper(["leather-jackets"]), false);
for (const [name, base] of copperHeroes) {
  for (const currency of ["USD", "CAD", "EUR", "AUD"] as const) {
    assert.equal(
      deliveredAmount(base[currency] * 100, currency, ["copper-water-bottles"]),
      base[currency] * 100,
      `${name} ${currency} copper price as-is`,
    );
    assert.equal(deliveredAdjustment(currency, ["copper-jugs-pitchers"]), 0);
    assert.equal(includedShippingFor(currency, ["copper-water-bottles"]), 0);
  }
}
// Copper compare-at also as-is; other products keep delivered pricing.
assert.equal(deliveredCompareAt(6400, "USD", ["copper-water-bottles"]), 6400);
assert.equal(deliveredAmount(3200, "USD", ["kitchen-utensils"]), 4800);
assert.equal(deliveredAmount(3200, "AUD", ["kitchen-utensils"]), 5600);
assert.equal(includedShippingFor("USD", ["kitchen-utensils"]), 1600);

// Jackets: reduction 12 USD/EUR, 20 CAD/AUD on delivered price.
// Base presentment for GBP 125 / 150 / 200 jackets -> delivered free price.
const jackets: [string, Record<string, number>, Record<string, number>][] = [
  ["Jacket GBP125", { USD: 160, CAD: 218, EUR: 148, AUD: 243 }, { USD: 164, CAD: 214, EUR: 152, AUD: 247 }],
  ["Jacket GBP150", { USD: 192, CAD: 261, EUR: 177, AUD: 291 }, { USD: 196, CAD: 257, EUR: 181, AUD: 295 }],
  ["Jacket GBP200", { USD: 256, CAD: 348, EUR: 236, AUD: 388 }, { USD: 260, CAD: 344, EUR: 240, AUD: 392 }],
];
assert.equal(isJacket(["leather-jackets"]), true);
assert.equal(isJacket(["copper-water-bottles"]), false);
assert.equal(isJacket(["shoes"]), false);
for (const [name, base, expected] of jackets) {
  for (const currency of ["USD", "CAD", "EUR", "AUD"] as const) {
    assert.equal(
      deliveredAmount(base[currency] * 100, currency, ["leather-jackets"]),
      expected[currency] * 100,
      `${name} ${currency}`,
    );
  }
}
// Net jacket adjustment: +4 USD/EUR/AUD, -4 CAD. Non-jackets unchanged.
assert.equal(deliveredAdjustment("USD", ["leather-jackets"]), 400);
assert.equal(deliveredAdjustment("EUR", ["leather-jackets"]), 400);
assert.equal(deliveredAdjustment("CAD", ["leather-jackets"]), -400);
assert.equal(deliveredAdjustment("AUD", ["leather-jackets"]), 400);
assert.equal(deliveredAdjustment("CAD", ["copper-water-bottles"]), 0);
// Jacket compare-at moves by the same net adjustment.
assert.equal(deliveredCompareAt(20000, "USD", ["leather-jackets"]), 20400);
assert.equal(deliveredCompareAt(20000, "CAD", ["leather-jackets"]), 19600);
assert.equal(deliveredCompareAt(20000, "AUD", ["leather-jackets"]), 20400);
// UK GBP jackets unchanged.
assert.equal(deliveredAmount(15000, "GBP", ["leather-jackets"]), 15000);
assert.equal(deliveredCompareAt(20000, "GBP", ["leather-jackets"]), 20000);
assert.equal(deliveredAdjustment("GBP", ["leather-jackets"]), 0);
// Mixed basket one parcel: jacket over leather threshold does NOT make
// copper freight free, and freight is charged once only.
// CAD jacket 214 + bottle 60 + copper freight (fallback C$27) = 301.
const jacketPlusBottle = computeTotals({
  items: [
    { variantId: "j", quantity: 1, unitAmount: 21400, compareAtAmount: null, includedShippingAmount: 0 },
    { variantId: "b", quantity: 1, unitAmount: 6000, compareAtAmount: null, includedShippingAmount: 0 },
  ],
  currency: "CAD",
  shipping: {
    amount: orderFreightCharge({
      hasCopper: true, currency: "CAD", country: "CA",
      copperFreight: copperFreightAmounts(LEATHER_FALLBACK_RATES_PER_USD),
      leatherCharge: 0,
    }),
    freeOver: null,
  },
});
assert.equal(jacketPlusBottle.bundleSavingTotal, 0);
assert.equal(jacketPlusBottle.shippingTotal, 2700);
assert.equal(jacketPlusBottle.grandTotal, 30100);
const twoJackets = computeTotals({
  items: [{ variantId: "j", quantity: 2, unitAmount: 21400, compareAtAmount: null, includedShippingAmount: 0 }],
  currency: "CAD",
  shipping: { amount: 0, freeOver: null },
});
assert.equal(twoJackets.grandTotal, 42800);

// Other-product compare-at rises by included amount; null stays null.
assert.equal(deliveredCompareAt(6400, "USD", ["kitchen-utensils"]), 8000);
assert.equal(deliveredCompareAt(null, "USD"), null);

// Other products: second item's included shipping deducted, first never.
assert.equal(bundleSaving(1, "USD"), 0);
assert.equal(bundleSaving(2, "USD"), 1600);
assert.equal(bundleSaving(3, "AUD"), 4800);
// Copper: NO bundle deduction; freight US$20 once per order at checkout.
const twoBottles = computeTotals({
  items: [{ variantId: "x", quantity: 2, unitAmount: 3200, compareAtAmount: null, includedShippingAmount: 0 }],
  currency: "USD",
  shipping: { amount: 2000, freeOver: null },
});
assert.equal(twoBottles.bundleSavingTotal, 0);
assert.equal(twoBottles.grandTotal, 8400); // 2 x $32 + $20 freight once

// UK UNCHANGED: GBP price, compare-at, bundle, delivery charge all as before.
assert.equal(deliveredAmount(2500, "GBP"), 2500);
assert.equal(deliveredCompareAt(3200, "GBP"), 3200);
assert.equal(bundleSaving(5, "GBP"), 0);
assert.equal(standardDeliveryCharge("GBP", "GB"), 0);
const ukCart = computeTotals({
  items: [{ variantId: "x", quantity: 2, unitAmount: 2500, compareAtAmount: 3200 }],
  currency: "GBP",
  shipping: { amount: 0, freeOver: null },
});
assert.equal(ukCart.bundleSavingTotal, 0);
assert.equal(ukCart.grandTotal, 5000);

// GBP basket outside UK pays the included portion, unchanged.
assert.equal(standardDeliveryCharge("GBP", "US"), 1600);
assert.equal(standardDeliveryCharge("GBP", "AU"), 2400);
assert.equal(standardDeliveryCharge("USD", "US"), 0);
assert.equal(standardDeliveryCharge("AUD", "AU"), 0);

// COPPER FREIGHT: US$20 converted by FX, rounded whole, once per order.
const copperFallback = copperFreightAmounts(LEATHER_FALLBACK_RATES_PER_USD);
assert.equal(copperFallback.USD, 2000);
assert.equal(copperFallback.CAD, 2700);
assert.equal(copperFallback.AUD, 3000);
assert.equal(copperFallback.EUR, 1800);
// Live-FX style (31 Dec 2026 rates): $20 / C$29 / A$31 / EUR19.
const copperLive = copperFreightAmounts({ USD: 1, CAD: 1.4419, AUD: 1.544765, EUR: 0.943107, GBP: 0.786873 });
assert.equal(copperLive.USD, 2000);
assert.equal(copperLive.CAD, 2900);
assert.equal(copperLive.AUD, 3100);
assert.equal(copperLive.EUR, 1900);
// One freight charge: copper wins, leather never added; UK free; GBP abroad
// keeps existing included-portion charge.
assert.equal(orderFreightCharge({ hasCopper: true, currency: "USD", country: "US", copperFreight: copperLive, leatherCharge: 1500 }), 2000);
assert.equal(orderFreightCharge({ hasCopper: true, currency: "CAD", country: "CA", copperFreight: copperLive, leatherCharge: 0 }), 2900);
assert.equal(orderFreightCharge({ hasCopper: false, currency: "USD", country: "US", copperFreight: copperLive, leatherCharge: 1500 }), 1500);
assert.equal(orderFreightCharge({ hasCopper: false, currency: "USD", country: "US", copperFreight: copperLive, leatherCharge: 0 }), 0);
assert.equal(orderFreightCharge({ hasCopper: true, currency: "USD", country: "GB", copperFreight: copperLive, leatherCharge: 0 }), 0);
assert.equal(orderFreightCharge({ hasCopper: true, currency: "GBP", country: "GB", copperFreight: copperLive, leatherCharge: 0 }), 0);
assert.equal(orderFreightCharge({ hasCopper: true, currency: "GBP", country: "US", copperFreight: copperLive, leatherCharge: 0 }), 1600);

// LEATHER RULE: free over US$120 converted, flat US$15 freight below.
// Fallback (presentment-ratio) amounts:
const fallback = leatherDeliveryAmounts(LEATHER_FALLBACK_RATES_PER_USD);
assert.deepEqual(fallback.USD, { threshold: 12000, freight: 1500 });
assert.deepEqual(fallback.CAD, { threshold: 16300, freight: 2000 });
assert.deepEqual(fallback.AUD, { threshold: 18200, freight: 2300 });
assert.deepEqual(fallback.EUR, { threshold: 11100, freight: 1400 });
// Live-FX style conversion rounds to whole units (31 Dec 2026 rates):
const live = leatherDeliveryAmounts({ USD: 1, CAD: 1.4419, AUD: 1.544765, EUR: 0.943107, GBP: 0.786873 });
assert.deepEqual(live.CAD, { threshold: 17300, freight: 2200 });
assert.deepEqual(live.AUD, { threshold: 18500, freight: 2300 });
assert.deepEqual(live.EUR, { threshold: 11300, freight: 1400 });
// Leather detection and no included shipping in leather prices:
assert.equal(isLeather(["leather-jackets"]), true);
assert.equal(isLeather(["shoes"]), true);
assert.equal(isLeather(["copper-water-bottles"]), false);
assert.equal(includedShippingFor("USD", ["leather-jackets"]), 0);
assert.equal(includedShippingFor("USD", ["copper-water-bottles"]), 0);
assert.equal(deliveredAmount(5000, "USD", ["shoes"]), 5000); // small leather: base price, freight at checkout
assert.equal(deliveredAmount(5000, "GBP", ["shoes"]), 5000);
// Below threshold: flat freight once, progress amount shown.
const below = leatherDelivery(8000, "USD", "US", fallback);
assert.equal(below.charge, 1500);
assert.equal(below.amountToFree, 4000);
// At/above threshold free; jackets already above in every currency.
assert.equal(leatherDelivery(12000, "USD", "US", fallback).charge, 0);
assert.equal(leatherDelivery(16400, "USD", "US", fallback).charge, 0);
assert.equal(leatherDelivery(21400, "CAD", "CA", fallback).charge, 0);
assert.equal(leatherDelivery(24700, "AUD", "AU", fallback).charge, 0);
// No leather / GBP basket / UK destination: no leather freight, UK unchanged.
assert.equal(leatherDelivery(0, "USD", "US", fallback).charge, 0);
assert.equal(leatherDelivery(8000, "GBP", "US", fallback).charge, 0);
assert.equal(leatherDelivery(8000, "USD", "GB", fallback).charge, 0);
// Mixed copper + small leather: ONE freight charge - copper US$20, leather
// US$15 not added on top.
const mixed = computeTotals({
  items: [
    { variantId: "b", quantity: 1, unitAmount: 4900, compareAtAmount: null, includedShippingAmount: 0 },
    { variantId: "w", quantity: 2, unitAmount: 4000, compareAtAmount: null, includedShippingAmount: 0 },
  ],
  currency: "USD",
  shipping: {
    amount: orderFreightCharge({
      hasCopper: true, currency: "USD", country: "US",
      copperFreight: copperFallback,
      leatherCharge: leatherDelivery(8000, "USD", "US", fallback).charge,
    }),
    freeOver: null,
  },
});
assert.equal(mixed.bundleSavingTotal, 0);
assert.equal(mixed.shippingTotal, 2000);
assert.equal(mixed.grandTotal, 4900 + 8000 + 2000);

console.log("delivery pricing checks passed (copper as-is + freight, jackets, leather rule, mixed one-freight, UK unchanged)");
