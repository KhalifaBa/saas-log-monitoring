import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/ThemeProvider";
import { AppLayout } from "@/components/layout/AppLayout";
import NotFound from "@/pages/not-found";
import { useEffect } from "react";
import { ClerkProvider, SignIn, SignUp, useUser, useClerk } from "@clerk/react";
import { dark } from "@clerk/themes";

import Landing from "@/pages/Landing";
import Dashboard from "@/pages/Dashboard";
import LogStream from "@/pages/LogStream";
import Services from "@/pages/Services";
import ServiceDetail from "@/pages/ServiceDetail";
import Demo from "@/pages/Demo";
import Settings from "@/pages/Settings";

const queryClient = new QueryClient();

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

const clerkAppearance = {
  baseTheme: dark,
  variables: {
    colorPrimary: "#06b6d4",
    colorForeground: "#e2e8f0",
    colorMutedForeground: "#94a3b8",
    colorDanger: "#ef4444",
    colorBackground: "#0f172a",
    colorInput: "#1e293b",
    colorInputForeground: "#e2e8f0",
    colorNeutral: "#334155",
    fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
    borderRadius: "0.5rem"
  },
  elements: {
    rootBox: "w-full flex justify-center",
    cardBox: "bg-slate-900 rounded-xl w-[440px] max-w-full overflow-hidden border border-slate-700",
    card: "!shadow-none !border-0 !bg-transparent !rounded-none",
    footer: "!shadow-none !border-0 !bg-transparent !rounded-none",
    headerTitle: "text-slate-100 font-mono",
    headerSubtitle: "text-slate-400 font-mono",
    socialButtonsBlockButtonText: "text-slate-200",
    formFieldLabel: "text-slate-300 font-mono text-xs",
    footerActionLink: "text-cyan-400",
    footerActionText: "text-slate-400",
    dividerText: "text-slate-500",
    identityPreviewEditButton: "text-cyan-400",
    formFieldSuccessText: "text-emerald-400",
    alertText: "text-red-400",
    logoBox: "flex items-center justify-center py-2",
    logoImage: "h-8 w-8",
    socialButtonsBlockButton: "border-slate-700 bg-slate-800",
    formButtonPrimary: "bg-cyan-500 text-slate-900 font-mono font-semibold",
    formFieldInput: "bg-slate-800 border-slate-700 text-slate-100 font-mono",
    footerAction: "bg-slate-900",
    dividerLine: "bg-slate-700",
    alert: "border-red-900 bg-red-950",
    otpCodeFieldInput: "border-slate-600 bg-slate-800 text-slate-100",
    formFieldRow: "gap-3",
    main: "gap-4"
  }
};

const localizationProps = {
  signIn: {
    start: {
      title: "Welcome back",
      subtitle: "Sign in to your LOG_MONITOR account"
    }
  },
  signUp: {
    start: {
      title: "Get started",
      subtitle: "Create your LOG_MONITOR account"
    }
  }
};

function ClerkQueryClientCacheInvalidator() {
  const clerk = useClerk();
  const queryClient = useQueryClient();

  useEffect(() => {
    const unsubscribe = clerk.addListener((e) => {
      queryClient.clear();
    });
    return () => unsubscribe();
  }, [clerk, queryClient]);

  return null;
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isLoaded, isSignedIn } = useUser();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (isLoaded && !isSignedIn) {
      setLocation("/");
    }
  }, [isLoaded, isSignedIn, setLocation]);

  if (!isLoaded || !isSignedIn) {
    return null;
  }

  return <>{children}</>;
}

function MainRouter() {
  const { isLoaded, isSignedIn } = useUser();
  const [, setLocation] = useLocation();

  return (
    <Switch>
      <Route path="/">
        {isLoaded && isSignedIn ? (
          <ProtectedRoute>
            <AppLayout><Dashboard /></AppLayout>
          </ProtectedRoute>
        ) : (
          <Landing />
        )}
      </Route>
      <Route path="/sign-in/*?">
        <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
          <SignIn routing="path" path={basePath + "/sign-in"} signUpUrl={basePath + "/sign-up"} forceRedirectUrl={basePath + "/dashboard"} />
        </div>
      </Route>
      <Route path="/sign-up/*?">
        <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
          <SignUp routing="path" path={basePath + "/sign-up"} signInUrl={basePath + "/sign-in"} forceRedirectUrl={basePath + "/dashboard"} />
        </div>
      </Route>
      <Route path="/dashboard">
        <ProtectedRoute>
          <AppLayout>
            <Dashboard />
          </AppLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/logs">
        <ProtectedRoute>
          <AppLayout>
            <LogStream />
          </AppLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/services">
        <ProtectedRoute>
          <AppLayout>
            <Services />
          </AppLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/services/:id">
        <ProtectedRoute>
          <AppLayout>
            <ServiceDetail />
          </AppLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/settings">
        <ProtectedRoute>
          <AppLayout>
            <Settings />
          </AppLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/demo">
        <Demo />
      </Route>
      <Route>
        <NotFound />
      </Route>
    </Switch>
  );
}

function App() {
  return (
    <ThemeProvider defaultTheme="dark" storageKey="log-monitor-theme">
      <ClerkProvider
        publishableKey={import.meta.env.VITE_CLERK_PUBLISHABLE_KEY || ""}
        appearance={clerkAppearance}
        localization={localizationProps}
      >
        <QueryClientProvider client={queryClient}>
          <ClerkQueryClientCacheInvalidator />
          <TooltipProvider>
            <WouterRouter base={basePath}>
              <MainRouter />
            </WouterRouter>
            <Toaster />
          </TooltipProvider>
        </QueryClientProvider>
      </ClerkProvider>
    </ThemeProvider>
  );
}

export default App;