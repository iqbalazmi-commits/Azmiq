"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { loadStripe, type Appearance, type Stripe } from "@stripe/stripe-js";
import { Building2, CreditCard, Loader2, Lock } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Field, Select } from "@/components/ui/Field";
import { formatMoney, type Currency } from "@/lib/money";
import { toMajorUnits, track, trackKlaviyo } from "@/lib/analytics";
import { readAttribution } from "@/lib/attribution";
import { countryName } from "@/lib/currency";
import { dutyNotice, standardDeliveryCharge } from "@/lib/delivered-pricing";

/* ===========================================================================
   CHECKOUT

   Two steps on one page: who and where, then how to pay. The customer is never
   asked to create an account - guest is the default and the only required
   identity is an email address to send the receipt to.

   The amount is never held in this component's state as something the server
   will trust. /api/checkout recalculates the entire order from the database
   and returns a client secret for that amount; the number shown here is only
   ever a display of what the server decided.
   =========================================================================== */

type Rate = {
  id: string;
  name: string;
  description: string | null;
  amount: number;
  freeOver: number | null;
  minDeliveryDays: number | null;
  maxDeliveryDays: number | null;
};

type Zone = {
  id: string;
  name: string;
  countries: string[];
  dutiesNotice: string | null;
  rates: Rate[];
};

type Props = {
  zones: Zone[];
  countries: { code: string; name: string }[];
  currency: Currency;
  initialCountry: string;
  customerEmail: string | null;
  customerName: string | null;
  publishableKey: string | null;
  cartLines: { sku: string; title: string; quantity: number; unitAmount: number }[];
  /** The basket total after any discount: what the free-delivery threshold
      is measured against, exactly as the server does it (lib/pricing.ts). */
  itemsTotal: number;
  /** Flat leather freight (converted US$15) when leather subtotal is below
      the free threshold; charged only for non-UK destinations. Server
      recalculates - this is display only, matching lib/cart.ts. */
  leatherFreight: number;
  leatherThreshold: number | null;
  /** Copper in basket: converted US$20 freight once per order at checkout
      (non-UK, non-GBP); leather freight is then not added. Display only,
      server recalculates in lib/cart.ts. */
  hasCopper: boolean;
  /** USA leather duty is included in the price (Azmi, 1 Jan 2027). */
  hasLeather: boolean;
  hasOtherItems: boolean;
  copperFreight: number;
  /** Which ways of paying this shop currently accepts. At least one is true,
      or the checkout page would not have rendered the form at all. */
  cardAvailable: boolean;
  bankTransferAvailable: boolean;
};

type PaymentMethod = "card" | "bank_transfer";

let stripePromise: Promise<Stripe | null> | null = null;
function getStripe(key: string) {
  if (!stripePromise) stripePromise = loadStripe(key);
  return stripePromise;
}

/* Stripe renders the card fields inside its own iframe, so our custom
   properties cannot cascade in - the appearance API needs literal values.

   Reading them back out of the live token file, rather than copying hexes by
   hand, is the whole point: the hand-copied version silently kept the old teal
   palette right through the rebrand, on the one screen where money changes
   hands. Anything defined in tokens.css now follows automatically. */
function token(name: string, fallback: string): string {
  if (typeof window === "undefined") return fallback;
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}

