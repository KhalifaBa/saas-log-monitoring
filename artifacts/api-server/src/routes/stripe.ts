import { Router } from "express";
import { db } from "@workspace/db";
import { sql } from "drizzle-orm";
import { getStripeClient } from "../stripeClient";
import { requireAuth } from "../middlewares/requireAuth";

const router = Router();

const PLANS = {
  starter: {
    name: "Starter",
    price: 0,
    services: 3,
    logsPerMonth: 50_000,
    retentionDays: 3,
  },
  pro: {
    name: "Pro",
    price: 29,
    services: null,
    logsPerMonth: null,
    retentionDays: 90,
  },
} as const;

async function getUserSubscription(stripeCustomerId: string | null) {
  if (!stripeCustomerId) return null;
  try {
    const stripe = getStripeClient();
    const subs = await stripe.subscriptions.list({
      customer: stripeCustomerId,
      status: "active",
      limit: 1,
    });
    return subs.data[0] ?? null;
  } catch {
    return null;
  }
}

async function ensureUser(userId: string, email: string | undefined) {
  const existing = await db.execute(
    sql`SELECT id, stripe_customer_id, stripe_subscription_id FROM users WHERE id = ${userId}`
  );
  if (existing.rows.length > 0) return existing.rows[0] as any;
  await db.execute(
    sql`INSERT INTO users (id, email) VALUES (${userId}, ${email ?? null}) ON CONFLICT (id) DO NOTHING`
  );
  const row = await db.execute(sql`SELECT id, stripe_customer_id, stripe_subscription_id FROM users WHERE id = ${userId}`);
  return row.rows[0] as any;
}

router.get("/subscription/plans", async (_req, res): Promise<void> => {
  res.json({ plans: PLANS });
});

router.get("/subscription/status", requireAuth, async (req: any, res): Promise<void> => {
  const userId = req.userId as string;
  const email = req.auth?.emailAddress ?? undefined;

  const user = await ensureUser(userId, email);
  const sub = await getUserSubscription(user?.stripe_customer_id ?? null);

  let plan: "starter" | "pro" = "starter";
  if (sub && sub.status === "active") plan = "pro";

  const logResult = await db.execute(
    sql`
      SELECT COUNT(*) as count FROM logs l
      JOIN services s ON s.id = l.service_id
      WHERE s.user_id = ${userId}
        AND l.timestamp >= date_trunc('month', now())
    `
  );

  const serviceResult = await db.execute(
    sql`SELECT COUNT(*) as count FROM services WHERE user_id = ${userId}`
  );

  const periodEnd = sub ? (sub as any).current_period_end : null;

  res.json({
    plan,
    subscription: sub
      ? {
          id: sub.id,
          status: sub.status,
          currentPeriodEnd: periodEnd ? new Date(periodEnd * 1000).toISOString() : null,
          cancelAtPeriodEnd: sub.cancel_at_period_end,
        }
      : null,
    usage: {
      logsThisMonth: Number(logResult.rows[0]?.count ?? 0),
      serviceCount: Number(serviceResult.rows[0]?.count ?? 0),
    },
    limits: PLANS[plan],
  });
});

router.post("/subscription/checkout", requireAuth, async (req: any, res): Promise<void> => {
  const userId = req.userId as string;
  const email = req.auth?.emailAddress ?? undefined;
  const { priceId } = req.body as { priceId?: string };

  if (!priceId) {
    res.status(400).json({ error: "priceId is required" });
    return;
  }

  const stripe = getStripeClient();
  const user = await ensureUser(userId, email);

  let customerId: string = user?.stripe_customer_id;
  if (!customerId) {
    const customer = await stripe.customers.create({
      email,
      metadata: { userId },
    });
    customerId = customer.id;
    await db.execute(
      sql`UPDATE users SET stripe_customer_id = ${customerId} WHERE id = ${userId}`
    );
  }

  const baseUrl = `https://${process.env["REPLIT_DOMAINS"]?.split(",")[0] ?? "localhost"}`;

  const session = await stripe.checkout.sessions.create({
    customer: customerId,
    payment_method_types: ["card"],
    line_items: [{ price: priceId, quantity: 1 }],
    mode: "subscription",
    success_url: `${baseUrl}/log-monitor/settings?upgraded=true`,
    cancel_url: `${baseUrl}/log-monitor/settings?canceled=true`,
  });

  res.json({ url: session.url });
});

router.post("/subscription/portal", requireAuth, async (req: any, res): Promise<void> => {
  const userId = req.userId as string;

  const user = await db.execute(
    sql`SELECT stripe_customer_id FROM users WHERE id = ${userId}`
  );
  const customerId = (user.rows[0] as any)?.stripe_customer_id;

  if (!customerId) {
    res.status(400).json({ error: "No billing account found. Subscribe first." });
    return;
  }

  const stripe = getStripeClient();
  const baseUrl = `https://${process.env["REPLIT_DOMAINS"]?.split(",")[0] ?? "localhost"}`;
  const session = await stripe.billingPortal.sessions.create({
    customer: customerId,
    return_url: `${baseUrl}/log-monitor/settings`,
  });

  res.json({ url: session.url });
});

router.post("/subscription/prices", async (_req, res): Promise<void> => {
  const stripe = getStripeClient();
  const prices = await stripe.prices.list({ active: true, expand: ["data.product"], limit: 10 });
  const formatted = prices.data
    .filter((p) => p.type === "recurring")
    .map((p) => ({
      id: p.id,
      unitAmount: p.unit_amount,
      currency: p.currency,
      interval: p.recurring?.interval,
      productName: typeof p.product === "object" && p.product !== null ? (p.product as any).name : "",
    }));
  res.json({ prices: formatted });
});

export default router;
