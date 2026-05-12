import { db } from "@workspace/db";
import { sql } from "drizzle-orm";
import { getStripeClient } from "../stripeClient";

const STARTER_LIMITS = {
  services: 3,
  logsPerMonth: 50_000,
} as const;

async function getUserPlan(userId: string): Promise<"starter" | "pro"> {
  try {
    const result = await db.execute(
      sql`SELECT stripe_customer_id FROM users WHERE id = ${userId}`
    );
    const customerId = (result.rows[0] as any)?.stripe_customer_id;
    if (!customerId) return "starter";

    const stripe = getStripeClient();
    const subs = await stripe.subscriptions.list({
      customer: customerId,
      status: "active",
      limit: 1,
    });
    return subs.data.length > 0 ? "pro" : "starter";
  } catch {
    return "starter";
  }
}

export async function checkServiceQuota(
  userId: string
): Promise<{ allowed: boolean; count: number; limit: number; plan: string }> {
  const plan = await getUserPlan(userId);
  if (plan === "pro") return { allowed: true, count: 0, limit: Infinity, plan };

  const result = await db.execute(
    sql`SELECT COUNT(*) as count FROM services WHERE user_id = ${userId}`
  );
  const count = Number((result.rows[0] as any)?.count ?? 0);
  return {
    allowed: count < STARTER_LIMITS.services,
    count,
    limit: STARTER_LIMITS.services,
    plan,
  };
}

export async function checkLogQuota(
  userId: string
): Promise<{ allowed: boolean; count: number; limit: number; plan: string }> {
  const plan = await getUserPlan(userId);
  if (plan === "pro") return { allowed: true, count: 0, limit: Infinity, plan };

  const result = await db.execute(
    sql`
      SELECT COUNT(*) as count FROM logs l
      JOIN services s ON s.id = l.service_id
      WHERE s.user_id = ${userId}
        AND l.timestamp >= date_trunc('month', now())
    `
  );
  const count = Number((result.rows[0] as any)?.count ?? 0);
  return {
    allowed: count < STARTER_LIMITS.logsPerMonth,
    count,
    limit: STARTER_LIMITS.logsPerMonth,
    plan,
  };
}
