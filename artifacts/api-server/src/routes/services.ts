import { Router } from "express";
import { db, servicesTable, logsTable } from "@workspace/db";
import { eq, desc, count, sql } from "drizzle-orm";
import { CreateServiceBody } from "@workspace/api-zod";
import crypto from "crypto";

const router = Router();

function generateSlug(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function generateApiKey(): string {
  return "lm_" + crypto.randomBytes(24).toString("hex");
}

router.get("/services", async (req, res) => {
  const services = await db
    .select()
    .from(servicesTable)
    .orderBy(desc(servicesTable.createdAt));
  res.json(services.map((s) => ({ ...s, createdAt: s.createdAt.toISOString() })));
});

router.post("/services", async (req, res) => {
  const parsed = CreateServiceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }
  const { name, description } = parsed.data;
  const slug = generateSlug(name);
  const apiKey = generateApiKey();
  const [service] = await db
    .insert(servicesTable)
    .values({ name, slug, apiKey, description })
    .returning();
  res.status(201).json({ ...service, createdAt: service.createdAt.toISOString() });
});

router.get("/services/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const [service] = await db.select().from(servicesTable).where(eq(servicesTable.id, id));
  if (!service) { res.status(404).json({ error: "Not found" }); return; }
  res.json({ ...service, createdAt: service.createdAt.toISOString() });
});

router.delete("/services/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  await db.delete(servicesTable).where(eq(servicesTable.id, id));
  res.status(204).send();
});

router.get("/services/:id/stats", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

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
