/* Morning summary email, the Netlify equivalent of the Vercel Cron entry in
   vercel.json. Runs 07:00 UTC (07:00 GMT / 08:00 BST) and calls the site's
   own cron route with the shared CRON_SECRET. */

const dailySummary = async () => {
  const base = process.env.URL;
  const secret = process.env.CRON_SECRET;
  if (!base || !secret) {
    console.error("[daily-summary] URL or CRON_SECRET is not set; skipping.");
    return new Response("not configured", { status: 503 });
  }
  const res = await fetch(`${base}/api/cron/daily-summary`, {
    headers: { Authorization: `Bearer ${secret}` },
  });
  const body = await res.text();
  console.log("[daily-summary]", res.status, body);
  return new Response(body, { status: res.status });
};

export default dailySummary;

export const config = { schedule: "0 7 * * *" };
