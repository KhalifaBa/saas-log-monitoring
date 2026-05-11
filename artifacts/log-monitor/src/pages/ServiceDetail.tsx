import { useParams, Link } from "wouter";
import { format } from "date-fns";
import { 
  useGetService, getGetServiceQueryKey,
  useGetServiceStats, getGetServiceStatsQueryKey,
  useListLogs, getListLogsQueryKey
} from "@workspace/api-client-react";
import { ArrowLeft, Server, Activity, AlertTriangle, AlertCircle, Search, Clock } from "lucide-react";
import { IntegrationSnippets } from "@/components/IntegrationSnippets";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LevelBadge } from "@/components/LevelBadge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { useDebounce } from "@/hooks/use-debounce";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";

export default function ServiceDetail() {
  const { id } = useParams();
  const serviceId = Number(id);

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [level, setLevel] = useState<string>("all");

  const { data: service, isLoading: serviceLoading } = useGetService(serviceId, {
    query: { enabled: !!serviceId, queryKey: getGetServiceQueryKey(serviceId) }
  });

  const { data: stats, isLoading: statsLoading } = useGetServiceStats(serviceId, {
    query: { enabled: !!serviceId, queryKey: getGetServiceStatsQueryKey(serviceId), refetchInterval: 30000 }
  });

  const queryParams = {
    serviceId,
    search: debouncedSearch || undefined,
    level: level !== "all" ? level : undefined,
    limit: 50
  };

  const { data: logPage, isLoading: logsLoading } = useListLogs(queryParams as any, {
    query: {
      enabled: !!serviceId,
      queryKey: getListLogsQueryKey(queryParams as any),
      refetchInterval: 5000,
    }
  });

  if (serviceLoading) {
    return <div className="p-6 space-y-6"><Skeleton className="h-10 w-48"/><Skeleton className="h-32 w-full"/></div>;
  }

  if (!service) {
    return <div className="p-6 text-center text-muted-foreground">Service not found.</div>;
  }

  return (
    <div className="flex flex-col h-full bg-background overflow-hidden">
      <div className="p-6 pb-0 shrink-0 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link href="/services">
              <div className="size-8 flex items-center justify-center rounded-md border border-border bg-card hover:bg-muted transition-colors cursor-pointer">
                <ArrowLeft className="size-4" />
              </div>
            </Link>
            <div>
              <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
                <Server className="size-5 text-primary" />
                {service.name}
              </h1>
              <p className="text-sm text-muted-foreground font-mono mt-1">{service.slug}</p>
            </div>
          </div>
          <IntegrationSnippets
            serviceId={serviceId}
            apiKey={service.apiKey}
            serviceName={service.name}
          />
        </div>

        <div className="grid gap-4 md:grid-cols-4">
          <Card className="bg-card/50 border-border/50">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-xs font-medium text-muted-foreground">Total Logs</CardTitle>
              <Activity className="size-3 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {statsLoading ? <Skeleton className="h-6 w-16" /> : (
                <div className="text-2xl font-bold">{stats?.totalLogs.toLocaleString() || 0}</div>
              )}
            </CardContent>
          </Card>
          <Card className="bg-card/50 border-border/50">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-xs font-medium text-muted-foreground">Errors</CardTitle>
              <AlertCircle className="size-3 text-red-500" />
            </CardHeader>
            <CardContent>
              {statsLoading ? <Skeleton className="h-6 w-16" /> : (
                <div className="text-2xl font-bold text-red-500">{stats?.errorCount.toLocaleString() || 0}</div>
              )}
            </CardContent>
          </Card>
          <Card className="bg-card/50 border-border/50">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-xs font-medium text-muted-foreground">Warnings</CardTitle>
              <AlertTriangle className="size-3 text-amber-500" />
            </CardHeader>
            <CardContent>
              {statsLoading ? <Skeleton className="h-6 w-16" /> : (
                <div className="text-2xl font-bold text-amber-500">{stats?.warnCount.toLocaleString() || 0}</div>
              )}
            </CardContent>
          </Card>
          <Card className="bg-card/50 border-border/50">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-xs font-medium text-muted-foreground">Last Seen</CardTitle>
              <Clock className="size-3 text-primary" />
            </CardHeader>
            <CardContent>
              {statsLoading ? <Skeleton className="h-6 w-24" /> : (
                <div className="text-sm font-medium mt-1">
                  {stats?.lastSeenAt ? format(new Date(stats.lastSeenAt), "MMM d, HH:mm:ss") : "Never"}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="flex-1 flex flex-col min-h-0 mt-6 border-t border-border">
        <div className="p-4 border-b border-border bg-card/30 flex items-center gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input 
              placeholder="Search service logs..." 
              className="pl-9 bg-background/50 h-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select value={level} onValueChange={setLevel}>
            <SelectTrigger className="w-[130px] h-9 bg-background/50">
              <SelectValue placeholder="Level" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Levels</SelectItem>
              <SelectItem value="error">Error</SelectItem>
              <SelectItem value="warn">Warn</SelectItem>
              <SelectItem value="info">Info</SelectItem>
              <SelectItem value="debug">Debug</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <ScrollArea className="flex-1">
          <div className="p-4 space-y-1">
            {logsLoading ? (
              Array(10).fill(0).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full rounded-md mb-1" />
              ))
            ) : logPage?.logs.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground text-sm">
                No logs found for this service.
              </div>
            ) : (
              <div className="font-mono text-sm">
                {logPage?.logs.map((log) => (
                  <div key={log.id} className="group flex items-start gap-4 py-2 px-3 rounded-md border border-transparent hover:bg-muted/30 transition-colors">
                    <div className="pt-0.5 shrink-0">
                      <LevelBadge level={log.level} />
                    </div>
                    <div className="pt-0.5 flex-1 min-w-0 break-words text-foreground/90">
                      <span className="select-text">{log.message}</span>
                      {log.traceId && (
                        <span className="ml-2 text-xs text-muted-foreground/60 select-text">[{log.traceId}]</span>
                      )}
                    </div>
                    <div className="pt-0.5 text-xs text-muted-foreground shrink-0 tabular-nums">
                      {format(new Date(log.timestamp), "HH:mm:ss.SSS")}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </ScrollArea>
      </div>
    </div>
  );
}