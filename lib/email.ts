import { formatMoney, type Currency } from "./money";
import { SITE } from "./site";
import { transferReference, type BankDetails } from "./bank-transfer";
import type { Order, OrderItem } from "@/db/schema";
import { attributionLabel, type Attribution } from "./attribution";

/** UK orders: free delivery, 10-14 calendar days, with a date range. */
export function etaText(order: Order): string {
  const a = order.shippingAddress as Record<string, string> | null;
  if (a?.country !== "GB") return order.shippingMethod ? `Delivery: ${order.shippingMethod}.` : "We will email tracking when it ships.";
  const base = order.placedAt ?? order.createdAt;
  const fmt = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "long" });
  const from = new Date(base.getTime() + 10 * 864e5), to = new Date(base.getTime() + 14 * 864e5);
  return `Estimated delivery: 10-14 calendar days (around ${fmt(from)} - ${fmt(to)}). UK delivery is free.`;
}

/* ===========================================================================
   TRANSACTIONAL EMAIL

   Order confirmations, magic links and return notices. Deliberately separate
   from Klaviyo: a customer who has opted out of marketing must still receive
   the receipt for something they paid for.

   Three ways to actually send, tried in order:

     1. RESEND_API_KEY  - a proper transactional provider. Best deliverability,
                          needs a signup and a verified domain.
     2. SMTP_HOST + SMTP_USER + SMTP_PASSWORD - any ordinary mailbox, including
                          the one that comes with the shop's own domain. This is
                          how you send as shop@azmiq.com without signing up to
                          anything: the mail host already exists, it just needs
                          its own credentials.
     3. GMAIL_USER + GMAIL_APP_PASSWORD - the same idea, preconfigured for
                          Gmail. Google caps it around 500 messages a day, and
                          it must be an App Password: a normal Gmail password is
                          rejected, and pasting one in would be a bad idea.

   With none set, messages are logged to the server console rather than
   silently dropped - so local checkout still shows you the magic link.
   =========================================================================== */

type Message = {
  to: string;
  subject: string;
  html: string;
  text: string;
  /** So the owner can hit reply on an order alert and reach the customer. */
  replyTo?: string;
  /** Extra headers, e.g. List-Unsubscribe, which Gmail and Yahoo expect. */
  headers?: Record<string, string>;
};

export function emailTransport(): "resend" | "smtp" | "gmail" | "none" {
  if (process.env.RESEND_API_KEY) return "resend";
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASSWORD) return "smtp";
  if (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) return "gmail";
  return "none";
}

export type SendResult = { ok: true } | { ok: false; error: string };

async function send(message: Message): Promise<boolean> {
  return (await deliver(message)).ok;
}

/* Sends one message and says why it failed, if it did. Failures are also
   logged, but the server log is out of the owner's sight, so the admin's
   "Send test email" button shows the reason on screen. */
async function deliver(message: Message): Promise<SendResult> {
  const transport = emailTransport();
  // A mail server will not let you forge a From it does not own, so for the
  // SMTP routes the authenticated account wins - claiming otherwise gets the
  // header rewritten at best and the message rejected at worst. EMAIL_FROM is
  // still honoured for SMTP, because there the address usually IS the domain.
  const from =
    transport === "gmail"
      ? `${SITE.name} <${process.env.GMAIL_USER}>`
      : (process.env.EMAIL_FROM ?? `${SITE.name} <${process.env.SMTP_USER ?? "shop@azmiq.com"}>`);

  if (transport === "none") {
    console.log(
      `\n--- EMAIL (not sent: no email account is set up) ---\n` +
        `To: ${message.to}\nSubject: ${message.subject}\n\n${message.text}\n---\n`,
    );
    return { ok: false, error: "No email account is set up, so nothing is sent." };
  }

  try {
    if (transport === "gmail") await sendViaGmail(message, from);
    else if (transport === "smtp") await sendViaSmtp(message, from);
    else await sendViaResend(message, from);
    return { ok: true };
  } catch (error) {
    console.error("[email] send failed", error);
    return { ok: false, error: describeSendError(error) };
  }
}

/** A short, plain reason for a failed send. Mail-server replies never contain
    the password, so the message is safe to show to the owner. */
function describeSendError(error: unknown): string {
  const raw = (error instanceof Error ? error.message : String(error)).replace(/\s+/g, " ").trim().slice(0, 300);
  if (/SmtpClientAuthentication is disabled|5\.7\.139/i.test(raw)) {
    return `${raw} — This mailbox (Microsoft 365, which GoDaddy email uses) has sending from other programs switched off. Switch on "Authenticated SMTP" for shop@azmiq.com.`;
  }
  if (/535|auth|credentials|username and password/i.test(raw)) {
    return `${raw} — The mailbox rejected the login. Check SMTP_USER and SMTP_PASSWORD in Netlify.`;
  }
  if (/ENOTFOUND|ECONNREFUSED|ETIMEDOUT|EAI_AGAIN|timeout/i.test(raw)) {
    return `${raw} — The mail server could not be reached. Check SMTP_HOST and SMTP_PORT in Netlify.`;
  }
  return raw || "Unknown error from the mail server.";
}

