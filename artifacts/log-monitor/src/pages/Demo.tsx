import { useState, useEffect } from "react";
import { Link } from "wouter";
import { AlertTriangle, Activity, BarChart2, Server, X, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LevelBadge } from "@/components/LevelBadge";
import { Skeleton } from "@/components/ui/skeleton";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { format } from "date-fns";

interface OverviewStats {
  totalLogs: number; errorCount: number; warnCount: number;
  infoCount: number; debugCount: number; serviceCount: number; errorRate: number;
}
interface VolumePoint { hour: string; total: number; errorCount: number; warnCount: number; infoCount: number; debugCount: number; }
interface DemoLog { id: number; serviceId: number; serviceName: string; level: string; message: string; timestamp: string; traceId: string | null; }

async function fetchDemo<T>(path: string): Promise<T> {
  const res = await fetch(`/api/demo/${path}`);
  if (!res.ok) throw new Error("Demo fetch failed");
  return res.json();
}

function StatCard({ label, value, sub, accent }: { label: string; value: string | number; sub?: string; accent?: string }) {
  return (
    <Card className="bg-card/50 border-border/50">
      <CardHeader className="pb-2 flex flex-row items-center justify-between">
        <CardTitle className="text-xs font-medium text-muted-foreground">{label}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className={`text-2xl font-bold ${accent ?? ""}`}>{value}</div>
        {sub && <div className="text-xs text-muted-foreground mt-1">{sub}</div>}
      </CardContent>
    </Card>
  );
}

