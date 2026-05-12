import { Router } from "express";
import { db, servicesTable, logsTable } from "@workspace/db";
import { eq, desc, count, sql, and } from "drizzle-orm";
import { CreateServiceBody } from "@workspace/api-zod";
import { requireAuth } from "../middlewares/requireAuth";
import { checkServiceQuota } from "../lib/quota";
import crypto from "crypto";

const router = Router();

function generateSlug(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function generateApiKey(): string {
  return "lm_" + crypto.randomBytes(24).toString("hex");
}

router.get("/services", requireAuth, async (req: any, res): Promise<void> => {
  const userId = req.userId as string;
  const services = await db
    .select()
    .from(servicesTable)
    .where(eq(servicesTable.userId, userId))
    .orderBy(desc(servicesTable.createdAt));
  res.json(services.map((s) => ({ ...s, createdAt: s.createdAt.toISOString() })));
});

router.post("/services", requireAuth, async (req: any, res): Promise<void> => {
  const userId = req.userId as string;
  const parsed = CreateServiceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }
  const { name, description } = parsed.data;

  const quota = await checkServiceQuota(userId);
  if (!quota.allowed) {
    res.status(402).json({
      error: "Service limit reached",
      code: "QUOTA_SERVICES",
      detail: `Your Starter plan allows ${quota.limit} services. You have ${quota.count}. Upgrade to Pro for unlimited services.`,
      upgradeUrl: "/settings",
      current: quota.count,
      limit: quota.limit,
      plan: quota.plan,
    });
    return;
  }

  const baseSlug = generateSlug(name);
  const slug = `${baseSlug}-${crypto.randomBytes(3).toString("hex")}`;
  const apiKey = generateApiKey();
  const [service] = await db
    .insert(servicesTable)
    .values({ name, slug, apiKey, description, userId })
    .returning();
  res.status(201).json({ ...service, createdAt: service.createdAt.toISOString() });
});

router.get("/services/:id", requireAuth, async (req: any, res): Promise<void> => {
  const userId = req.userId as string;
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const [service] = await db
    .select()
    .from(servicesTable)
    .where(and(eq(servicesTable.id, id), eq(servicesTable.userId, userId)));
  if (!service) { res.status(404).json({ error: "Not found" }); return; }
  res.json({ ...service, createdAt: service.createdAt.toISOString() });
});

router.delete("/services/:id", requireAuth, async (req: any, res): Promise<void> => {
  const userId = req.userId as string;
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  await db.delete(servicesTable).where(and(eq(servicesTable.id, id), eq(servicesTable.userId, userId)));
  res.status(204).send();
});

router.get("/services/:id/stats", requireAuth, async (req: any, res): Promise<void> => {
  const userId = req.userId as string;
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [svc] = await db
    .select()
    .from(servicesTable)
    .where(and(eq(servicesTable.id, id), eq(servicesTable.userId, userId)));
  if (!svc) { res.status(404).json({ error: "Not found" }); return; }

  const [result] = await db
    .select({
      totalLogs: count(),
      errorCount: sql<number>`count(*) filter (where ${logsTable.level} = 'error')`,
      warnCount: sql<number>`count(*) filter (where ${logsTable.level} = 'warn')`,
      infoCount: sql<number>`count(*) filter (where ${logsTable.level} = 'info')`,
      debugCount: sql<number>`count(*) filter (where ${logsTable.level} = 'debug')`,
      lastSeenAt: sql<string | null>`max(${logsTable.timestamp})`,
    })
    .from(logsTable)
    .where(eq(logsTable.serviceId, id));

  res.json({
    serviceId: id,
    totalLogs: Number(result.totalLogs),
    errorCount: Number(result.errorCount),
    warnCount: Number(result.warnCount),
    infoCount: Number(result.infoCount),
    debugCount: Number(result.debugCount),
    lastSeenAt: result.lastSeenAt ?? null,
  });
});

export default router;