export function CheckoutForm(props: Props) {
  const router = useRouter();
  const [method, setMethod] = useState<PaymentMethod>(
    props.cardAvailable ? "card" : "bank_transfer",
  );
  const [email, setEmail] = useState(props.customerEmail ?? "");
  const [name, setName] = useState(props.customerName ?? "");
  const [line1, setLine1] = useState("");
  const [line2, setLine2] = useState("");
  const [city, setCity] = useState("");
  const [region, setRegion] = useState("");
  const [postcode, setPostcode] = useState("");
  const [country, setCountry] = useState(props.initialCountry);
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [isGift, setIsGift] = useState(false);
  const [giftMessage, setGiftMessage] = useState("");
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [basketReminderConsent, setBasketReminderConsent] = useState(false);
  // Consent-gated early capture: only when the reminder box is ticked and the
  // email looks valid, so an abandoned basket can be reminded once.
  function captureBasket(nextEmail = email, consent = basketReminderConsent) {
    if (!consent || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextEmail)) return;
    fetch("/api/checkout/capture", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: nextEmail, basketReminderConsent: true, attribution: readAttribution() }),
    }).catch(() => {});
  }

  const [rateId, setRateId] = useState("");
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [amount, setAmount] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [pending, setPending] = useState(false);
  const paymentRef = useRef<HTMLElement>(null);

  // Editing a field clears its error (and the stale summary) straight away,
  // so a fixed field never still looks broken on a phone.
  function clearError(id: string) {
    setError(null);
    setFieldErrors((prev) => {
      if (!prev[id]) return prev;
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }
  const edit = (id: string, set: (v: string) => void) => (v: string) => {
    set(v);
    clearError(id);
  };

  // Bring the first problem to the shopper: on mobile the error summary sits
  // far below the field that needs fixing, so scroll and focus it.
  function showFirstError(errors: Record<string, string[]>) {
    const order = ["email", "name", "line1", "city", "postcode", "country"];
    const first = order.find((id) => errors[id]?.length);
    if (!first) return;
    requestAnimationFrame(() => {
      const el = document.getElementById(first);
      el?.scrollIntoView({ block: "center", behavior: "smooth" });
      el?.focus({ preventScroll: true });
    });
  }

  // When the payment step appears it is below the (now disabled) address
  // form; take the shopper to it instead of leaving them at the button.
  useEffect(() => {
    if (clientSecret) {
      paymentRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
    }
  }, [clientSecret]);
  // Held true across the navigation to the instructions page, so the order
  // cannot be submitted a second time while the router is still working.
  const [redirecting, setRedirecting] = useState(false);

  const zone = useMemo(
    () =>
      props.zones.find((z) => z.countries.includes(country)) ??
      props.zones.find((z) => z.countries.includes("*")) ??
      null,
    [props.zones, country],
  );

  // Empty deps is deliberate: `token` reads the stylesheet, not props or state,
  // so there is nothing to react to. useMemo re-runs during client hydration,
  // which is where `window` exists and the real values come back.
  const appearance: Appearance = useMemo(
    () => ({
      theme: "flat",
      variables: {
        colorPrimary: token("--color-surface-brand", "#18181B"),
        // Matches the address inputs above it, which are bg-surface-raised.
        colorBackground: token("--color-surface-raised", "#F4F4F5"),
        colorText: token("--color-ink", "#18181B"),
        colorTextSecondary: token("--color-ink-muted", "#52525B"),
        colorDanger: token("--color-danger", "#C81E1E"),
        borderRadius: token("--radius-md", "8px"),
        // Our body face is self-hosted by next/font and unreachable from
        // Stripe's iframe. Pulling it from a CDN instead would add a
        // third-party request to the payment step for three numeric fields,
        // so match the metrics with a system stack rather than pay that.
        fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
        spacingUnit: "4px",
      },
    }),
    [],
  );

  // Reset the delivery choice when the destination changes - a UK rate is not
  // valid for a parcel going to Australia.
  useEffect(() => {
    setRateId(zone?.rates[0]?.id ?? "");
    setClientSecret(null);
  }, [zone]);

  async function submitDetails(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    // Check required fields here first, so every missing field is
    // highlighted with its own message. The server only reports the nested
    // address as one lump, which left shoppers guessing what to fix.
    const errors: Record<string, string[]> = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
      errors.email = ["Enter a valid email address."];
    if (!name.trim()) errors.name = ["Enter your full name."];
    if (!line1.trim()) errors.line1 = ["Enter your address."];
    if (!city.trim()) errors.city = ["Enter your city."];
    if (!postcode.trim()) errors.postcode = ["Enter your postcode."];
    if (!country) errors.country = ["Choose your country."];
    if (Object.keys(errors).length) {
      setFieldErrors(errors);
      setError("Please check the highlighted fields.");
      showFirstError(errors);
      return;
    }

    setError(null);
    setFieldErrors({});
    setPending(true);

    try {
      // One automatic retry: on a weak mobile connection the first request
      // can drop before any reply, and the server reuses the pending order,
      // so retrying cannot create a second charge.
      const postCheckout = () => fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          shippingAddress: { name, line1, line2, city, region, postcode, country, phone },
          shippingRateId: rateId,
          customerNote: note,
          isGift,
          giftMessage: isGift ? giftMessage : "",
          marketingConsent,
          paymentMethod: method,
          attribution: readAttribution(),
        }),
      });
      let response: Response;
      try {
        response = await postCheckout();
      } catch {
        await new Promise((resolve) => setTimeout(resolve, 800));
        response = await postCheckout();
      }
      // A non-JSON reply (hosting error page) must not throw here and be
      // reported as "could not reach the payment service".
      const body = await response.json().catch(() => null);

      if (!response.ok || !body) {
        setError(body?.error ?? "Payment could not be started. Please try again in a moment.");
        setFieldErrors(body?.issues ?? {});
        showFirstError(body?.issues ?? {});
        return;
      }

      // A bank transfer is already an order at this point - there is no card
      // step to render, so send them straight to the instructions page. Keep
      // `pending` true so the button cannot be pressed twice while routing.
      if (body.bankTransfer) {
        setRedirecting(true);
        router.push(`/checkout/confirmation?order=${body.orderId}`);
        return;
      }

      setClientSecret(body.clientSecret);
      setAmount(body.amount);

      track("begin_checkout", {
        currency: props.currency,
        value: toMajorUnits(body.amount),
        items: props.cartLines.map((l) => ({
          item_id: l.sku,
          item_name: l.title,
          price: toMajorUnits(l.unitAmount),
          quantity: l.quantity,
        })),
      });
      trackKlaviyo("Started Checkout", {
        value: toMajorUnits(body.amount),
        Items: props.cartLines.map((l) => ({ SKU: l.sku, ProductName: l.title, Quantity: l.quantity })),
      });
    } catch {
      setError("We could not reach the payment service. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-10">
      {/* ------------------------------------------- GUEST VS ACCOUNT ---- */}
      {!props.customerEmail ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-lg border-2 border-surface-brand bg-surface-brand-wash p-5">
            <p className="font-medium text-ink">Checkout as a guest</p>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
              No account, no password. We will email your receipt and tracking.
            </p>
          </div>
          <div className="rounded-lg border border-border-control bg-surface-raised p-5">
            <p className="font-medium text-ink">Already have an account?</p>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
              <Link
                href="/account/sign-in?next=/checkout"
                className="text-ink-brand underline underline-offset-4"
              >
                Sign in
              </Link>{" "}
              to use a saved address and see your order history.
            </p>
          </div>
        </div>
      ) : null}

      {/* -------------------------------------------------- STEP 1 ------ */}
      <form onSubmit={submitDetails} noValidate>
        <fieldset disabled={!!clientSecret}>
          <legend className="font-serif text-2xl text-ink">1. Where it is going</legend>

          <div className="mt-6 grid gap-5">
            <Field
              id="email"
              label="Email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={edit("email", setEmail)}
              onBlur={() => captureBasket()}
              error={fieldErrors.email?.[0]}
              hint="For your receipt and delivery updates, and up to two reminders if you do not finish."
            />
            <Field
              id="name"
              label="Full name"
              required
              autoComplete="name"
              value={name}
              onChange={edit("name", setName)}
              error={fieldErrors.name?.[0]}
            />
            <Field
              id="line1"
              label="Address"
              required
              autoComplete="address-line1"
              value={line1}
              onChange={edit("line1", setLine1)}
              error={fieldErrors.line1?.[0]}
            />
            <Field
              id="line2"
              label="Apartment, suite, etc."
              optional
              autoComplete="address-line2"
              value={line2}
              onChange={setLine2}
            />

            <div className="grid gap-5 sm:grid-cols-2">
              <Field id="city" label="City" required autoComplete="address-level2" value={city} onChange={edit("city", setCity)} error={fieldErrors.city?.[0]} />
              <Field
                id="region"
                label="County or state"
                optional
                autoComplete="address-level1"
                value={region}
                onChange={setRegion}
              />
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field
                id="postcode"
                label="Postcode"
                required
                autoComplete="postal-code"
                value={postcode}
                onChange={edit("postcode", setPostcode)}
                error={fieldErrors.postcode?.[0]}
              />
              <Select
                id="country"
                label="Country"
                required
                autoComplete="country"
                value={country}
                onChange={edit("country", setCountry)}
                error={fieldErrors.country?.[0]}
                options={props.countries.map((c) => ({ value: c.code, label: c.name }))}
              />
            </div>

            <Field
              id="phone"
              label="Phone"
              optional
              type="tel"
              autoComplete="tel"
              value={phone}
              onChange={setPhone}
              hint="Only used if the courier needs to reach you."
            />
          </div>

          {/* ----------------------------------------------- DELIVERY --- */}
          <fieldset className="mt-10">
            <legend className="font-serif text-2xl text-ink">2. Delivery</legend>
            <p className="mt-2 text-sm font-medium text-ink-wellness">
              {country === "GB"
                ? "Free UK delivery · 10–14 calendar days"
                : props.hasCopper
                  ? `Delivery calculated at checkout · 7–10 days — one freight charge per order to ${countryName(country)}.`
                  : props.leatherFreight > 0 && props.leatherThreshold
                    ? `Tracked delivery to ${countryName(country)} · 7–10 days — leather delivery is free over ${formatMoney(props.leatherThreshold, props.currency)}; below that, one flat freight charge per order.`
                    : `Free tracked delivery to ${countryName(country)} · 7–10 days.`}
            </p>

            {zone?.rates.length ? (
              <div className="mt-6 flex flex-col gap-3">
                {zone.rates.map((rate) => {
                  const selected = rate.id === rateId;
                  // Display exactly what the server charges
                  // (orderFreightCharge in lib/cart.ts): UK free; GBP basket
                  // abroad pays the included portion; copper pays converted
                  // US$20 freight once; otherwise leather freight if below
                  // threshold. One parcel, one freight charge.
                  const displayAmount =
                    country === "GB"
                      ? 0
                      : props.currency === "GBP"
                        ? standardDeliveryCharge(props.currency, country)
                        : props.hasCopper
                          ? props.copperFreight
                          : props.leatherFreight;
                  const days =
                    rate.minDeliveryDays && rate.maxDeliveryDays
                      ? `${rate.minDeliveryDays}-${rate.maxDeliveryDays} calendar days`
                      : null;
                  return (
                    <label
                      key={rate.id}
                      className={
                        "flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition-colors " +
                        (selected
                          ? "border-surface-brand bg-surface-brand-wash"
                          : "border-border-control bg-surface-raised hover:border-ink")
                      }
                    >
                      <input
                        type="radio"
                        name="shippingRate"
                        value={rate.id}
                        checked={selected}
                        onChange={() => setRateId(rate.id)}
                        className="mt-1 h-4 w-4 accent-[var(--color-surface-brand)]"
                      />
                      <span className="flex-1">
                        <span className="flex flex-wrap items-baseline justify-between gap-2">
                          <span className="font-medium text-ink">{rate.name}</span>
                          <span className="tabular-nums text-ink">
                            {displayAmount === 0 ? (
                              <span className="font-medium text-ink-wellness">Free</span>
                            ) : (
                              formatMoney(displayAmount, props.currency)
                            )}
                          </span>
                        </span>
                        <span className="mt-0.5 block text-sm text-ink-muted">
                          {[rate.description, days].filter(Boolean).join(" · ")}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            ) : (
              <p className="mt-4 text-sm text-ink-muted">
                We do not currently ship to that country. Please{" "}
                <Link href="/contact" className="text-ink-brand underline underline-offset-4">
                  get in touch
                </Link>{" "}
                and we will see what we can do.
              </p>
            )}

            {country !== "GB" ? (
              <p className="mt-4 rounded-md bg-surface-sunken p-3 text-sm leading-relaxed text-ink-muted">
                {dutyNotice(country, props.hasLeather, props.hasOtherItems)}
              </p>
            ) : null}
            {zone?.dutiesNotice ? (
              <p className="mt-4 rounded-md bg-surface-sunken p-3 text-sm leading-relaxed text-ink-muted">
                {zone.dutiesNotice}
              </p>
            ) : null}
          </fieldset>

          <Field
            id="note"
            label="Delivery note"
            optional
            multiline
            value={note}
            onChange={setNote}
            className="mt-8"
            hint="Safe place, access code, anything the courier should know."
          />

          {/* Gift option: packed as a gift, no prices in the parcel, with an
              optional message. Shown to the shop on the order and in the
              new-order email. */}
          <div className="mt-6 rounded-md border border-border bg-surface-raised p-4">
            <label className="flex cursor-pointer items-start gap-3 text-sm">
              <input
                type="checkbox"
                checked={isGift}
                onChange={(e) => setIsGift(e.target.checked)}
                className="mt-1 h-4 w-4 accent-[var(--color-surface-brand)]"
              />
              <span>
                <span className="font-medium text-ink">This is a gift</span>
                <span className="block text-ink-muted">
                  We will pack it as a gift and leave the prices out of the parcel.
                </span>
              </span>
            </label>
            {isGift ? (
              <div className="mt-4">
                <label htmlFor="giftMessage" className="text-sm font-medium text-ink">
                  Gift message <span className="font-normal text-ink-muted">(optional)</span>
                </label>
                <textarea
                  id="giftMessage"
                  value={giftMessage}
                  onChange={(e) => setGiftMessage(e.target.value.slice(0, 300))}
                  rows={3}
                  maxLength={300}
                  placeholder="Happy birthday! With love, Sam"
                  className="mt-1.5 w-full rounded-md border border-border-control bg-surface px-3 py-2.5 text-base text-ink"
                />
                <p className="mt-1 text-right text-xs text-ink-muted">{giftMessage.length}/300</p>
              </div>
            ) : null}
          </div>

          <label className="mt-6 flex items-start gap-3 text-sm">
            <input type="checkbox" checked={basketReminderConsent}
              onChange={(e) => { setBasketReminderConsent(e.target.checked); captureBasket(email, e.target.checked); }}
              className="mt-1 h-4 w-4 accent-[var(--color-surface-brand)]" />
            <span className="text-ink-muted">Email me up to two reminders if I don&rsquo;t finish this order.</span>
          </label>
          <label className="mt-4 flex items-start gap-3 text-sm">
            <input
              type="checkbox"
              checked={marketingConsent}
              onChange={(e) => setMarketingConsent(e.target.checked)}
              className="mt-1 h-4 w-4 accent-[var(--color-surface-brand)]"
            />
            <span className="text-ink-muted">
              Email me occasionally about new pieces and copper care. No more than monthly, and you
              can unsubscribe in one click.
            </span>
          </label>

          {error ? (
            <p role="alert" className="mt-6 rounded-md bg-danger-wash p-3 text-sm text-danger">
              {error}
            </p>
          ) : null}

          {/* Only worth asking when there is genuinely a choice. */}
          {!clientSecret && props.cardAvailable && props.bankTransferAvailable ? (
            <fieldset className="mt-10">
              <legend className="font-serif text-2xl text-ink">How would you like to pay?</legend>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <MethodChoice
                  checked={method === "card"}
                  onSelect={() => setMethod("card")}
                  Icon={CreditCard}
                  title="Card"
                  blurb="Visa, Mastercard, Amex, Apple Pay or Google Pay. Instant — we post it straight away."
                />
                <MethodChoice
                  checked={method === "bank_transfer"}
                  onSelect={() => setMethod("bank_transfer")}
                  Icon={Building2}
                  title="Bank transfer"
                  blurb="Pay from your banking app. We reserve your order and post it once the payment lands."
                />
              </div>
            </fieldset>
          ) : null}

          {!clientSecret ? (
            <div className="sticky bottom-0 z-40 -mx-5 mt-8 border-t border-border bg-surface/95 px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-md lg:static lg:mx-0 lg:border-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none">
            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={pending || redirecting || !rateId}
            >
              {pending || redirecting ? (
                <>
                  <Loader2 size={18} className="animate-spin" aria-hidden="true" />
                  {method === "bank_transfer" ? "Placing your order" : "Preparing payment"}
                </>
              ) : method === "bank_transfer" ? (
                "Place order"
              ) : (
                "Continue to payment"
              )}
            </Button>
            </div>
          ) : null}

          {!clientSecret && method === "bank_transfer" ? (
            <p className="mt-3 text-center text-xs leading-relaxed text-ink-muted">
              You will see our account details and your payment reference on the next page, and we
              will email them to you as well. Nothing is charged automatically.
            </p>
          ) : null}
        </fieldset>
      </form>

      {/* -------------------------------------------------- STEP 3 ------ */}
      {clientSecret && props.publishableKey ? (
        <section ref={paymentRef} className="scroll-mt-28">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="font-serif text-2xl text-ink">3. Payment</h2>
            <button
              type="button"
              onClick={() => setClientSecret(null)}
              className="text-sm text-ink-brand underline underline-offset-4"
            >
              Edit delivery details
            </button>
          </div>

          <p className="mt-2 flex items-center gap-2 text-sm text-ink-muted">
            <Lock size={14} aria-hidden="true" />
            Card details are entered directly with Stripe and never reach our servers.
            Your postcode is filled in from your delivery address — check it matches
            your card. The &ldquo;save my information&rdquo; part is optional.
          </p>

          <div className="mt-6">
            <Elements
              stripe={getStripe(props.publishableKey)}
              options={{ clientSecret, appearance }}
            >
              <PaymentStep
                amount={amount}
                currency={props.currency}
                billing={{ name, email, line1, line2, city, region, postcode, country }}
              />
            </Elements>
          </div>
        </section>
      ) : null}
    </div>
  );
}

/* A radio in substance - one of a set, arrow-key navigable, announced as a
   radio - but with the whole card as the hit area. */
function MethodChoice({
  checked, onSelect, Icon, title, blurb,
}: {
  checked: boolean;
  onSelect: () => void;
  Icon: React.ComponentType<{ size?: number; "aria-hidden"?: boolean }>;
  title: string;
  blurb: string;
}) {
  return (
    <label
      className={
        "flex cursor-pointer gap-3 rounded-lg border p-4 transition-colors " +
        (checked
          ? "border-2 border-surface-brand bg-surface-brand-wash"
          : "border-border-control bg-surface-raised hover:border-ink/25")
      }
    >
      <input
        type="radio"
        name="paymentMethod"
        checked={checked}
        onChange={onSelect}
        className="mt-1 h-4 w-4 shrink-0 accent-[var(--color-surface-brand)]"
      />
      <span className="min-w-0">
        <span className="flex items-center gap-2 font-medium text-ink">
          <Icon size={16} aria-hidden={true} />
          {title}
        </span>
        <span className="mt-1 block text-sm leading-relaxed text-ink-muted">{blurb}</span>
      </span>
    </label>
  );
}

function PaymentStep({
  amount, currency, billing,
}: {
  amount: number | null;
  currency: Currency;
  billing: {
    name: string; email: string; line1: string; line2: string;
    city: string; region: string; postcode: string; country: string;
  };
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function pay(event: React.FormEvent) {
    event.preventDefault();
    if (!stripe || !elements) return;

    setPending(true);
    setError(null);

    const result = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: `${window.location.origin}/checkout/confirmation`,
      },
    });

    // Reaching here at all means the redirect did not happen, which means
    // something went wrong. On success the browser has already left.
    if (result.error) {
      setError(result.error.message ?? "Your payment could not be completed.");
      setPending(false);
    }
  }

  return (
    <form onSubmit={pay}>
      {/* Apple Pay and Google Pay appear here automatically once the domain is
          verified in Stripe - they are wallets inside Payment Element, not a
          separate integration. */}
      <PaymentElement
        options={{
          layout: "tabs",
          // Prefill from the delivery address so the postcode box is not an
          // empty field wearing a placeholder that looks already filled in.
          defaultValues: {
            billingDetails: {
              name: billing.name,
              email: billing.email,
              address: {
                line1: billing.line1,
                line2: billing.line2,
                city: billing.city,
                state: billing.region,
                postal_code: billing.postcode,
                country: billing.country,
              },
            },
          },
        }}
      />

      {error ? (
        <p role="alert" className="mt-5 rounded-md bg-danger-wash p-3 text-sm text-danger">
          {error}
        </p>
      ) : null}

      <div className="sticky bottom-0 z-40 -mx-5 mt-7 border-t border-border bg-surface/95 px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-md lg:static lg:mx-0 lg:border-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none">
      <Button type="submit" size="lg" className="w-full" disabled={!stripe || pending}>
        {pending ? (
          <>
            <Loader2 size={18} className="animate-spin" aria-hidden="true" />
            Processing
          </>
        ) : amount !== null ? (
          `Pay ${formatMoney(amount, currency)}`
        ) : (
          "Pay now"
        )}
      </Button>
      </div>

      <p className="mt-4 text-center text-xs leading-relaxed text-ink-muted">
        By paying you agree to our{" "}
        <Link href="/policies/terms" className="underline underline-offset-4">
          terms
        </Link>{" "}
        and{" "}
        <Link href="/policies/refunds" className="underline underline-offset-4">
          refund policy
        </Link>
        . You have 14 days to cancel under the Consumer Contracts Regulations.
      </p>
    </form>
  );
}
