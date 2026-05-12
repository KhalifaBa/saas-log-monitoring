import { Link, useLocation } from "wouter";
import { LayoutDashboard, List, Activity, LogOut, Settings, Crown, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import { useHealthCheck, getHealthCheckQueryKey } from "@workspace/api-client-react";
import { useUser, useClerk } from "@clerk/react";
import { Button } from "@/components/ui/button";
import { usePlanLimits } from "@/hooks/useSubscriptionStatus";

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { data: health } = useHealthCheck({ query: { queryKey: getHealthCheckQueryKey(), refetchInterval: 30000 }});
  const { user } = useUser();
  const clerk = useClerk();
  const { isPro, serviceAtLimit, logAtLimit, logNearLimit, serviceNearLimit } = usePlanLimits();

  const isHealthy = health?.status === "ok";
  const showUpgradeNudge = !isPro && (serviceAtLimit || logAtLimit || serviceNearLimit || logNearLimit);

  const navItems = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/logs", label: "Log Stream", icon: List },
    { href: "/services", label: "Services", icon: Activity },
    { href: "/settings", label: "Settings", icon: Settings },
  ];

  return (
    <div className="flex h-screen w-full bg-background overflow-hidden selection:bg-primary/30">
      {/* Sidebar */}
      <aside className="w-64 border-r border-border bg-sidebar flex flex-col justify-between shrink-0">
        <div className="p-4 flex flex-col gap-6">
          <div className="flex items-center gap-2 px-2 py-2">
            <div className="size-6 bg-primary rounded-sm flex items-center justify-center shadow-[0_0_12px_var(--color-primary)] opacity-90">
              <Activity className="size-4 text-primary-foreground" />
            </div>
            <span className="font-bold tracking-tight text-sm text-sidebar-foreground">LOG_MONITOR</span>
          </div>

          <nav className="flex flex-col gap-1">
            {navItems.map((item) => {
              const active = location === item.href || (item.href !== "/dashboard" && location.startsWith(item.href));
              return (
                <Link key={item.href} href={item.href} className={cn(
                  "flex items-center gap-3 px-3 py-2 text-sm rounded-md transition-colors font-medium relative group overflow-hidden",
                  active ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
                )}>
                  {active && <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-4 bg-primary rounded-r-full shadow-[0_0_8px_var(--color-primary)]" />}
                  <item.icon className="size-4 relative z-10" />
                  <span className="relative z-10">{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-border flex flex-col gap-3">
          {/* Upgrade nudge — shown when near/at any limit */}
          {showUpgradeNudge && (
            <Link href="/settings">
              <div className="rounded-lg border border-cyan-500/20 bg-cyan-500/5 p-3 cursor-pointer hover:bg-cyan-500/10 transition-colors">
                <div className="flex items-center gap-2 mb-1.5">
                  <Zap className="size-3.5 text-cyan-400" />
                  <span className="text-xs font-semibold text-cyan-300">
                    {serviceAtLimit || logAtLimit ? "Limit reached" : "Approaching limit"}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Upgrade to Pro for unlimited services, logs & 90-day retention.
                </p>
                <div className="mt-2 flex items-center gap-1 text-xs text-cyan-400 font-medium">
                  <Crown className="size-3" /> $29/month →
                </div>
              </div>
            </Link>
          )}

          {user && (
            <div className="flex flex-col gap-2">
              <div className="px-2 text-xs text-muted-foreground truncate" title={user.primaryEmailAddress?.emailAddress}>
                {user.primaryEmailAddress?.emailAddress}
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-start text-muted-foreground hover:text-foreground"
                onClick={() => clerk.signOut()}
                data-testid="button-sign-out"
              >
                <LogOut className="mr-2 size-4" />
                Sign out
              </Button>
            </div>
          )}
          <div className="flex items-center gap-2 px-2 py-1.5 text-xs text-muted-foreground font-mono">
            <div className={cn("size-2 rounded-full", isHealthy ? "bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]" : "bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]")} />
            System {isHealthy ? "Operational" : "Degraded"}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        <div className="pointer-events-none absolute inset-0 opacity-[0.03] z-50 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] mix-blend-overlay"></div>
        {children}
      </main>
    </div>
  );
}