"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { getAuthToken, API_ENDPOINTS } from "@/lib/api-client";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Mail, FileText, Calendar, CheckCircle, Loader2, ExternalLink } from "lucide-react";
import { AppConfig, McpServerConfig } from "@/types/config";
import { cn } from "@/lib/utils";

interface McpServerSettingsProps {
  config: AppConfig;
  onSave: (config: Partial<AppConfig>) => Promise<void>;
  isSaving: boolean;
}

type McpServerKey = "gmail" | "gdrive" | "gcalendar";

const servers: {
  key: McpServerKey;
  name: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    key: "gmail",
    name: "Gmail",
    description: "Send and read emails",
    icon: Mail,
  },
  {
    key: "gdrive",
    name: "Google Drive",
    description: "Search and access documents",
    icon: FileText,
  },
  {
    key: "gcalendar",
    name: "Google Calendar",
    description: "Manage calendar events",
    icon: Calendar,
  },
];

export function McpServerSettings({
  config,
  onSave,
  isSaving,
}: McpServerSettingsProps) {
  const [mcpServers, setMcpServers] = useState(config.mcpServers);
  const [isConnecting, setIsConnecting] = useState<McpServerKey | null>(null);

  // Sync local state when config prop changes (after async load)
  useEffect(() => {
    setMcpServers(config.mcpServers);
  }, [config.mcpServers]);

  const handleToggle = (key: McpServerKey, enabled: boolean) => {
    setMcpServers({
      ...mcpServers,
      [key]: { ...mcpServers[key], enabled },
    });
  };

  const handleConnect = async (key: McpServerKey) => {
    setIsConnecting(key);
    try {
      const token = await getAuthToken();
      if (!token) {
        console.error("Not authenticated");
        return;
      }

      // Get scopes with fallback to defaults
      const defaultScopes: Record<McpServerKey, string[]> = {
        gmail: [
          "https://www.googleapis.com/auth/gmail.send",
          "https://www.googleapis.com/auth/gmail.readonly",
        ],
        gdrive: [
          "https://www.googleapis.com/auth/drive.readonly",
          "https://www.googleapis.com/auth/drive.file",
        ],
        gcalendar: [
          "https://www.googleapis.com/auth/calendar.readonly",
          "https://www.googleapis.com/auth/calendar.events",
        ],
      };
      const scopes = (mcpServers[key]?.scopes || defaultScopes[key]).join(" ");
      const baseUrl = API_ENDPOINTS.getBaseUrl();
      const authEndpoint = `${baseUrl}/googleAuth?service=${key}&scopes=${encodeURIComponent(scopes)}`;

      // Make authenticated request to get the OAuth URL
      const response = await fetch(authEndpoint, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const error = await response.json();
        console.error("Failed to initiate OAuth:", error);
        return;
      }

      const { authUrl } = await response.json();
      // Redirect to Google OAuth
      window.location.href = authUrl;
    } catch (error) {
      console.error("Failed to connect:", error);
    } finally {
      setIsConnecting(null);
    }
  };

  const handleDisconnect = async (key: McpServerKey) => {
    setMcpServers({
      ...mcpServers,
      [key]: {
        ...mcpServers[key],
        authenticated: false,
        accessToken: undefined,
        refreshToken: undefined,
      },
    });

    await onSave({
      mcpServers: {
        ...mcpServers,
        [key]: {
          ...mcpServers[key],
          authenticated: false,
          accessToken: undefined,
          refreshToken: undefined,
        },
      },
    });
  };

  const handleSave = () => {
    onSave({ mcpServers });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Integrations</CardTitle>
        <CardDescription>
          Connect your Google services to enable email, calendar, and document access
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {servers.map((server) => {
          const serverConfig = mcpServers[server.key];
          const Icon = server.icon;

          return (
            <div
              key={server.key}
              className={cn(
                "flex items-center justify-between p-4 rounded-lg border",
                serverConfig.enabled ? "bg-accent/50" : "bg-muted/30"
              )}
            >
              <div className="flex items-center gap-4">
                <div
                  className={cn(
                    "w-10 h-10 rounded-lg flex items-center justify-center",
                    serverConfig.enabled
                      ? "bg-primary/10 text-primary"
                      : "bg-muted text-muted-foreground"
                  )}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-medium">{server.name}</h3>
                    {serverConfig.authenticated && (
                      <CheckCircle className="w-4 h-4 text-green-500" />
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {server.description}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                {serverConfig.enabled && !serverConfig.authenticated && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleConnect(server.key)}
                    disabled={isConnecting === server.key}
                  >
                    {isConnecting === server.key ? (
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    ) : (
                      <ExternalLink className="w-4 h-4 mr-2" />
                    )}
                    Connect
                  </Button>
                )}
                {serverConfig.authenticated && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDisconnect(server.key)}
                  >
                    Disconnect
                  </Button>
                )}
                <Switch
                  checked={serverConfig.enabled}
                  onCheckedChange={(checked) =>
                    handleToggle(server.key, checked)
                  }
                />
              </div>
            </div>
          );
        })}

        <div className="pt-4">
          <Button onClick={handleSave} disabled={isSaving}>
            {isSaving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              "Save Integration Settings"
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
