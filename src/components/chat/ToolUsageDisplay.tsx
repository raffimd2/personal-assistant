"use client";

import { ToolUsage } from "@/types";
import { cn } from "@/lib/utils";
import {
  Mail,
  Calendar,
  FileText,
  Search,
  CheckCircle,
  Loader2,
  AlertCircle,
  Wrench,
} from "lucide-react";

interface ToolUsageDisplayProps {
  tools: ToolUsage[];
}

const toolIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  gmail: Mail,
  sendEmail: Mail,
  readEmail: Mail,
  calendar: Calendar,
  createEvent: Calendar,
  listEvents: Calendar,
  drive: FileText,
  searchDocuments: FileText,
  search: Search,
};

const statusIcons = {
  pending: Loader2,
  running: Loader2,
  completed: CheckCircle,
  error: AlertCircle,
};

export function ToolUsageDisplay({ tools }: ToolUsageDisplayProps) {
  if (!tools || tools.length === 0) return null;

  return (
    <div className="mt-2 space-y-1">
      {tools.map((tool, index) => {
        const Icon = toolIcons[tool.name] || Wrench;
        const StatusIcon = statusIcons[tool.status];

        return (
          <div
            key={`${tool.name}-${index}`}
            className={cn(
              "flex items-center gap-2 text-xs px-3 py-1.5 rounded-lg",
              "bg-muted/50 border border-border/50"
            )}
          >
            <Icon className="w-3.5 h-3.5 text-muted-foreground" />
            <span className="text-muted-foreground capitalize">
              {tool.name.replace(/([A-Z])/g, " $1").trim()}
            </span>
            <StatusIcon
              className={cn(
                "w-3.5 h-3.5 ml-auto",
                tool.status === "completed" && "text-green-500",
                tool.status === "error" && "text-destructive",
                (tool.status === "pending" || tool.status === "running") &&
                  "text-muted-foreground animate-spin"
              )}
            />
          </div>
        );
      })}
    </div>
  );
}
