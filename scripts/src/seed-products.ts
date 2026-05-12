import Stripe from "stripe";

async function seedProducts() {
  const secretKey = process.env["STRIPE_SECRET_KEY"];
  if (!secretKey) throw new Error("STRIPE_SECRET_KEY is not set");

  const stripe = new Stripe(secretKey, { apiVersion: "2025-04-30.basil" });

  const existing = await stripe.products.search({
    query: "name:'LOG_MONITOR Pro' AND active:'true'",
  });

  if (existing.data.length > 0) {
    console.log("Pro Plan already exists:", existing.data[0].id);
    const prices = await stripe.prices.list({ product: existing.data[0].id, active: true });
    prices.data.forEach((p) =>
      console.log(`  price: ${p.id}  ${p.unit_amount! / 100} ${p.currency}/${p.recurring?.interval}`)
    );
    return;
  }

  const product = await stripe.products.create({
    name: "LOG_MONITOR Pro",
    description: "Unlimited services, 90-day log retention, priority support, and advanced analytics.",
    metadata: { plan: "pro" },
  });
  console.log("Created product:", product.id);

  const monthly = await stripe.prices.create({
    product: product.id,
    unit_amount: 2900,
    currency: "usd",
    recurring: { interval: "month" },
  });
  console.log("Monthly price:", monthly.id, "— $29/month");

  console.log("\nDone! Add these to your app:");
  console.log(`  VITE_STRIPE_MONTHLY_PRICE_ID=${monthly.id}`);
}

seedProducts().catch((e) => {
  console.error(e);
  process.exit(1);
});