async function sendViaResend(message: Message, from: string): Promise<void> {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: message.to,
      ...(message.replyTo ? { reply_to: message.replyTo } : {}),
      ...(message.headers ? { headers: message.headers } : {}),
      subject: message.subject,
      html: message.html,
      text: message.text,
    }),
  });
  if (!response.ok) {
    throw new Error(`Resend replied ${response.status}: ${(await response.text()).slice(0, 200)}`);
  }
}

/* Any ordinary mailbox - the one attached to the shop's own domain, most
   likely. Port 465 is implicit TLS; everything else (587, 25) starts in the
   clear and upgrades with STARTTLS, which nodemailer does automatically when
   `secure` is false. Defaulting the port to 587 rather than 465 is deliberate:
   it is what almost every host documents. */
async function sendViaSmtp(message: Message, from: string): Promise<void> {
  const { createTransport } = await import("nodemailer");
  const port = Number(process.env.SMTP_PORT ?? 587);
  const transporter = createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASSWORD,
    },
  });

  await transporter.sendMail({
    from,
    to: message.to,
    replyTo: message.replyTo,
    headers: message.headers,
    subject: message.subject,
    html: message.html,
    text: message.text,
  });
}

/* Imported lazily so nodemailer is only pulled into the bundle for shops that
   actually use it, and so a missing module can never break a Resend setup. */
async function sendViaGmail(message: Message, from: string): Promise<void> {
  const { createTransport } = await import("nodemailer");
  const transporter = createTransport({
    service: "gmail",
    auth: {
      user: process.env.GMAIL_USER,
      pass: process.env.GMAIL_APP_PASSWORD,
    },
  });

  await transporter.sendMail({
    from,
    to: message.to,
    replyTo: message.replyTo,
    headers: message.headers,
    subject: message.subject,
    html: message.html,
    text: message.text,
  });
}

/* Inline styles only - email clients strip <style> blocks, and the brand
   colours are repeated here as literals because an email cannot read our CSS
   custom properties. This is the one place hex values are permitted. */
const TEAL = "#0E3B43";
const INK = "#14181A";
const WARM = "#FAF8F5";
const MUTED = "#55666B";
const COPPER = "#B87333";

function shell(title: string, body: string) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>${title}</title></head>
<body style="margin:0;padding:0;background:${WARM};font-family:-apple-system,'Segoe UI',Roboto,sans-serif;color:${INK};">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${WARM};padding:32px 16px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:8px;overflow:hidden;">
        <tr><td style="background:${TEAL};padding:28px 32px;">
          <div style="font-size:22px;letter-spacing:6px;color:#ffffff;">AZMIQ</div>
          <div style="font-size:11px;letter-spacing:3px;color:#8FA99B;margin-top:6px;">DRINK WELL, LIVE WELL</div>
        </td></tr>
        <tr><td style="padding:32px;">${body}</td></tr>
        <tr><td style="padding:24px 32px;background:${WARM};font-size:12px;color:${MUTED};">
          <p style="margin:0 0 8px;">Questions? Reply to this email and a person will answer.</p>
          <p style="margin:0;">${SITE.name} &middot; ${SITE.url}</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;
}

export async function sendOrderConfirmation(order: Order, items: OrderItem[]): Promise<boolean> {
  const currency = order.currency as Currency;
  const address = order.shippingAddress as Record<string, string> | null;

  const rows = items
    .map(
      (item) => `<tr>
        <td style="padding:12px 0;border-bottom:1px solid #E3DED6;">
          <div style="color:${INK};">${escapeHtml(item.productTitle)}</div>
          <div style="font-size:13px;color:${MUTED};">${escapeHtml(item.variantTitle)} &middot; qty ${item.quantity}</div>
        </td>
        <td align="right" style="padding:12px 0;border-bottom:1px solid #E3DED6;white-space:nowrap;">
          ${formatMoney(item.lineTotal, currency)}
        </td>
      </tr>`,
    )
    .join("");

  const body = `
    <h1 style="margin:0 0 8px;font-size:24px;font-weight:400;">Thank you — your order is confirmed</h1>
    <div style="width:48px;height:1px;background:${COPPER};margin:16px 0 20px;"></div>
    <p style="margin:0 0 24px;color:${MUTED};line-height:1.7;">
      Order <strong style="color:${INK};">#${order.number}</strong>. ${etaText(order)}
      We will email you again the moment it ships, with tracking.
    </p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;">
      ${rows}
      <tr><td style="padding:12px 0;color:${MUTED};">Subtotal</td>
          <td align="right" style="padding:12px 0;">${formatMoney(order.subtotal, currency)}</td></tr>
      ${order.discountTotal > 0 ? `<tr><td style="padding:4px 0;color:${MUTED};">Discount</td><td align="right" style="padding:4px 0;">-${formatMoney(order.discountTotal, currency)}</td></tr>` : ""}
      <tr><td style="padding:4px 0;color:${MUTED};">Delivery</td>
          <td align="right" style="padding:4px 0;">${order.shippingTotal === 0 ? "Free" : formatMoney(order.shippingTotal, currency)}</td></tr>
      <tr><td style="padding:12px 0;font-size:16px;border-top:1px solid #E3DED6;">Total</td>
          <td align="right" style="padding:12px 0;font-size:16px;border-top:1px solid #E3DED6;">${formatMoney(order.grandTotal, currency)}</td></tr>
    </table>
    ${
      address
        ? `<h2 style="margin:32px 0 8px;font-size:15px;font-weight:600;">Delivering to</h2>
           <p style="margin:0;color:${MUTED};line-height:1.7;font-size:14px;">
             ${escapeHtml(address.name)}<br>${escapeHtml(address.line1)}<br>
             ${address.line2 ? escapeHtml(address.line2) + "<br>" : ""}
             ${escapeHtml(address.city)}<br>${escapeHtml(address.postcode)}<br>${escapeHtml(address.country)}
           </p>`
        : ""
    }
    <h2 style="margin:32px 0 8px;font-size:15px;font-weight:600;">Looking after your copper</h2>
    <p style="margin:0;color:${MUTED};line-height:1.7;font-size:14px;">
      Hand wash only, never the dishwasher. Wipe the lacquered outside of bottles and jugs with a
      soft damp cloth only. The bare copper inside darkens naturally; lemon and salt cleans it.
    </p>`;

  const text = `Thank you - your order is confirmed.

Order #${order.number}

${items.map((i) => `${i.productTitle} (${i.variantTitle}) x${i.quantity}  ${formatMoney(i.lineTotal, currency)}`).join("\n")}

Subtotal: ${formatMoney(order.subtotal, currency)}
Delivery: ${order.shippingTotal === 0 ? "Free" : formatMoney(order.shippingTotal, currency)}
Total: ${formatMoney(order.grandTotal, currency)}

${etaText(order)}\nWe will email you again when it ships, with tracking.`;

  return send({
    to: order.email,
    subject: `Your AZMIQ order #${order.number}`,
    html: shell(`Order #${order.number}`, body),
    text,
  });
}

