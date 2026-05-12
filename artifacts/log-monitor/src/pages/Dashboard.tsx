import { useGetOverviewStats, getGetOverviewStatsQueryKey, useGetVolumeStats, getGetVolumeStatsQueryKey, useGetRecentErrors, getGetRecentErrorsQueryKey } from "@workspace/api-client-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { format } from "date-fns";
import { Activity, AlertCircle, AlertTriangle, Crown, Layers, Zap } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LevelBadge } from "@/components/LevelBadge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { useLogStream } from "@/hooks/useLogStream";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { Button } from "@/components/ui/button";
import { usePlanLimits } from "@/hooks/useSubscriptionStatus";

export default function Dashboard() {
  const queryClient = useQueryClient();

  const handleNewLog = useCallback((log: any) => {
    queryClient.invalidateQueries({ queryKey: getGetOverviewStatsQueryKey() });
    if (log.level === "error") {
      queryClient.invalidateQueries({ queryKey: getGetRecentErrorsQueryKey() });
    }
  }, [queryClient]);

  useLogStream(handleNewLog);

  const { data: stats, isLoading: statsLoading } = useGetOverviewStats({
    query: { queryKey: getGetOverviewStatsQueryKey(), refetchInterval: 30000 }
  });

  const { data: volume, isLoading: volumeLoading } = useGetVolumeStats({ hours: 24 }, {
    query: { queryKey: getGetVolumeStatsQueryKey({ hours: 24 }), refetchInterval: 30000 }
  });

  const { data: recentErrors, isLoading: errorsLoading } = useGetRecentErrors({
    query: { queryKey: getGetRecentErrorsQueryKey(), refetchInterval: 30000 }
  });

  const { logAtLimit, logNearLimit, logUsagePct, logsThisMonth, logLimit, isPro } = usePlanLimits();

  return (
    <div className="flex-1 overflow-auto p-6 space-y-6">
      {/* Quota banners */}
      {logAtLimit && (
        <div className="flex items-center justify-between gap-4 px-4 py-3 rounded-lg bg-red-500/10 border border-red-500/30 text-sm">
          <div className="flex items-center gap-3 text-red-300">
            <AlertTriangle className="size-4 shrink-0" />
            <span><strong>Monthly log quota reached</strong> — new logs will be rejected until you upgrade or next month begins.</span>
          </div>
          <Link href="/settings">
            <Button size="sm" className="h-7 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold gap-1.5 shrink-0">
              <Crown className="size-3" /> Upgrade
            </Button>
          </Link>
        </div>
      )}
      {logNearLimit && !logAtLimit && (
        <div className="flex items-center justify-between gap-4 px-4 py-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-sm">
          <div className="flex items-center gap-3 text-amber-300">
            <AlertTriangle className="size-4 shrink-0" />
            <span>
              You've used <strong>{logsThisMonth.toLocaleString()}</strong> of <strong>{logLimit?.toLocaleString()}</strong> logs this month ({logUsagePct}%).
            </span>
          </div>
          <Link href="/settings">
            <Button size="sm" variant="outline" className="h-7 border-amber-500/40 text-amber-300 hover:bg-amber-500/10 shrink-0">View plans</Button>
          </Link>
        </div>
      )}

      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold tracking-tight">Overview</h1>
        <p className="text-muted-foreground text-sm">Real-time service health and log volume.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="bg-card/50 backdrop-blur border-border/50 shadow-sm relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Logs</CardTitle>
            <Layers className="size-4 text-primary" />
          </CardHeader>
          <CardContent>
            {statsLoading ? <Skeleton className="h-8 w-24" /> : (
              <>
                <div className="text-3xl font-bold tracking-tight text-foreground">
                  {stats?.totalLogs.toLocaleString()}
                </div>
                <p className="text-xs text-muted-foreground mt-1">Processed in last 24h</p>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="bg-card/50 backdrop-blur border-border/50 shadow-sm relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-br from-red-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Error Rate</CardTitle>
            <AlertCircle className="size-4 text-red-500" />
          </CardHeader>
          <CardContent>
            {statsLoading ? <Skeleton className="h-8 w-24" /> : (
              <>
                <div className="text-3xl font-bold tracking-tight text-foreground flex items-baseline gap-1">
                  {stats?.errorRate.toFixed(2)}<span className="text-lg text-muted-foreground">%</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">Errors per total logs</p>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="bg-card/50 backdrop-blur border-border/50 shadow-sm relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-br from-amber-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Warnings</CardTitle>
            <AlertTriangle className="size-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            {statsLoading ? <Skeleton className="h-8 w-24" /> : (
              <>
                <div className="text-3xl font-bold tracking-tight text-foreground">
                  {stats?.warnCount.toLocaleString()}
                </div>
                <p className="text-xs text-muted-foreground mt-1">Warnings in last 24h</p>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="bg-card/50 backdrop-blur border-border/50 shadow-sm relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Active Services</CardTitle>
            <Zap className="size-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            {statsLoading ? <Skeleton className="h-8 w-24" /> : (
              <>
                <div className="text-3xl font-bold tracking-tight text-foreground">
                  {stats?.serviceCount}
                </div>
                <p className="text-xs text-muted-foreground mt-1">Monitored applications</p>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2 bg-card/50 backdrop-blur border-border/50 shadow-sm flex flex-col">
          <CardHeader>
            <CardTitle className="text-lg font-medium">Log Volume (24h)</CardTitle>
          </CardHeader>
          <CardContent className="flex-1 min-h-[300px]">
            {volumeLoading ? (
              <div className="w-full h-full flex items-center justify-center">
                <Skeleton className="w-full h-full rounded-md" />
              </div>
            ) : volume && volume.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={volume}
                  margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="colorError" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--destructive))" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="hsl(var(--destructive))" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorWarn" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--chart-3))" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="hsl(var(--chart-3))" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorInfo" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--chart-1))" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="hsl(var(--chart-1))" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis 
                    dataKey="hour" 
                    tickFormatter={(val) => format(new Date(val), "HH:mm")}
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis 
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(val) => val >= 1000 ? `${(val / 1000).toFixed(1)}k` : val}
                  />
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px' }}
                    labelFormatter={(val) => format(new Date(val), "MMM d, HH:mm")}
                  />
                  <Area type="monotone" dataKey="infoCount" stackId="1" stroke="hsl(var(--chart-1))" fill="url(#colorInfo)" />
                  <Area type="monotone" dataKey="warnCount" stackId="1" stroke="hsl(var(--chart-3))" fill="url(#colorWarn)" />
                  <Area type="monotone" dataKey="errorCount" stackId="1" stroke="hsl(var(--destructive))" fill="url(#colorError)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="w-full h-full flex items-center justify-center text-muted-foreground text-sm">
                No volume data available.
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-card/50 backdrop-blur border-border/50 shadow-sm flex flex-col overflow-hidden">
          <CardHeader className="border-b border-border/50 pb-4">
            <CardTitle className="text-lg font-medium flex items-center justify-between">
              Recent Errors
              <Link href="/logs?level=error" className="text-xs font-normal text-primary hover:underline">View all</Link>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0 flex-1">
            <ScrollArea className="h-[300px]">
              {errorsLoading ? (
                <div className="p-4 space-y-4">
                  {[1,2,3,4].map(i => (
                    <div key={i} className="space-y-2">
                      <div className="flex gap-2"><Skeleton className="h-4 w-12"/><Skeleton className="h-4 w-24"/></div>
                      <Skeleton className="h-3 w-full"/>
                    </div>
                  ))}
                </div>
              ) : recentErrors && recentErrors.length > 0 ? (
                <div className="divide-y divide-border/50">
                  {recentErrors.map(log => (
                    <div key={log.id} className="p-4 hover:bg-muted/20 transition-colors group">
                      <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center gap-2">
                          <LevelBadge level="error" />
                          <span className="text-xs font-medium text-foreground">{log.serviceName}</span>
                        </div>
                        <span className="text-[10px] text-muted-foreground font-mono">
                          {format(new Date(log.timestamp), "HH:mm:ss")}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed">
                        {log.message}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-full p-6 text-center text-muted-foreground">
                  <div className="size-10 rounded-full bg-green-500/10 flex items-center justify-center mb-3">
                    <Zap className="size-5 text-green-500" />
                  </div>
                  <p className="text-sm font-medium text-foreground">All clear</p>
                  <p className="text-xs mt-1">No recent errors detected.</p>
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}