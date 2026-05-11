import { Router } from "express";
import { db, logsTable, servicesTable } from "@workspace/db";
import { desc, count, sql, eq, and } from "drizzle-orm";
import { requireAuth } from "../middlewares/requireAuth";

const router = Router();

router.get("/stats/overview", requireAuth, async (req: any, res): Promise<void> => {
  const userId = req.userId as string;

  const [logStats] = await db
    .select({
      totalLogs: count(),
      errorCount: sql<number>`count(*) filter (where ${logsTable.level} = 'error')`,
      warnCount: sql<number>`count(*) filter (where ${logsTable.level} = 'warn')`,
      infoCount: sql<number>`count(*) filter (where ${logsTable.level} = 'info')`,
      debugCount: sql<number>`count(*) filter (where ${logsTable.level} = 'debug')`,
    })
    .from(logsTable)
    .innerJoin(servicesTable, eq(logsTable.serviceId, servicesTable.id))
    .where(eq(servicesTable.userId, userId));

  const [{ serviceCount }] = await db
    .select({ serviceCount: count() })
    .from(servicesTable)
    .where(eq(servicesTable.userId, userId));

  const total = Number(logStats.totalLogs);
  const errorCount = Number(logStats.errorCount);
  const errorRate = total > 0 ? errorCount / total : 0;

  res.json({
    totalLogs: total,
    errorCount,
    warnCount: Number(logStats.warnCount),
    infoCount: Number(logStats.infoCount),
    debugCount: Number(logStats.debugCount),
    serviceCount: Number(serviceCount),
    errorRate,
  });
});

router.get("/stats/volume", requireAuth, async (req: any, res): Promise<void> => {
  const userId = req.userId as string;
  const hours = parseInt((req.query.hours as string) ?? "24") || 24;
  const serviceId = req.query.serviceId ? parseInt(req.query.serviceId as string) : null;

  const since = new Date(Date.now() - hours * 60 * 60 * 1000);

  const conditions = [
    sql`${logsTable.timestamp} >= ${since}`,
    eq(servicesTable.userId, userId),
  ];
  if (serviceId != null) conditions.push(eq(logsTable.serviceId, serviceId));

  const rows = await db
    .select({
      hour: sql<string>`date_trunc('hour', ${logsTable.timestamp})::text`,
      total: count(),
      errorCount: sql<number>`count(*) filter (where ${logsTable.level} = 'error')`,
      warnCount: sql<number>`count(*) filter (where ${logsTable.level} = 'warn')`,
      infoCount: sql<number>`count(*) filter (where ${logsTable.level} = 'info')`,
      debugCount: sql<number>`count(*) filter (where ${logsTable.level} = 'debug')`,
    })
    .from(logsTable)
    .innerJoin(servicesTable, eq(logsTable.serviceId, servicesTable.id))
    .where(and(...conditions))
    .groupBy(sql`date_trunc('hour', ${logsTable.timestamp})`)
    .orderBy(sql`date_trunc('hour', ${logsTable.timestamp})`);

  res.json(
    rows.map((r) => ({
      hour: r.hour,
      total: Number(r.total),
      errorCount: Number(r.errorCount),
      warnCount: Number(r.warnCount),
      infoCount: Number(r.infoCount),
      debugCount: Number(r.debugCount),
    }))
  );
});

router.get("/stats/errors", requireAuth, async (req: any, res): Promise<void> => {
  const userId = req.userId as string;

  const logs = await db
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
    .where(
      and(
        sql`${logsTable.level} in ('error', 'warn')`,
        eq(servicesTable.userId, userId),
      )
    )
    .orderBy(desc(logsTable.timestamp))
    .limit(20);

  res.json(logs.map((l) => ({ ...l, timestamp: l.timestamp.toISOString() })));
});

export default router;