/* ---------------------------------------------------------------------------
   BANK TRANSFER INSTRUCTIONS

   Sent the moment a bank-transfer order is placed. The customer has not paid
   yet, so this is not a receipt - it is an invoice. Everything they need to
   complete the payment has to be in it, because they will act on this email
   inside their banking app with the shop nowhere in sight.
   --------------------------------------------------------------------------- */
export async function sendBankTransferInstructions(
  order: Order,
  items: OrderItem[],
  bank: BankDetails,
): Promise<boolean> {
  const currency = order.currency as Currency;
  const reference = transferReference(order.number);
  const total = formatMoney(order.grandTotal, currency);

  const line = (label: string, value: string) => `<tr>
      <td style="padding:8px 0;color:${MUTED};font-size:14px;white-space:nowrap;">${label}</td>
      <td style="padding:8px 0 8px 20px;color:${INK};font-size:15px;font-weight:600;">${escapeHtml(value)}</td>
    </tr>`;

  const body = `
    <h1 style="margin:0 0 8px;font-size:24px;font-weight:400;">Your order is reserved</h1>
    <div style="width:48px;height:1px;background:${COPPER};margin:16px 0 20px;"></div>
    <p style="margin:0 0 22px;color:${MUTED};line-height:1.7;">
      Order <strong style="color:${INK};">#${order.number}</strong> is held for you. To complete it,
      transfer <strong style="color:${INK};">${total}</strong> using the details below. We post it as
      soon as the payment lands — usually the same working day.
    </p>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0"
           style="background:${WARM};border-radius:6px;padding:4px 16px;">
      ${line("Amount", total)}
      ${line("Reference", reference)}
      ${line("Account name", bank.accountName)}
      ${line("Sort code", bank.sortCode)}
      ${line("Account number", bank.accountNumber)}
      ${bank.bankName ? line("Bank", bank.bankName) : ""}
      ${bank.iban ? line("IBAN", bank.iban) : ""}
      ${bank.bic ? line("BIC/SWIFT", bank.bic) : ""}
    </table>

    <p style="margin:20px 0 0;color:${MUTED};line-height:1.7;font-size:14px;">
      <strong style="color:${INK};">Please quote ${escapeHtml(reference)} as the payment reference.</strong>
      It is how we match your money to your order. Without it there may be a delay while we find you.
    </p>
    <p style="margin:14px 0 0;color:${MUTED};line-height:1.7;font-size:14px;">
      Nothing is charged automatically and no card details are held. If you change your mind, simply
      do not send the transfer and the order lapses.
    </p>

    <h2 style="margin:32px 0 8px;font-size:15px;font-weight:600;">What you ordered</h2>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;">
      ${items
        .map(
          (item) => `<tr>
            <td style="padding:10px 0;border-bottom:1px solid #E3DED6;">
              <div style="color:${INK};">${escapeHtml(item.productTitle)}</div>
              <div style="font-size:13px;color:${MUTED};">${escapeHtml(item.variantTitle)} &middot; qty ${item.quantity}</div>
            </td>
            <td align="right" style="padding:10px 0;border-bottom:1px solid #E3DED6;white-space:nowrap;">
              ${formatMoney(item.lineTotal, currency)}
            </td>
          </tr>`,
        )
        .join("")}
      <tr><td style="padding:12px 0;font-size:16px;">Total to transfer</td>
          <td align="right" style="padding:12px 0;font-size:16px;">${total}</td></tr>
    </table>`;

  const text = `Your order is reserved.

Order #${order.number}. To complete it, transfer ${total} using these details:

Amount:         ${total}
Reference:      ${reference}
Account name:   ${bank.accountName}
Sort code:      ${bank.sortCode}
Account number: ${bank.accountNumber}${bank.bankName ? `\nBank:           ${bank.bankName}` : ""}${bank.iban ? `\nIBAN:           ${bank.iban}` : ""}${bank.bic ? `\nBIC/SWIFT:      ${bank.bic}` : ""}

Please quote ${reference} as the payment reference — it is how we match your money to your order.

${items.map((i) => `${i.productTitle} (${i.variantTitle}) x${i.quantity}  ${formatMoney(i.lineTotal, currency)}`).join("\n")}

Total to transfer: ${total}

We post your order as soon as the payment lands. Nothing is charged automatically.`;

  return send({
    to: order.email,
    subject: `Order #${order.number} — please transfer ${total} (ref ${reference})`,
    html: shell(`Order #${order.number}`, body),
    text,
  });
}