export default function Demo() {
  const [stats, setStats] = useState<OverviewStats | null>(null);
  const [volume, setVolume] = useState<VolumePoint[]>([]);
  const [errors, setErrors] = useState<DemoLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [bannerDismissed, setBannerDismissed] = useState(false);

  const load = () => {
    setLoading(true);
    Promise.all([
      fetchDemo<OverviewStats>("stats/overview"),
      fetchDemo<VolumePoint[]>("stats/volume"),
      fetchDemo<DemoLog[]>("stats/errors"),
    ]).then(([s, v, e]) => {
      setStats(s);
      setVolume(v);
      setErrors(e.slice(0, 8));
      setLoading(false);
    }).catch(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const chartData = volume.map(p => ({
    time: format(new Date(p.hour), "HH:mm"),
    Errors: p.errorCount,
    Warnings: p.warnCount,
    Info: p.infoCount,
    Debug: p.debugCount,
  }));

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Demo Banner */}
      {!bannerDismissed && (
        <div className="bg-amber-500/10 border-b border-amber-500/30 px-4 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <AlertTriangle className="size-4 text-amber-400 shrink-0" />
            <span className="text-sm text-amber-200">
              You're viewing <strong>demo data</strong> — no account required.
              <Link href="/sign-up">
                <span className="ml-2 underline underline-offset-2 cursor-pointer hover:text-white">
                  Sign up free to monitor your own services →
                </span>
              </Link>
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              size="sm"
              variant="ghost"
              onClick={load}
              className="h-7 px-2 text-amber-300 hover:text-white"
              data-testid="button-demo-refresh"
            >
              <RefreshCw className="size-3.5" />
            </Button>
            <button
              onClick={() => setBannerDismissed(true)}
              className="text-amber-400 hover:text-white"
              data-testid="button-dismiss-banner"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>
      )}

      {/* App Shell */}
      <div className="flex h-[calc(100vh-theme(spacing.12))] min-h-0">
        {/* Sidebar */}
        <aside className="w-56 border-r border-border bg-sidebar flex flex-col shrink-0">
          <div className="p-4 flex flex-col gap-6">
            <div className="flex items-center gap-2 px-2 py-2">
              <div className="size-6 bg-primary rounded-sm flex items-center justify-center">
                <Activity className="size-4 text-primary-foreground" />
              </div>
              <span className="font-bold tracking-tight text-sm">LOG_MONITOR</span>
            </div>
            <nav className="flex flex-col gap-1">
              {[
                { label: "Dashboard", active: true },
                { label: "Log Stream", active: false },
                { label: "Services", active: false },
              ].map(item => (
                <div
                  key={item.label}
                  className={`flex items-center gap-3 px-3 py-2 text-sm rounded-md font-medium relative ${
                    item.active
                      ? "bg-sidebar-accent text-sidebar-accent-foreground"
                      : "text-sidebar-foreground/40 cursor-not-allowed"
                  }`}
                >
                  {item.active && <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-4 bg-primary rounded-r-full" />}
                  <BarChart2 className="size-4" />
                  {item.label}
                  {!item.active && <span className="ml-auto text-xs text-muted-foreground/40">demo</span>}
                </div>
              ))}
            </nav>
          </div>
          <div className="mt-auto p-4 border-t border-border">
            <Link href="/sign-up">
              <Button size="sm" className="w-full bg-cyan-500 text-slate-950 hover:bg-cyan-400 font-semibold text-xs" data-testid="button-demo-signup">
                Create free account
              </Button>
            </Link>
          </div>
        </aside>

        {/* Main */}
        <main className="flex-1 overflow-y-auto p-6 space-y-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Overview</h1>
            <p className="text-sm text-muted-foreground mt-1">Demo workspace — 3 services, last 24 hours</p>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {loading ? Array(4).fill(0).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />) : <>
              <StatCard label="Total Logs" value={stats?.totalLogs.toLocaleString() ?? 0} sub="Last 24h" />
              <StatCard label="Error Rate" value={`${((stats?.errorRate ?? 0) * 100).toFixed(1)}%`} sub="Errors per total" accent="text-red-400" />
              <StatCard label="Warnings" value={stats?.warnCount.toLocaleString() ?? 0} sub="Last 24h" accent="text-amber-400" />
              <StatCard label="Services" value={stats?.serviceCount ?? 0} sub="Monitored" />
            </>}
          </div>

          {/* Chart + Errors */}
          <div className="grid lg:grid-cols-[1fr_340px] gap-6">
            <Card className="bg-card/50 border-border/50">
              <CardHeader>
                <CardTitle className="text-sm font-medium">Log Volume (24h)</CardTitle>
              </CardHeader>
              <CardContent>
                {loading ? <Skeleton className="h-48 w-full" /> : (
                  <ResponsiveContainer width="100%" height={200}>
                    <AreaChart data={chartData} margin={{ top: 0, right: 4, bottom: 0, left: -24 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="time" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} interval="preserveStartEnd" />
                      <YAxis tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} />
                      <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: 12 }} />
                      <Area type="monotone" dataKey="Errors" stackId="1" stroke="#ef4444" fill="#ef444420" strokeWidth={1.5} />
                      <Area type="monotone" dataKey="Warnings" stackId="1" stroke="#f59e0b" fill="#f59e0b20" strokeWidth={1.5} />
                      <Area type="monotone" dataKey="Info" stackId="1" stroke="#3b82f6" fill="#3b82f620" strokeWidth={1.5} />
                      <Area type="monotone" dataKey="Debug" stackId="1" stroke="#6b7280" fill="#6b728020" strokeWidth={1.5} />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            <Card className="bg-card/50 border-border/50">
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <CardTitle className="text-sm font-medium">Recent Errors</CardTitle>
                <Link href="/sign-up">
                  <span className="text-xs text-cyan-400 hover:text-cyan-300 cursor-pointer">Sign up to see all →</span>
                </Link>
              </CardHeader>
              <CardContent className="space-y-2">
                {loading ? Array(5).fill(0).map((_, i) => <Skeleton key={i} className="h-12 w-full" />) :
                  errors.map(log => (
                    <div key={log.id} className="flex items-start gap-2 py-1.5 border-b border-border/40 last:border-0">
                      <LevelBadge level={log.level} />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-mono text-foreground/90 truncate">{log.message}</p>
                        <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                          <Server className="size-2.5" />{log.serviceName}
                          <span className="ml-auto tabular-nums">{format(new Date(log.timestamp), "HH:mm")}</span>
                        </p>
                      </div>
                    </div>
                  ))
                }
              </CardContent>
            </Card>
          </div>

          {/* CTA */}
          <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-6 flex items-center justify-between gap-4">
            <div>
              <p className="font-semibold text-cyan-300">Ready to monitor your own services?</p>
              <p className="text-sm text-muted-foreground mt-1">Create a free account and connect your first service in under 2 minutes.</p>
            </div>
            <Link href="/sign-up">
              <Button className="bg-cyan-500 text-slate-950 hover:bg-cyan-400 font-semibold shrink-0" data-testid="button-demo-cta-signup">
                Get started free
              </Button>
            </Link>
          </div>
        </main>
      </div>
    </div>
  );
}
