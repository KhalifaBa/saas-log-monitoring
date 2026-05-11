import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Activity, Terminal, ArrowRight, Zap, Shield, LineChart } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

export default function Landing() {
  const scrollToFeatures = () => {
    document.getElementById("features")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50 font-sans selection:bg-cyan-500/30">
      {/* Nav */}
      <header className="fixed top-0 w-full border-b border-slate-800/50 bg-slate-950/80 backdrop-blur-md z-50">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="size-8 bg-cyan-500 rounded-md flex items-center justify-center shadow-[0_0_15px_rgba(6,182,212,0.5)]">
              <Activity className="size-5 text-slate-950" />
            </div>
            <span className="font-bold text-lg tracking-tight font-mono">LOG_MONITOR</span>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/demo">
              <Button variant="ghost" className="text-slate-300 hover:text-white hover:bg-slate-800 font-mono text-sm" data-testid="button-try-demo-nav">
                Try Demo
              </Button>
            </Link>
            <Link href="/sign-in">
              <Button variant="ghost" className="text-slate-300 hover:text-white hover:bg-slate-800">
                Sign In
              </Button>
            </Link>
            <Link href="/sign-up">
              <Button className="bg-cyan-500 text-slate-950 hover:bg-cyan-400 font-semibold shadow-[0_0_15px_rgba(6,182,212,0.3)]">
                Get Started
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="pt-40 pb-20 px-4 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-cyan-900/20 via-slate-950 to-slate-950"></div>
        <div className="container mx-auto max-w-5xl relative z-10">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="max-w-2xl">
              <h1 className="text-5xl md:text-6xl font-bold tracking-tight mb-6 leading-tight">
                Ship with confidence. <br/>
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500">
                  Monitor everything.
                </span>
              </h1>
              <p className="text-lg text-slate-400 mb-8 leading-relaxed">
                Real-time log aggregation, intelligent error tracking, and unified monitoring for modern distributed systems. Keep your services healthy and your engineers happy.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <Link href="/sign-up">
                  <Button size="lg" className="bg-cyan-500 text-slate-950 hover:bg-cyan-400 font-semibold h-12 px-8 w-full sm:w-auto shadow-[0_0_20px_rgba(6,182,212,0.4)] text-base">
                    Start for free <ArrowRight className="ml-2 size-4" />
                  </Button>
                </Link>
                <Link href="/demo">
                  <Button size="lg" variant="outline" className="border-cyan-500/40 text-cyan-400 hover:bg-cyan-500/10 h-12 px-8 w-full sm:w-auto text-base font-mono" data-testid="button-try-demo-hero">
                    Try Demo
                  </Button>
                </Link>
                <Button size="lg" variant="outline" onClick={scrollToFeatures} className="border-slate-700 text-slate-300 hover:bg-slate-800 h-12 px-8 w-full sm:w-auto text-base">
                  See how it works
                </Button>
              </div>
            </div>
            
            <div className="relative group">
              <div className="absolute -inset-1 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-xl blur opacity-25 group-hover:opacity-40 transition duration-1000"></div>
              <div className="relative rounded-xl bg-slate-900 border border-slate-800 p-6 shadow-2xl">
                <div className="flex items-center gap-2 mb-4 border-b border-slate-800 pb-4">
                  <div className="size-3 rounded-full bg-red-500"></div>
                  <div className="size-3 rounded-full bg-yellow-500"></div>
                  <div className="size-3 rounded-full bg-green-500"></div>
                  <span className="ml-2 text-xs font-mono text-slate-500">ingest.sh</span>
                </div>
                <pre className="font-mono text-sm leading-relaxed overflow-x-auto text-slate-300">
                  <code><span className="text-cyan-400">curl</span> -X POST https://api.logmonitor.dev/v1/logs \
  -H <span className="text-green-400">"Authorization: Bearer lm_live_sk_8f9..."</span> \
  -H <span className="text-green-400">"Content-Type: application/json"</span> \
  -d <span className="text-yellow-300">'{'{'}
    "level": "error",
    "message": "Database connection timeout",
    "service": "api-gateway",
    "metadata": {'{'} "latency_ms": 5005 {'}'}
  {'}'}'</span></code>
                </pre>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-24 bg-slate-950 border-t border-slate-900">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold tracking-tight mb-4">Built for modern engineering</h2>
            <p className="text-slate-400 max-w-2xl mx-auto">Everything you need to monitor applications, troubleshoot issues, and maintain high availability.</p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 hover:border-slate-700 transition-colors">
              <div className="size-12 bg-slate-800 rounded-lg flex items-center justify-center mb-6 text-cyan-400">
                <Zap className="size-6" />
              </div>
              <h3 className="text-xl font-semibold mb-3">Real-time streaming</h3>
              <p className="text-slate-400 leading-relaxed">
                Watch your logs stream in real-time via WebSocket. Filter by service, severity, or search text instantly without refreshing.
              </p>
            </div>
            
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 hover:border-slate-700 transition-colors">
              <div className="size-12 bg-slate-800 rounded-lg flex items-center justify-center mb-6 text-blue-400">
                <Shield className="size-6" />
              </div>
              <h3 className="text-xl font-semibold mb-3">Multi-service support</h3>
              <p className="text-slate-400 leading-relaxed">
                Isolate logs per service using dedicated API keys. Keep production, staging, and development environments separated and secure.
              </p>
            </div>
            
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 hover:border-slate-700 transition-colors">
              <div className="size-12 bg-slate-800 rounded-lg flex items-center justify-center mb-6 text-purple-400">
                <LineChart className="size-6" />
              </div>
              <h3 className="text-xl font-semibold mb-3">Error intelligence</h3>
              <p className="text-slate-400 leading-relaxed">
                Track error rates, visualize log volume over time, and spot anomalies with our live dashboard and metrics aggregation.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="py-24 bg-slate-900/50 border-t border-slate-900">
        <div className="container mx-auto px-4 max-w-5xl">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold tracking-tight mb-4">Simple, transparent pricing</h2>
            <p className="text-slate-400">Start for free, upgrade when you need to scale.</p>
          </div>
          
          <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-8">
              <h3 className="text-2xl font-bold mb-2">Starter</h3>
              <div className="text-4xl font-bold mb-6">$0<span className="text-lg text-slate-500 font-normal">/mo</span></div>
              <ul className="space-y-4 mb-8 text-slate-300">
                <li className="flex items-center gap-3"><Zap className="size-4 text-cyan-500" /> Up to 3 services</li>
                <li className="flex items-center gap-3"><Zap className="size-4 text-cyan-500" /> 7-day log retention</li>
                <li className="flex items-center gap-3"><Zap className="size-4 text-cyan-500" /> Real-time streaming</li>
                <li className="flex items-center gap-3"><Zap className="size-4 text-cyan-500" /> Community support</li>
              </ul>
              <Link href="/sign-up">
                <Button className="w-full bg-slate-800 hover:bg-slate-700 text-white h-12">Get Started</Button>
              </Link>
            </div>
            
            <div className="bg-slate-900 border-2 border-cyan-500 rounded-xl p-8 relative shadow-[0_0_30px_rgba(6,182,212,0.15)]">
              <div className="absolute top-0 right-8 -translate-y-1/2 bg-cyan-500 text-slate-950 font-bold px-3 py-1 rounded-full text-xs">POPULAR</div>
              <h3 className="text-2xl font-bold mb-2">Pro</h3>
              <div className="text-4xl font-bold mb-6">$29<span className="text-lg text-slate-500 font-normal">/mo</span></div>
              <ul className="space-y-4 mb-8 text-slate-300">
                <li className="flex items-center gap-3"><Zap className="size-4 text-cyan-500" /> Unlimited services</li>
                <li className="flex items-center gap-3"><Zap className="size-4 text-cyan-500" /> 90-day log retention</li>
                <li className="flex items-center gap-3"><Zap className="size-4 text-cyan-500" /> Advanced analytics</li>
                <li className="flex items-center gap-3"><Zap className="size-4 text-cyan-500" /> Priority support</li>
              </ul>
              <Link href="/sign-up">
                <Button className="w-full bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold h-12">Start 14-day trial</Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-24 bg-slate-950 border-t border-slate-900">
        <div className="container mx-auto px-4 max-w-3xl">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold tracking-tight mb-4">Frequently asked questions</h2>
          </div>
          
          <Accordion type="single" collapsible className="w-full">
            <AccordionItem value="item-1" className="border-slate-800">
              <AccordionTrigger className="text-lg hover:text-cyan-400">How do I ingest logs?</AccordionTrigger>
              <AccordionContent className="text-slate-400 text-base leading-relaxed">
                It's a simple HTTP request. Just POST to <code>/api/logs/ingest</code> with your service API key in the Authorization header. We support JSON payloads compatible with standard logging frameworks.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="item-2" className="border-slate-800">
              <AccordionTrigger className="text-lg hover:text-cyan-400">Is my data isolated?</AccordionTrigger>
              <AccordionContent className="text-slate-400 text-base leading-relaxed">
                Yes. Each account has fully isolated services and logs. API keys are service-specific, ensuring that compromised keys cannot affect other parts of your infrastructure.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="item-3" className="border-slate-800">
              <AccordionTrigger className="text-lg hover:text-cyan-400">Do you support WebSocket streaming?</AccordionTrigger>
              <AccordionContent className="text-slate-400 text-base leading-relaxed">
                Yes, our dashboard connects to <code>/api/ws</code> to receive real-time pushes of new logs as they arrive. This powers the live streaming feature in the Log Stream view.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="item-4" className="border-slate-800">
              <AccordionTrigger className="text-lg hover:text-cyan-400">Can I self-host?</AccordionTrigger>
              <AccordionContent className="text-slate-400 text-base leading-relaxed">
                Yes! The source code is available on GitHub and we provide a Docker image for easy self-hosting. You can run LOG_MONITOR entirely within your own infrastructure.
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 py-12">
        <div className="container mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2">
            <div className="size-6 bg-cyan-500 rounded flex items-center justify-center opacity-80">
              <Activity className="size-3 text-slate-950" />
            </div>
            <span className="font-bold text-sm tracking-tight font-mono text-slate-300">LOG_MONITOR</span>
          </div>
          <div className="text-sm text-slate-500">
            &copy; {new Date().getFullYear()} Log Monitor Inc. All rights reserved.
          </div>
          <div className="flex gap-6 text-sm text-slate-400">
            <Link href="/sign-in" className="hover:text-cyan-400 transition-colors">Sign In</Link>
            <Link href="/sign-up" className="hover:text-cyan-400 transition-colors">Sign Up</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}