/* ---------------------------------------------------------------------------
   OWNER ALERT

   Sent to you, not the customer, the moment an order is paid: who ordered,
   where it ships, what they bought, and the total. Reply-to is set to the
   customer so you can answer them directly from the alert.

   Destination: ORDER_ALERT_EMAIL, falling back to the shop inbox
   (shop@azmiq.com). With no transport configured the alert is logged to the
   server console instead.
   --------------------------------------------------------------------------- */
export function orderAlertEmail(): string {
  return process.env.ORDER_ALERT_EMAIL || SITE.email;
}

export async function sendNewOrderAlert(order: Order, items: OrderItem[]): Promise<boolean> {
  const to = orderAlertEmail();

  const currency = order.currency as Currency;
  const a = order.shippingAddress as Record<string, string> | null;
  const countryName = a?.country ? regionName(a.country) : null;
  const origin = a
    ? [a.city, a.region, countryName].filter(Boolean).join(", ")
    : "address not provided";
  const adminUrl = `${SITE.url}/admin/orders/${order.id}`;
  // A bank transfer is a promise, not a payment. Say so loudly, or something
  // gets packed and posted before the money has actually arrived.
  const awaitingTransfer = order.paymentMethod === "bank_transfer" && order.status === "pending";

  const rows = items
    .map(
      (item) => `<tr>
        <td style="padding:10px 0;border-bottom:1px solid #E3DED6;">
          <div style="color:${INK};">${escapeHtml(item.productTitle)}</div>
          <div style="font-size:13px;color:${MUTED};">${escapeHtml(item.variantTitle)} &middot; ${escapeHtml(item.sku)} &middot; qty ${item.quantity}</div>
        </td>
        <td align="right" style="padding:10px 0;border-bottom:1px solid #E3DED6;white-space:nowrap;">
          ${formatMoney(item.lineTotal, currency)}
        </td>
      </tr>`,
    )
    .join("");

  const addressLines = a
    ? [a.name, a.line1, a.line2, a.city, a.region, a.postcode, countryName ?? a.country]
        .filter(Boolean)
        .map(escapeHtml)
        .join("<br>")
    : "No shipping address on the order.";

  const body = `
    <h1 style="margin:0 0 8px;font-size:22px;font-weight:400;">New order #${order.number}</h1>
    <div style="width:48px;height:1px;background:${COPPER};margin:14px 0 18px;"></div>
    <p style="margin:0 0 18px;color:${MUTED};line-height:1.7;">
      <strong style="color:${INK};">${escapeHtml(a?.name ?? order.email)}</strong> ordered from
      <strong style="color:${INK};">${escapeHtml(origin)}</strong> —
      total <strong style="color:${INK};">${formatMoney(order.grandTotal, currency)}</strong>.
    </p>
    ${
      awaitingTransfer
        ? `<p style="margin:0 0 22px;padding:14px 16px;background:${WARM};border-left:3px solid ${COPPER};border-radius:4px;color:${INK};line-height:1.6;font-size:14px;">
             <strong>Awaiting bank transfer — do not post yet.</strong><br>
             <span style="color:${MUTED};">They will send ${formatMoney(order.grandTotal, currency)} quoting
             reference <strong style="color:${INK};">${escapeHtml(transferReference(order.number))}</strong>.
             When it appears in your account, open the order and press “Mark as paid” — that reserves the
             stock and sends their receipt.</span>
           </p>`
        : `<p style="margin:0 0 22px;color:${MUTED};font-size:14px;">Paid by card — the money is on its way to your bank.</p>`
    }

    ${
      order.isGift
        ? `<p style="margin:0 0 22px;padding:14px 16px;background:${WARM};border-left:3px solid ${COPPER};border-radius:4px;color:${INK};line-height:1.6;font-size:14px;">
             <strong>🎁 This is a gift — pack it as a gift, no prices in the parcel.</strong>
             ${order.giftMessage ? `<br><span style="color:${MUTED};">Gift message:</span><br><em style="white-space:pre-line;">${escapeHtml(order.giftMessage)}</em>` : ""}
           </p>`
        : ""
    }

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;">
      ${rows}
      <tr><td style="padding:10px 0;color:${MUTED};">Subtotal</td>
          <td align="right" style="padding:10px 0;">${formatMoney(order.subtotal, currency)}</td></tr>
      ${order.discountTotal > 0 ? `<tr><td style="padding:2px 0;color:${MUTED};">Discount${order.discountCode ? ` (${escapeHtml(order.discountCode)})` : ""}</td><td align="right" style="padding:2px 0;">-${formatMoney(order.discountTotal, currency)}</td></tr>` : ""}
      <tr><td style="padding:2px 0;color:${MUTED};">Delivery${order.shippingMethod ? ` — ${escapeHtml(order.shippingMethod)}` : ""}</td>
          <td align="right" style="padding:2px 0;">${order.shippingTotal === 0 ? "Free" : formatMoney(order.shippingTotal, currency)}</td></tr>
      <tr><td style="padding:10px 0;font-size:16px;border-top:1px solid #E3DED6;">Total</td>
          <td align="right" style="padding:10px 0;font-size:16px;border-top:1px solid #E3DED6;">${formatMoney(order.grandTotal, currency)}</td></tr>
    </table>

    <h2 style="margin:28px 0 8px;font-size:15px;font-weight:600;">Ship to</h2>
    <p style="margin:0;color:${MUTED};line-height:1.7;font-size:14px;">${addressLines}</p>

    <h2 style="margin:28px 0 8px;font-size:15px;font-weight:600;">Source</h2>
    <p style="margin:0;color:${MUTED};line-height:1.7;font-size:14px;">${escapeHtml(attributionLabel(order.attribution as Attribution | null))}</p>
    <h2 style="margin:28px 0 8px;font-size:15px;font-weight:600;">Contact</h2>
    <p style="margin:0;color:${MUTED};line-height:1.7;font-size:14px;">
      ${escapeHtml(order.email)}${a?.phone ? `<br>${escapeHtml(a.phone)}` : ""}
    </p>

    <p style="margin:28px 0 0;">
      <a href="${adminUrl}" style="display:inline-block;background:${TEAL};color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:4px;font-size:14px;">Open in admin</a>
    </p>`;

  const text = `New order #${order.number}

${a?.name ?? order.email} ordered from ${origin} — total ${formatMoney(order.grandTotal, currency)}.
${
  awaitingTransfer
    ? `\n*** AWAITING BANK TRANSFER — DO NOT POST YET ***
They will send ${formatMoney(order.grandTotal, currency)} quoting reference ${transferReference(order.number)}.
When it lands in your account, open the order and press "Mark as paid".\n`
    : "\nPaid by card.\n"
}
${items.map((i) => `${i.productTitle} (${i.variantTitle}) x${i.quantity}  ${formatMoney(i.lineTotal, currency)}`).join("\n")}

Subtotal: ${formatMoney(order.subtotal, currency)}
Delivery${order.shippingMethod ? ` (${order.shippingMethod})` : ""}: ${order.shippingTotal === 0 ? "Free" : formatMoney(order.shippingTotal, currency)}
Total: ${formatMoney(order.grandTotal, currency)}

Ship to:
${a ? [a.name, a.line1, a.line2, a.city, a.region, a.postcode, countryName ?? a.country].filter(Boolean).join("\n") : "No shipping address on the order."}

Source: ${attributionLabel(order.attribution as Attribution | null)}\nContact: ${order.email}${a?.phone ? ` / ${a.phone}` : ""}

Open in admin: ${adminUrl}`;

  return send({
    to,
    replyTo: order.email,
    subject: `${awaitingTransfer ? "Bank transfer pending" : "New order"} #${order.number} — ${origin} — ${formatMoney(order.grandTotal, currency)}`,
    html: shell(`New order #${order.number}`, body),
    text,
  });
}

