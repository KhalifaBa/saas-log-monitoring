import { useQuery } from "@tanstack/react-query";

export interface SubscriptionStatus {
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

export function useSubscriptionStatus() {
  return useQuery<SubscriptionStatus>({
    queryKey: ["subscription-status"],
    queryFn: async () => {
      const res = await fetch("/api/subscription/status");
      if (!res.ok) throw new Error("Failed to fetch subscription status");
      return res.json();
    },
    staleTime: 60_000,
    retry: false,
  });
}

export function usePlanLimits() {
  const { data, isLoading } = useSubscriptionStatus();
  const isPro = data?.plan === "pro";
  const serviceCount = data?.usage.serviceCount ?? 0;
  const serviceLimit = isPro ? null : 3;
  const logsThisMonth = data?.usage.logsThisMonth ?? 0;
  const logLimit = isPro ? null : 50_000;

  const serviceUsagePct = serviceLimit ? Math.min(100, Math.round((serviceCount / serviceLimit) * 100)) : 0;
  const logUsagePct = logLimit ? Math.min(100, Math.round((logsThisMonth / logLimit) * 100)) : 0;

  return {
    isLoading,
    isPro,
    plan: data?.plan ?? "starter",
    serviceCount,
    serviceLimit,
    serviceAtLimit: !isPro && serviceCount >= 3,
    serviceNearLimit: !isPro && serviceCount === 2,
    serviceUsagePct,
    logsThisMonth,
    logLimit,
    logAtLimit: !isPro && logsThisMonth >= 50_000,
    logNearLimit: !isPro && logsThisMonth >= 40_000,
    logUsagePct,
  };
}
