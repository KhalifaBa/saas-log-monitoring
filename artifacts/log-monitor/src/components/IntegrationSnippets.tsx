import { useState } from "react";
import { Copy, Check, Code2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";

interface IntegrationSnippetsProps {
  serviceId: number;
  apiKey: string;
  serviceName: string;
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button
      onClick={handleCopy}
      data-testid="button-copy-snippet"
      className="absolute top-3 right-3 p-1.5 rounded-md bg-slate-700/60 hover:bg-slate-600 transition-colors text-slate-300"
    >
      {copied ? <Check className="size-3.5 text-emerald-400" /> : <Copy className="size-3.5" />}
    </button>
  );
}

function CodeBlock({ code }: { code: string }) {
  return (
    <div className="relative">
      <ScrollArea className="rounded-lg border border-slate-700 bg-slate-900">
        <pre className="p-4 pr-12 font-mono text-xs leading-relaxed text-slate-300 whitespace-pre overflow-x-auto max-h-72">
          <code>{code}</code>
        </pre>
      </ScrollArea>
      <CopyButton text={code} />
    </div>
  );
}

export function IntegrationSnippets({ serviceId, apiKey, serviceName }: IntegrationSnippetsProps) {
  const baseUrl = typeof window !== "undefined"
    ? `${window.location.protocol}//${window.location.host}`
    : "https://your-domain.com";

  const ingestUrl = `${baseUrl}/api/logs/ingest`;

  const curlSnippet = `curl -X POST ${ingestUrl} \\
  -H "Content-Type: application/json" \\
  -H "X-API-Key: ${apiKey}" \\
  -d '{
    "serviceId": ${serviceId},
    "level": "error",
    "message": "Something went wrong",
    "metadata": { "userId": 42, "path": "/checkout" }
  }'`;

  const nodeSnippet = `// npm install axios
const axios = require("axios");

const LOG_MONITOR_API_KEY = "${apiKey}";
const SERVICE_ID = ${serviceId};

async function log(level, message, metadata = {}) {
  await axios.post("${ingestUrl}", {
    serviceId: SERVICE_ID,
    level,   // "error" | "warn" | "info" | "debug"
    message,
    metadata,
  }, {
    headers: {
      "Content-Type": "application/json",
      "X-API-Key": LOG_MONITOR_API_KEY,
    },
  });
}

// Usage
log("error", "Payment failed", { orderId: "ORD-9981", amount: 49.99 });
log("info",  "User signed in", { userId: 1234 });`;

  const pythonSnippet = `# pip install requests
import requests

LOG_MONITOR_API_KEY = "${apiKey}"
SERVICE_ID = ${serviceId}
INGEST_URL = "${ingestUrl}"

def log(level, message, metadata=None):
    """Send a log entry to LOG_MONITOR."""
    requests.post(
        INGEST_URL,
        json={
            "serviceId": SERVICE_ID,
            "level": level,   # "error" | "warn" | "info" | "debug"
            "message": message,
            "metadata": metadata or {},
        },
        headers={
            "Content-Type": "application/json",
            "X-API-Key": LOG_MONITOR_API_KEY,
        },
        timeout=5,
    )

# Usage
log("error", "Database timeout", {"query": "SELECT * FROM orders"})
log("info",  "Job completed",    {"job_id": "cron-42", "duration_ms": 320})`;

  const goSnippet = `package main

import (
	"bytes"
	"encoding/json"
	"net/http"
)

const (
	apiKey    = "${apiKey}"
	serviceID = ${serviceId}
	ingestURL = "${ingestUrl}"
)

type LogEntry struct {
	ServiceID int            \`json:"serviceId"\`
	Level     string         \`json:"level"\`
	Message   string         \`json:"message"\`
	Metadata  map[string]any \`json:"metadata,omitempty"\`
}

func sendLog(level, message string, metadata map[string]any) error {
	entry := LogEntry{
		ServiceID: serviceID,
		Level:     level,
		Message:   message,
		Metadata:  metadata,
	}
	body, _ := json.Marshal(entry)
	req, _ := http.NewRequest("POST", ingestURL, bytes.NewBuffer(body))
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("X-API-Key", apiKey)
	_, err := http.DefaultClient.Do(req)
	return err
}

// Usage
func main() {
	sendLog("error", "Cache miss — fallback to DB", map[string]any{"key": "user:42"})
	sendLog("info",  "Worker started",              map[string]any{"pid": 1337})
}`;

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="gap-2 border-slate-700 hover:border-cyan-500/50 hover:text-cyan-400"
          data-testid="button-open-integration"
        >
          <Code2 className="size-4" />
          Connect
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl bg-slate-900 border-slate-700">
        <DialogHeader>
          <DialogTitle className="font-mono text-base">
            Connect <span className="text-cyan-400">{serviceName}</span>
          </DialogTitle>
          <p className="text-sm text-slate-400 mt-1">
            Copy a snippet and paste it into your app. Logs appear in the stream within seconds.
          </p>
        </DialogHeader>

        <div className="mt-2">
          <div className="mb-4 p-3 rounded-lg bg-slate-800/60 border border-slate-700/50 text-xs font-mono flex items-center gap-3">
            <span className="text-slate-400">API Key</span>
            <span className="flex-1 text-cyan-400 truncate">{apiKey}</span>
            <CopyButton text={apiKey} />
          </div>

          <Tabs defaultValue="curl">
            <TabsList className="bg-slate-800 border border-slate-700 mb-4">
              <TabsTrigger value="curl" className="font-mono text-xs data-[state=active]:bg-slate-700">cURL</TabsTrigger>
              <TabsTrigger value="node" className="font-mono text-xs data-[state=active]:bg-slate-700">Node.js</TabsTrigger>
              <TabsTrigger value="python" className="font-mono text-xs data-[state=active]:bg-slate-700">Python</TabsTrigger>
              <TabsTrigger value="go" className="font-mono text-xs data-[state=active]:bg-slate-700">Go</TabsTrigger>
            </TabsList>
            <TabsContent value="curl"><CodeBlock code={curlSnippet} /></TabsContent>
            <TabsContent value="node"><CodeBlock code={nodeSnippet} /></TabsContent>
            <TabsContent value="python"><CodeBlock code={pythonSnippet} /></TabsContent>
            <TabsContent value="go"><CodeBlock code={goSnippet} /></TabsContent>
          </Tabs>

          <p className="text-xs text-slate-500 mt-3">
            Send logs to <span className="font-mono text-slate-400">{ingestUrl}</span> with the JSON body above.
            Supported levels: <span className="font-mono">error · warn · info · debug</span>
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
