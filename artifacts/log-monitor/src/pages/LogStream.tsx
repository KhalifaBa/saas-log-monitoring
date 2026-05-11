import { useState } from "react";
import { format } from "date-fns";
import { Search, Filter, Server, TerminalSquare } from "lucide-react";
import { 
  useListLogs, 
  getListLogsQueryKey,
  useListServices,
  getListServicesQueryKey
} from "@workspace/api-client-react";
import { LevelBadge } from "@/components/LevelBadge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { useDebounce } from "@/hooks/use-debounce";

export default function LogStream() {
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [level, setLevel] = useState<string>("all");
  const [serviceId, setServiceId] = useState<string>("all");

  const { data: services } = useListServices({
    query: { queryKey: getListServicesQueryKey() }
  });

  const queryParams = {
    search: debouncedSearch || undefined,
    level: level !== "all" ? level : undefined,
    serviceId: serviceId !== "all" ? Number(serviceId) : undefined,
    limit: 100
  };

  const { data: logPage, isLoading } = useListLogs(queryParams as any, {
    query: {
      queryKey: getListLogsQueryKey(queryParams as any),
      refetchInterval: 5000,
    }
  });

  return (
    <div className="flex flex-col h-full bg-background">
      <div className="border-b border-border bg-card/50 p-4 shrink-0 flex flex-col gap-4 z-10 relative">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold tracking-tight flex items-center gap-2">
            <TerminalSquare className="size-5 text-primary" />
            Live Log Stream
          </h1>
          <div className="text-xs font-mono text-muted-foreground flex items-center gap-2">
            <span className="relative flex size-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
              <span className="relative inline-flex rounded-full size-2 bg-primary"></span>
            </span>
            Polling active
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input 
              placeholder="Search logs by message or trace ID..." 
              className="pl-9 bg-background/50 border-muted focus-visible:ring-primary/50"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <Select value={level} onValueChange={setLevel}>
            <SelectTrigger className="w-[140px] bg-background/50 border-muted">
              <Filter className="size-3.5 mr-2 text-muted-foreground" />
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

          <Select value={serviceId} onValueChange={setServiceId}>
            <SelectTrigger className="w-[180px] bg-background/50 border-muted">
              <Server className="size-3.5 mr-2 text-muted-foreground" />
              <SelectValue placeholder="Service" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Services</SelectItem>
              {services?.map(s => (
                <SelectItem key={s.id} value={s.id.toString()}>{s.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <ScrollArea className="flex-1 p-0">
        <div className="p-4 space-y-1">
          {isLoading ? (
            Array(10).fill(0).map((_, i) => (
              <div key={i} className="flex items-center gap-4 py-2 px-3 rounded-md border border-transparent">
                <Skeleton className="h-5 w-14 rounded" />
                <Skeleton className="h-4 w-24 rounded" />
                <Skeleton className="h-4 flex-1 rounded" />
                <Skeleton className="h-4 w-24 rounded" />
              </div>
            ))
          ) : logPage?.logs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <div className="size-12 rounded-full bg-muted/50 flex items-center justify-center mb-4">
                <Search className="size-6 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-medium text-foreground">No logs found</h3>
              <p className="text-sm text-muted-foreground max-w-sm mt-1">
                Try adjusting your filters or search query to find what you're looking for.
              </p>
              {(search || level !== "all" || serviceId !== "all") && (
                <Button 
                  variant="outline" 
                  className="mt-4"
                  onClick={() => { setSearch(""); setLevel("all"); setServiceId("all"); }}
                >
                  Clear Filters
                </Button>
              )}
            </div>
          ) : (
            <div className="font-mono text-sm">
              {logPage?.logs.map((log) => (
                <div key={log.id} className="group flex items-start gap-4 py-2 px-3 rounded-md border border-transparent hover:bg-muted/30 hover:border-border/50 transition-colors">
                  <div className="pt-0.5 shrink-0">
                    <LevelBadge level={log.level} />
                  </div>
                  <div className="pt-0.5 text-muted-foreground w-28 shrink-0 truncate" title={log.serviceName}>
                    {log.serviceName}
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
  );
}