/* ---------------------------------------------------------------------------
   BASKET REMINDER

   One email, sent once, to someone who reached checkout and gave their address
   but did not pay. It is a service note about their own unfinished purchase,
   not marketing: no discount bait, no second nudge, and a way to stop it that
   covers every future basket as well as this one.
   --------------------------------------------------------------------------- */
export async function sendBasketReminder(
  order: Order,
  items: OrderItem[],
  links: { restore: string; unsubscribe: string; oneClickUnsubscribe: string },
  /** Present only on the 24-hour reminder: the customer's own single-use
      5% code and when it stops working. */
  offer?: { code: string; expiresAt: Date },
): Promise<boolean> {
  const currency = order.currency as Currency;
  const name = (order.shippingAddress as Record<string, string> | null)?.name?.trim();
  const firstName = name ? name.split(/\s+/)[0] : null;

  const rows = items
    .map(
      (item) => `<tr>
        <td style="padding:10px 0;border-bottom:1px solid #E3DED6;">
          <div style="color:${INK};">${escapeHtml(item.productTitle)}</div>
          <div style="font-size:13px;color:${MUTED};">${escapeHtml(item.variantTitle)} &middot; qty ${item.quantity}</div>
        </td>
        <td align="right" style="padding:10px 0;border-bottom:1px solid #E3DED6;white-space:nowrap;">
          ${formatMoney(item.lineTotal, currency)}
        </td>
      </tr>`,
    )
    .join("");

  const expiryLabel = offer
    ? offer.expiresAt.toLocaleDateString("en-GB", {
        timeZone: "Europe/London", day: "numeric", month: "long", year: "numeric",
      })
    : null;
  const offerHtml = offer
    ? `<div style="margin:24px 0 0;padding:18px 20px;border:1px dashed ${COPPER};border-radius:4px;text-align:center;">
        <div style="font-size:13px;color:${MUTED};">Here is 5% off, just for you</div>
        <div style="margin:8px 0 4px;font-size:24px;letter-spacing:2px;color:${INK};">${escapeHtml(offer.code)}</div>
        <div style="font-size:13px;color:${MUTED};line-height:1.6;">
          The button below applies it for you, or enter the code in your basket.
          It can be used once, with this email address, until ${expiryLabel}.
        </div>
      </div>`
    : "";

  const body = `
    <h1 style="margin:0 0 8px;font-size:24px;font-weight:400;">${offer ? "5% off your basket" : "Your basket is saved"}</h1>
    <div style="width:48px;height:1px;background:${COPPER};margin:16px 0 20px;"></div>
    <p style="margin:0 0 22px;color:${MUTED};line-height:1.7;">
      ${firstName ? `${escapeHtml(firstName)}, you` : "You"} were nearly there. Everything you chose is still
      waiting, and one click brings it back &mdash; on this device or any other.${offer ? " As a thank-you for coming back, take 5% off." : ""}
    </p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;">
      ${rows}
      <tr><td style="padding:12px 0;font-size:15px;">Basket total</td>
          <td align="right" style="padding:12px 0;font-size:15px;">${formatMoney(order.subtotal, currency)}</td></tr>
    </table>
    ${offerHtml}
    <p style="margin:26px 0 0;">
      <a href="${links.restore}" style="display:inline-block;background:${TEAL};color:#ffffff;text-decoration:none;padding:14px 28px;border-radius:4px;">${offer ? "Return and apply 5% off" : "Return to your basket"}</a>
    </p>
    <p style="margin:22px 0 0;font-size:13px;color:${MUTED};line-height:1.7;">
      Prices and stock are checked again when you return, so what you see then is what you pay.
    </p>
    <p style="margin:18px 0 0;font-size:12px;color:${MUTED};line-height:1.7;">
      ${offer ? "This is the last reminder we will send about this basket." : "We may send one final reminder about this basket."}
      <a href="${links.unsubscribe}" style="color:${MUTED};">Stop basket reminders</a>.
    </p>`;

  const text = `${offer ? "5% off your basket." : "Your basket is saved."}

${firstName ? `${firstName}, you` : "You"} were nearly there. Everything you chose is still waiting:

${items.map((i) => `${i.productTitle} (${i.variantTitle}) x${i.quantity}  ${formatMoney(i.lineTotal, currency)}`).join("\n")}

Basket total: ${formatMoney(order.subtotal, currency)}
${offer ? `
Your 5% off code: ${offer.code}
The link below applies it for you, or enter the code in your basket. It can be used once, with this email address, until ${expiryLabel}.
` : ""}
Return to your basket: ${links.restore}

Prices and stock are checked again when you return.

${offer ? "This is the last reminder we will send about this basket." : "We may send one final reminder about this basket."}
Stop basket reminders: ${links.unsubscribe}`;

  return send({
    to: order.email,
    subject: offer ? "5% off your AZMIQ basket" : "Your AZMIQ basket is saved",
    html: shell(offer ? "5% off your basket" : "Your basket is saved", body),
    text,
    headers: {
      "List-Unsubscribe": `<${links.oneClickUnsubscribe}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
  });
}

/* ---------------------------------------------------------------------------
   ORDER SHIPPED

   Sent once, the first time the order is marked as shipped in the admin. The
   order confirmation promises it ("we will email you again the moment it
   ships"), so it is a delivery update, not marketing: it always sends.
   --------------------------------------------------------------------------- */
export async function sendOrderShipped(order: Order, items: OrderItem[]): Promise<boolean> {
  const address = order.shippingAddress as Record<string, string> | null;
  const firstName = address?.name?.trim().split(/\s+/)[0] ?? null;
  const trackingNumber = order.trackingNumber?.trim() || null;
  // Only ever link to a real web address: the field is typed by hand.
  const trackingUrl = safeHttpUrl(order.trackingUrl);

  const rows = items
    .map(
      (item) => `<tr><td style="padding:10px 0;border-bottom:1px solid #E3DED6;">
          <div style="color:${INK};">${escapeHtml(item.productTitle)}</div>
          <div style="font-size:13px;color:${MUTED};">${escapeHtml(item.variantTitle)} &middot; qty ${item.quantity}</div>
        </td></tr>`,
    )
    .join("");

  const tracking = trackingNumber || trackingUrl
    ? `<p style="margin:0 0 22px;color:${MUTED};line-height:1.7;">
        ${trackingNumber ? `Tracking number: <strong style="color:${INK};">${escapeHtml(trackingNumber)}</strong>` : ""}
      </p>
      ${trackingUrl ? `<p style="margin:0 0 26px;"><a href="${escapeHtml(trackingUrl)}" style="display:inline-block;background:${TEAL};color:#ffffff;text-decoration:none;padding:14px 28px;border-radius:4px;">Track your parcel</a></p>` : ""}`
    : "";

  const body = `
    <h1 style="margin:0 0 8px;font-size:24px;font-weight:400;">Your order is on its way</h1>
    <div style="width:48px;height:1px;background:${COPPER};margin:16px 0 20px;"></div>
    <p style="margin:0 0 22px;color:${MUTED};line-height:1.7;">
      ${firstName ? `${escapeHtml(firstName)}, good news:` : "Good news:"} order
      <strong style="color:${INK};">#${order.number}</strong> has left us and is with the courier.
    </p>
    ${tracking}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;">
      ${rows}
    </table>
    ${
      address
        ? `<h2 style="margin:28px 0 8px;font-size:15px;font-weight:600;">Delivering to</h2>
           <p style="margin:0;color:${MUTED};line-height:1.7;font-size:14px;">
             ${escapeHtml(address.name)}<br>${escapeHtml(address.line1)}<br>
             ${address.line2 ? escapeHtml(address.line2) + "<br>" : ""}
             ${escapeHtml(address.city)}<br>${escapeHtml(address.postcode)}
           </p>`
        : ""
    }
    <p style="margin:26px 0 0;font-size:13px;color:${MUTED};line-height:1.7;">
      Something not right when it arrives? Reply to this email, or start a return at
      <a href="${SITE.url}/returns" style="color:${MUTED};">${SITE.url.replace(/^https?:\/\//, "")}/returns</a>.
    </p>`;

  const text = `Your order is on its way.

Order #${order.number} has left us and is with the courier.
${trackingNumber ? `\nTracking number: ${trackingNumber}` : ""}${trackingUrl ? `\nTrack your parcel: ${trackingUrl}` : ""}

${items.map((i) => `${i.productTitle} (${i.variantTitle}) x${i.quantity}`).join("\n")}

Something not right when it arrives? Reply to this email, or start a return at ${SITE.url}/returns`;

  return send({
    to: order.email,
    subject: `Your AZMIQ order #${order.number} has shipped`,
    html: shell(`Order #${order.number} has shipped`, body),
    text,
  });
}

/* ---------------------------------------------------------------------------
   REVIEW REQUEST

   One email per order, about ten days after it ships, asking how it is going
   and linking to each product's review form. It carries no offers or
   discounts - a review bought with an incentive has to be labelled as such -
   and it honours the same opt-out as basket reminders.
   --------------------------------------------------------------------------- */
export async function sendReviewRequest(
  order: Order,
  items: OrderItem[],
  links: { unsubscribe: string; oneClickUnsubscribe: string },
): Promise<boolean> {
  const firstName =
    (order.shippingAddress as Record<string, string> | null)?.name?.trim().split(/\s+/)[0] ?? null;

  // One link per product, however many sizes or colours were bought.
  const products = [...new Map(items.map((i) => [i.productSlug, i])).values()];
  const reviewUrl = (slug: string) => `${SITE.url}/products/${encodeURIComponent(slug)}#reviews`;

  const rows = products
    .map(
      (item) => `<tr>
        <td style="padding:12px 0;border-bottom:1px solid #E3DED6;color:${INK};">${escapeHtml(item.productTitle)}</td>
        <td align="right" style="padding:12px 0;border-bottom:1px solid #E3DED6;white-space:nowrap;">
          <a href="${reviewUrl(item.productSlug)}" style="color:${TEAL};">Write a review</a>
        </td>
      </tr>`,
    )
    .join("");

  const body = `
    <h1 style="margin:0 0 8px;font-size:24px;font-weight:400;">How are you finding it?</h1>
    <div style="width:48px;height:1px;background:${COPPER};margin:16px 0 20px;"></div>
    <p style="margin:0 0 22px;color:${MUTED};line-height:1.7;">
      ${firstName ? `${escapeHtml(firstName)}, your` : "Your"} order #${order.number} should have been with
      you for a little while now. If you have a minute, an honest review helps other people choose,
      and it helps us make things better. Good or bad, we read every one.
    </p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;">
      ${rows}
    </table>
    <p style="margin:22px 0 0;font-size:13px;color:${MUTED};line-height:1.7;">
      If something is not right, just reply to this email and we will sort it out.
    </p>
    <p style="margin:18px 0 0;font-size:12px;color:${MUTED};line-height:1.7;">
      This is the only review request we will send about this order.
      <a href="${links.unsubscribe}" style="color:${MUTED};">Stop these emails</a>.
    </p>`;

  const text = `How are you finding it?

Your order #${order.number} should have been with you for a little while now. If you have a minute, an honest review helps other people choose. Good or bad, we read every one.

${products.map((i) => `${i.productTitle}: ${reviewUrl(i.productSlug)}`).join("\n")}

If something is not right, just reply to this email and we will sort it out.

This is the only review request we will send about this order.
Stop these emails: ${links.unsubscribe}`;

  return send({
    to: order.email,
    subject: `How is your AZMIQ order?`,
    html: shell("How are you finding it?", body),
    text,
    headers: {
      "List-Unsubscribe": `<${links.oneClickUnsubscribe}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
  });
}

function safeHttpUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export type DailySummary = {
  dateLabel: string;
  visits: number;
  productViews: number;
  addToCarts: number;
  checkouts: number;
  orders: number;
  revenue: number; // GBP minor units
  abandoned: number;
  abandonedValue: number; // GBP minor units
  remindersSent: number;
};

/** Morning summary for the owner: yesterday's visits, funnel, orders and
    abandoned carts, sent to the shop inbox (ORDER_ALERT_EMAIL or
    shop@azmiq.com). Visits count consenting visitors only. */
export async function sendDailySummary(summary: DailySummary): Promise<boolean> {
  const rows: Array<[string, string]> = [
    ["Visits (analytics consent only)", String(summary.visits)],
    ["Product views", String(summary.productViews)],
    ["Added to basket", String(summary.addToCarts)],
    ["Checkout started", String(summary.checkouts)],
    ["Orders paid", String(summary.orders)],
    ["Takings", formatMoney(summary.revenue, "GBP")],
    ["Abandoned carts", String(summary.abandoned)],
    ["Abandoned value", formatMoney(summary.abandonedValue, "GBP")],
    ["Basket reminders sent", String(summary.remindersSent)],
  ];
  const text = [
    `AZMIQ daily summary — ${summary.dateLabel}`,
    "",
    ...rows.map(([k, v]) => `${k}: ${v}`),
    "",
    `Full detail: ${SITE.url}/admin/visits`,
  ].join("\n");
  const body = `
    <h1 style="margin:0 0 8px;font-size:22px;font-weight:400;">Daily summary</h1>
    <div style="width:48px;height:1px;background:${COPPER};margin:14px 0 18px;"></div>
    <p style="margin:0 0 18px;color:${MUTED};line-height:1.7;">${escapeHtml(summary.dateLabel)} — visits count only visitors who accepted analytics cookies.</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;">
      ${rows.map(([k, v]) => `<tr><td style="padding:8px 0;border-bottom:1px solid #E3DED6;color:${MUTED};">${escapeHtml(k)}</td><td align="right" style="padding:8px 0;border-bottom:1px solid #E3DED6;font-weight:600;color:${INK};">${escapeHtml(v)}</td></tr>`).join("")}
    </table>
    <p style="margin:22px 0 0;"><a href="${SITE.url}/admin/visits" style="color:${TEAL};">Open Visits &amp; abandoned carts</a></p>`;
  return send({
    to: orderAlertEmail(),
    subject: `AZMIQ daily summary — ${summary.dateLabel}: ${summary.orders} orders, ${summary.abandoned} abandoned carts`,
    html: shell("Daily summary", body),
    text,
  });
}

/** The admin's "Send test email" button: a short message to the order-alert
    address, reporting exactly why it failed if it does. */
export async function sendTestEmail(): Promise<SendResult & { to: string }> {
  const to = orderAlertEmail();
  const body = `
    <h1 style="margin:0 0 8px;font-size:24px;font-weight:400;">Your shop's email is working</h1>
    <div style="width:48px;height:1px;background:${COPPER};margin:16px 0 20px;"></div>
    <p style="margin:0;color:${MUTED};line-height:1.7;">
      This is a test from the AZMIQ admin. New-order alerts are sent to this address, and
      customers' receipts are sent the same way.
    </p>`;
  const result = await deliver({
    to,
    subject: "AZMIQ test email",
    html: shell("Test email", body),
    text: "Your shop's email is working. New-order alerts are sent to this address.",
  });
  return { ...result, to };
}

export async function sendMagicLink(email: string, url: string): Promise<boolean> {
  const body = `
    <h1 style="margin:0 0 8px;font-size:24px;font-weight:400;">Sign in to AZMIQ</h1>
    <div style="width:48px;height:1px;background:${COPPER};margin:16px 0 20px;"></div>
    <p style="margin:0 0 24px;color:${MUTED};line-height:1.7;">
      Click below to sign in. The link works once and expires in 20 minutes.
    </p>
    <a href="${url}" style="display:inline-block;background:${TEAL};color:#ffffff;text-decoration:none;padding:14px 28px;border-radius:4px;">Sign in</a>
    <p style="margin:24px 0 0;font-size:13px;color:${MUTED};line-height:1.7;">
      If you did not request this, you can safely ignore it — nobody can sign in without the link.
    </p>`;

  return send({
    to: email,
    subject: "Your AZMIQ sign-in link",
    html: shell("Sign in to AZMIQ", body),
    text: `Sign in to AZMIQ:\n\n${url}\n\nThe link works once and expires in 20 minutes.`,
  });
}

export async function sendReturnReceived(email: string, rma: string, orderNumber: number): Promise<boolean> {
  const body = `
    <h1 style="margin:0 0 8px;font-size:24px;font-weight:400;">We have your return request</h1>
    <div style="width:48px;height:1px;background:${COPPER};margin:16px 0 20px;"></div>
    <p style="margin:0 0 16px;color:${MUTED};line-height:1.7;">
      Return <strong style="color:${INK};">${rma}</strong> for order #${orderNumber}.
      We will review it within one working day and email you a prepaid label.
    </p>`;

  return send({
    to: email,
    subject: `Return ${rma} received`,
    html: shell("Return received", body),
    text: `We have your return request ${rma} for order #${orderNumber}. We will email a prepaid label within one working day.`,
  });
}

function escapeHtml(value: string | undefined): string {
  if (!value) return "";
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** ISO country code to a readable name — "GB" -> "United Kingdom". Falls back
    to the raw code if the runtime has no ICU data. */
function regionName(code: string): string {
  try {
    return new Intl.DisplayNames(["en"], { type: "region" }).of(code.toUpperCase()) ?? code;
  } catch {
    return code;
  }
}
