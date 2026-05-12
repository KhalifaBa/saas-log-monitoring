import { useState } from "react";
import { useUser } from "@clerk/react";
import { useLocation } from "wouter";
import { Crown, Zap, Check, ExternalLink, RefreshCw, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";

interface SubscriptionStatus {
  plan: "starter" | "pro";
  subscription: {
    id: string;
    status: string;
    currentPeriodEnd: string;
    cancelAtPeriodEnd: boolean;
  } | null;
  usage: {
    logsThisMonth: number;
    serviceCount: number;
  };
  limits: {
    name: string;
    price: number;
    services: number | null;
    logsPerMonth: number | null;
    retentionDays: number;
  };
}

function useSubscriptionStatus() {
  return useQuery<SubscriptionStatus>({
    queryKey: ["subscription-status"],
    queryFn: async () => {
      const res = await fetch("/api/subscription/status");
      if (!res.ok) throw new Error("Failed to fetch subscription status");
      return res.json();
    },
    staleTime: 30_000,
  });
}

function UsageBar({ value, max, label }: { value: number; max: number | null; label: string }) {
  const pct = max ? Math.min(100, Math.round((value / max) * 100)) : 0;
  const over80 = pct >= 80;
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>{label}</span>
        <span className={over80 ? "text-amber-400" : ""}>
          {value.toLocaleString()} {max ? `/ ${max.toLocaleString()}` : "(unlimited)"}
        </span>
      </div>
      {max && (
        <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${over80 ? "bg-amber-400" : "bg-primary"}`}
            style={{ width: `${pct}%` }}
          />
        </div>
      )}
    </div>
  );
}

const MONTHLY_PRICE_ID = import.meta.env.VITE_STRIPE_MONTHLY_PRICE_ID as string;

const PRO_FEATURES = [
  "Unlimited services",
  "Unlimited log ingestion",
  "90-day log retention",
  "Advanced analytics & charts",
  "Priority support",
  "Webhook alerts (coming soon)",
];

const STARTER_FEATURES = [
  "Up to 3 services",
  "50,000 logs / month",
  "3-day log retention",
  "Core dashboard & stream",
  "SDK integration snippets",
];

export default function Settings() {
  const { user } = useUser();
  const [location] = useLocation();
  const { data, isLoading, refetch } = useSubscriptionStatus();
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [portalLoading, setPortalLoading] = useState(false);

  const justUpgraded = location.includes("upgraded=true");
  const justCanceled = location.includes("canceled=true");

  const handleUpgrade = async () => {
    if (!MONTHLY_PRICE_ID) {
      alert("Stripe price not configured — set VITE_STRIPE_MONTHLY_PRICE_ID");
      return;
    }
    setCheckoutLoading(true);
    try {
      const res = await fetch("/api/subscription/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ priceId: MONTHLY_PRICE_ID }),
      });
      const { url } = await res.json();
      if (url) window.location.href = url;
    } finally {
      setCheckoutLoading(false);
    }
  };

  const handlePortal = async () => {
    setPortalLoading(true);
    try {
      const res = await fetch("/api/subscription/portal", { method: "POST" });
      const { url, error } = await res.json();
      if (error) { alert(error); return; }
      if (url) window.location.href = url;
    } finally {
      setPortalLoading(false);
    }
  };

  const isPro = data?.plan === "pro";

  return (
    <div className="flex flex-col h-full bg-background overflow-y-auto">
      <div className="p-6 max-w-3xl mx-auto w-full space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
          <p className="text-sm text-muted-foreground mt-1">Manage your account, plan, and billing.</p>
        </div>

        {/* Flash messages */}
        {justUpgraded && (
          <div className="flex items-center gap-3 p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm">
            <Check className="size-4 shrink-0" />
            You've successfully upgraded to Pro! Enjoy unlimited monitoring.
          </div>
        )}
        {justCanceled && (
          <div className="flex items-center gap-3 p-4 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 text-sm">
            <AlertTriangle className="size-4 shrink-0" />
            Checkout was cancelled. Your plan has not changed.
          </div>
        )}

        {/* Account */}
        <Card className="bg-card/50 border-border/50">
          <CardHeader>
            <CardTitle className="text-base">Account</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Name</span>
              <span>{user?.fullName ?? "—"}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Email</span>
              <span className="font-mono text-xs">{user?.primaryEmailAddress?.emailAddress ?? "—"}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Current plan</span>
              {isLoading ? <Skeleton className="h-5 w-20" /> : (
                <span className={`flex items-center gap-1.5 font-semibold ${isPro ? "text-cyan-400" : "text-muted-foreground"}`}>
                  {isPro && <Crown className="size-3.5" />}
                  {isPro ? "Pro" : "Starter (Free)"}
                </span>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Usage */}
        <Card className="bg-card/50 border-border/50">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="text-base">Usage</CardTitle>
              <CardDescription>Current billing period</CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={() => refetch()} className="h-8 w-8 p-0">
              <RefreshCw className="size-3.5" />
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {isLoading ? (
              <>
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
              </>
            ) : (
              <>
                <UsageBar
                  label="Services"
                  value={data?.usage.serviceCount ?? 0}
                  max={isPro ? null : 3}
                />
                <UsageBar
                  label="Logs this month"
                  value={data?.usage.logsThisMonth ?? 0}
                  max={isPro ? null : 50_000}
                />
                {isPro && data?.subscription && (
                  <p className="text-xs text-muted-foreground pt-1">
                    Renewal on {format(new Date(data.subscription.currentPeriodEnd), "MMMM d, yyyy")}
                    {data.subscription.cancelAtPeriodEnd && (
                      <span className="ml-2 text-amber-400">(cancels at period end)</span>
                    )}
                  </p>
                )}
              </>
            )}
          </CardContent>
        </Card>

        {/* Plans */}
        <div>
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">Plans</h2>
          <div className="grid md:grid-cols-2 gap-4">
            {/* Starter */}
            <Card className={`border-border/50 bg-card/50 ${!isPro ? "ring-1 ring-primary/40" : ""}`}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">Starter</CardTitle>
                  {!isPro && <span className="text-xs bg-primary/20 text-primary px-2 py-0.5 rounded-full font-medium">Current</span>}
                </div>
                <div className="text-3xl font-bold mt-1">$0 <span className="text-base font-normal text-muted-foreground">/ month</span></div>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {STARTER_FEATURES.map(f => (
                    <li key={f} className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Check className="size-3.5 text-muted-foreground shrink-0" />
                      {f}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            {/* Pro */}
            <Card className={`border-cyan-500/30 bg-card/50 relative overflow-hidden ${isPro ? "ring-1 ring-cyan-500/50" : ""}`}>
              <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/5 rounded-full -translate-y-1/2 translate-x-1/2" />
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Crown className="size-4 text-cyan-400" /> Pro
                  </CardTitle>
                  {isPro && <span className="text-xs bg-cyan-500/20 text-cyan-400 px-2 py-0.5 rounded-full font-medium">Active</span>}
                </div>
                <div className="text-3xl font-bold mt-1 text-cyan-400">$29 <span className="text-base font-normal text-muted-foreground">/ month</span></div>
              </CardHeader>
              <CardContent className="space-y-4">
                <ul className="space-y-2">
                  {PRO_FEATURES.map(f => (
                    <li key={f} className="flex items-center gap-2 text-sm">
                      <Check className="size-3.5 text-cyan-400 shrink-0" />
                      {f}
                    </li>
                  ))}
                </ul>
                {isPro ? (
                  <Button
                    variant="outline"
                    className="w-full border-slate-700 gap-2"
                    onClick={handlePortal}
                    disabled={portalLoading}
                  >
                    <ExternalLink className="size-3.5" />
                    {portalLoading ? "Opening portal…" : "Manage subscription"}
                  </Button>
                ) : (
                  <Button
                    className="w-full bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold gap-2 shadow-[0_0_20px_rgba(6,182,212,0.3)]"
                    onClick={handleUpgrade}
                    disabled={checkoutLoading}
                  >
                    <Zap className="size-3.5" />
                    {checkoutLoading ? "Redirecting…" : "Upgrade to Pro — $29/mo"}
                  </Button>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Test card hint */}
        {!isPro && (
          <div className="text-xs text-muted-foreground/60 text-center font-mono">
            Test card: 4242 4242 4242 4242 · any future date · any CVC
          </div>
        )}
      </div>
    </div>
  );
}
