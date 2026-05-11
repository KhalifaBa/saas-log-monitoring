import { Badge } from "@/components/ui/badge";

type LogLevel = "error" | "warn" | "info" | "debug";

export function LevelBadge({ level, className }: { level: LogLevel | string, className?: string }) {
  let variant: "default" | "destructive" | "secondary" | "outline" = "default";
  let colorClass = "";
  
  switch (level.toLowerCase()) {
    case "error":
      variant = "destructive";
      colorClass = "bg-red-500/10 text-red-500 hover:bg-red-500/20 border-red-500/20 shadow-[0_0_10px_rgba(239,68,68,0.15)]";
      break;
    case "warn":
      variant = "outline";
      colorClass = "bg-amber-500/10 text-amber-500 hover:bg-amber-500/20 border-amber-500/20";
      break;
    case "info":
      variant = "outline";
      colorClass = "bg-blue-500/10 text-blue-500 hover:bg-blue-500/20 border-blue-500/20";
      break;
    case "debug":
      variant = "secondary";
      colorClass = "bg-gray-500/10 text-gray-400 hover:bg-gray-500/20 border-gray-500/20";
      break;
  }

  return (
    <Badge variant={variant} className={`font-mono uppercase text-[10px] px-1.5 py-0 h-5 items-center justify-center w-14 ${colorClass} ${className || ""}`}>
      {level}
    </Badge>
  );
}