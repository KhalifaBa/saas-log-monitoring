import { Router } from "express";
import { db, logsTable, servicesTable } from "@workspace/db";
import { eq, desc, and, gte, lte, ilike, count } from "drizzle-orm";
import { IngestLogBody, ListLogsQueryParams } from "@workspace/api-zod";
import { requireAuth } from "../middlewares/requireAuth";
import { broadcastLog } from "../lib/ws";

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
  if (level != null) conditions.push(eq(logsTable.level, level as string));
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
  const parsed = IngestLogBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { serviceId, level, message, traceId, metadata } = parsed.data;

  const [service] = await db
    .select()
    .from(servicesTable)
    .where(eq(servicesTable.id, serviceId));

  if (!service) {
    res.status(404).json({ error: "Service not found" });
    return;
  }

  const [log] = await db
    .insert(logsTable)
    .values({ serviceId, level, message, traceId, metadata: metadata ?? null })
    .returning();

  const fullLog = {
    ...log,
    serviceName: service.name,
    timestamp: log.timestamp.toISOString(),
  };

  broadcastLog(fullLog);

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
