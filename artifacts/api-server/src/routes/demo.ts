import { Router } from "express";

const router = Router();

const now = Date.now();
const hour = 60 * 60 * 1000;

const DEMO_SERVICES = [
  { id: 101, name: "Auth Service", slug: "auth-service", apiKey: "lm_demo_auth_xxxxxxxxxxxx", description: "Handles user auth and sessions", userId: "demo", createdAt: new Date(now - 7 * 24 * hour).toISOString() },
  { id: 102, name: "Payment Gateway", slug: "payment-gateway", apiKey: "lm_demo_pay_yyyyyyyyyyyy", description: "Processes payments and transactions", userId: "demo", createdAt: new Date(now - 6 * 24 * hour).toISOString() },
  { id: 103, name: "API Gateway", slug: "api-gateway", apiKey: "lm_demo_gw_zzzzzzzzzzzz", description: "Routes and rate-limits external traffic", userId: "demo", createdAt: new Date(now - 5 * 24 * hour).toISOString() },
];

const ERROR_MSGS = [
  "Unhandled exception: TypeError: Cannot read property 'id' of undefined",
  "Database connection timeout after 30s",
  "JWT verification failed: signature mismatch",
  "Payment declined: insufficient funds",
  "Rate limit exceeded for IP 192.168.1.45",
  "Redis connection lost, retrying in 5s",
];
const WARN_MSGS = [
  "Slow query detected: 2340ms on users table",
  "Memory usage above 80% threshold",
  "Retry attempt 2/3 for job email-dispatch-447",
  "Cache miss rate above 40% in last 5 minutes",
];
const INFO_MSGS = [
  "User login successful: user_id=3821",
  "Payment processed successfully: txn_id=TXN-99821",
  "Scheduled job started: daily-report-generator",
  "Email dispatched to user@example.com",
  "Service health check passed",
  "Config reloaded from environment",
];
const DEBUG_MSGS = [
  "Request received: GET /api/users?page=2",
  "DB query executed in 12ms: SELECT * FROM sessions",
  "Cache lookup: HIT for key user:3821:profile",
  "Middleware chain completed in 4ms",
];

function pick<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)]; }

function generateDemoLogs(count: number, serviceId?: number) {
  const logs = [];
  const seed = 42;
  for (let i = 0; i < count; i++) {
    const svcId = serviceId ?? DEMO_SERVICES[i % 3].id;
    const svc = DEMO_SERVICES.find(s => s.id === svcId) ?? DEMO_SERVICES[0];
    const roll = ((i * 17 + seed) % 100) / 100;
    let level: string, message: string;
    if (roll < 0.15) { level = "error"; message = ERROR_MSGS[i % ERROR_MSGS.length]; }
    else if (roll < 0.30) { level = "warn"; message = WARN_MSGS[i % WARN_MSGS.length]; }
    else if (roll < 0.70) { level = "info"; message = INFO_MSGS[i % INFO_MSGS.length]; }
    else { level = "debug"; message = DEBUG_MSGS[i % DEBUG_MSGS.length]; }
    logs.push({
      id: 10000 + i,
      serviceId: svc.id,
      serviceName: svc.name,
      level,
      message,
      timestamp: new Date(now - (count - i) * 8 * 60 * 1000).toISOString(),
      traceId: `trace-${(i * 31337 + 9999).toString(16).padStart(8, "0")}`,
      metadata: null,
    });
  }
  return logs.reverse();
}

router.get("/demo/services", (_req, res) => {
  res.json(DEMO_SERVICES);
});

router.get("/demo/services/:id/stats", (req, res) => {
  const id = parseInt(req.params.id as string, 10);
  const svc = DEMO_SERVICES.find(s => s.id === id);
  if (!svc) { res.status(404).json({ error: "Not found" }); return; }
  res.json({
    serviceId: id,
    totalLogs: 420,
    errorCount: 38,
    warnCount: 71,
    infoCount: 210,
    debugCount: 101,
    lastSeenAt: new Date(now - 4 * 60 * 1000).toISOString(),
  });
});

router.get("/demo/logs", (req, res) => {
  const serviceId = req.query.serviceId ? parseInt(req.query.serviceId as string, 10) : undefined;
  const level = req.query.level as string | undefined;
  const limit = parseInt((req.query.limit as string) ?? "50", 10);
  let logs = generateDemoLogs(80, serviceId);
  if (level) logs = logs.filter(l => l.level === level);
  res.json({ logs: logs.slice(0, limit), total: logs.length });
});

router.get("/demo/stats/overview", (_req, res) => {
  res.json({
    totalLogs: 1284,
    errorCount: 97,
    warnCount: 218,
    infoCount: 641,
    debugCount: 328,
    serviceCount: 3,
    errorRate: 0.0756,
  });
});

router.get("/demo/stats/volume", (_req, res) => {
  const hours = 24;
  const points = [];
  for (let i = hours; i >= 0; i--) {
    const h = new Date(now - i * hour);
    h.setMinutes(0, 0, 0);
    const base = 15 + Math.round(Math.sin((hours - i) / 4) * 8);
    points.push({
      hour: h.toISOString(),
      total: base,
      errorCount: Math.round(base * 0.08),
      warnCount: Math.round(base * 0.16),
      infoCount: Math.round(base * 0.50),
      debugCount: Math.round(base * 0.26),
    });
  }
  res.json(points);
});

router.get("/demo/stats/errors", (_req, res) => {
  res.json(generateDemoLogs(20).filter(l => l.level === "error" || l.level === "warn").slice(0, 10));
});

export default router;
