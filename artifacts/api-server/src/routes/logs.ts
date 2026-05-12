import { Router } from "express";
import { db, logsTable, servicesTable } from "@workspace/db";
import { eq, desc, and, gte, lte, ilike, count } from "drizzle-orm";
import { IngestLogBody, ListLogsQueryParams } from "@workspace/api-zod";
import { requireAuth } from "../middlewares/requireAuth";
import { broadcastLog } from "../lib/ws";
import { checkLogQuota } from "../lib/quota";

const router = Router();

router.get("/logs", requireAuth, async (req: any, res): Promise<void> => {
  const userId = req.userId as string;
  const parsed = ListLogsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid query params" });
    return;
  }

  const { serviceId, level, search, startTime, endTime, limit = 50, offset = 0 } = parsed.data;

  const conditions = [eq(servicesTable.userId, userId)];
  if (serviceId != null) conditions.push(eq(logsTable.serviceId, serviceId));
  if (level != null) conditions.push(eq(logsTable.level, level as "error" | "warn" | "info" | "debug"));
  if (search) conditions.push(ilike(logsTable.message, `%${search}%`));
  if (startTime) conditions.push(gte(logsTable.timestamp, new Date(startTime)));
  if (endTime) conditions.push(lte(logsTable.timestamp, new Date(endTime)));

  const where = and(...conditions);

  const [logs, [{ total }]] = await Promise.all([
    db
      .select({
        id: logsTable.id,
        serviceId: logsTable.serviceId,
        serviceName: servicesTable.name,
        level: logsTable.level,
        message: logsTable.message,
        timestamp: logsTable.timestamp,
        traceId: logsTable.traceId,
        metadata: logsTable.metadata,
      })
      .from(logsTable)
      .innerJoin(servicesTable, eq(logsTable.serviceId, servicesTable.id))
      .where(where)
      .orderBy(desc(logsTable.timestamp))
      .limit(limit ?? 50)
      .offset(offset ?? 0),
    db
      .select({ total: count() })
      .from(logsTable)
      .innerJoin(servicesTable, eq(logsTable.serviceId, servicesTable.id))
      .where(where),
  ]);

  res.json({
    logs: logs.map((l) => ({ ...l, timestamp: l.timestamp.toISOString() })),
    total: Number(total),
  });
});

router.post("/logs/ingest", async (req, res): Promise<void> => {
  const apiKey = req.headers["x-api-key"];
  if (!apiKey || typeof apiKey !== "string") {
    res.status(401).json({ error: "Missing or invalid X-API-Key header" });
    return;
  }

  const parsed = IngestLogBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body", details: parsed.error.issues });
    return;
  }

  const { serviceId, level, message, traceId, metadata } = parsed.data;

  const [service] = await db
    .select()
    .from(servicesTable)
    .where(eq(servicesTable.apiKey, apiKey));

  if (!service) {
    res.status(401).json({ error: "Invalid API key" });
    return;
  }

  if (service.id !== serviceId) {
    res.status(403).json({ error: "API key does not belong to the specified service" });
    return;
  }

  if (service.userId) {
    const quota = await checkLogQuota(service.userId);
    if (!quota.allowed) {
      res.status(402).json({
        error: "Monthly log quota reached",
        code: "QUOTA_LOGS",
        detail: `Your Starter plan allows ${quota.limit.toLocaleString()} logs/month. You've used ${quota.count.toLocaleString()}. Upgrade to Pro for unlimited ingestion.`,
        upgradeUrl: "/settings",
        current: quota.count,
        limit: quota.limit,
        plan: quota.plan,
      });
      return;
    }
  }

  const [log] = await db
    .insert(logsTable)
    .values({ serviceId: service.id, level, message, traceId, metadata: metadata ?? null })
    .returning();

  const fullLog = {
    ...log,
    serviceName: service.name,
    timestamp: log.timestamp.toISOString(),
  };

  broadcastLog(fullLog);

  req.log.info({ serviceId: service.id, level, logId: log.id }, "log ingested");

  res.status(201).json(fullLog);
});

router.get("/logs/:id", requireAuth, async (req: any, res): Promise<void> => {
  const userId = req.userId as string;
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [log] = await db
    .select({
      id: logsTable.id,
      serviceId: logsTable.serviceId,
      serviceName: servicesTable.name,
      level: logsTable.level,
      message: logsTable.message,
      timestamp: logsTable.timestamp,
      traceId: logsTable.traceId,
      metadata: logsTable.metadata,
    })
    .from(logsTable)
    .innerJoin(servicesTable, eq(logsTable.serviceId, servicesTable.id))
    .where(and(eq(logsTable.id, id), eq(servicesTable.userId, userId)));

  if (!log) { res.status(404).json({ error: "Not found" }); return; }
  res.json({ ...log, timestamp: log.timestamp.toISOString() });
});

export default router;
