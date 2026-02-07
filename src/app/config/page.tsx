"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ApiKeySettings } from "@/components/config/ApiKeySettings";
import { ModelSettings } from "@/components/config/ModelSettings";
import { McpServerSettings } from "@/components/config/McpServerSettings";
import { MemorySettings } from "@/components/config/MemorySettings";
import { ConfigHeader } from "@/components/config/ConfigHeader";
import { AuthGuard } from "@/components/auth-guard";
import { useToast } from "@/hooks/use-toast";
import { AppConfig, DEFAULT_CONFIG } from "@/types/config";
import { apiCall, API_ENDPOINTS } from "@/lib/api-client";
import { Loader2 } from "lucide-react";

function ConfigContent() {
  const [config, setConfig] = useState<AppConfig>(DEFAULT_CONFIG);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("api");
  const { toast } = useToast();
  const searchParams = useSearchParams();

  // Handle OAuth callback results
  useEffect(() => {
    const success = searchParams.get("success");
    const error = searchParams.get("error");

    if (success) {
      const serviceName = success.replace("_connected", "").toUpperCase();
      toast({
        title: "Connected!",
        description: `${serviceName} has been successfully connected.`,
      });
      setActiveTab("mcp");
      window.history.replaceState({}, "", "/config");
      // Reload config to get updated auth status
      loadConfig();
    }

    if (error) {
      toast({
        title: "Connection Failed",
        description: `Failed to connect: ${error.replace(/_/g, " ")}`,
        variant: "destructive",
      });
      setActiveTab("mcp");
      window.history.replaceState({}, "", "/config");
    }
  }, [searchParams, toast]);

  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = async () => {
    setIsLoading(true);
    try {
      // Use authenticated API in production, local API in development
      const endpoint = API_ENDPOINTS.isProduction
        ? API_ENDPOINTS.config.get()
        : "/api/config";

      const data = API_ENDPOINTS.isProduction
        ? await apiCall<Partial<AppConfig>>(endpoint)
        : await fetch(endpoint).then((res) => res.json());

      setConfig({ ...DEFAULT_CONFIG, ...data });
    } catch (error) {
      console.error("Failed to load config:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const saveConfig = async (newConfig: Partial<AppConfig>) => {
    setIsSaving(true);
    try {
      const updatedConfig = { ...config, ...newConfig };
      const endpoint = API_ENDPOINTS.isProduction
        ? API_ENDPOINTS.config.save()
        : "/api/config";

      if (API_ENDPOINTS.isProduction) {
        await apiCall(endpoint, {
          method: "POST",
          body: JSON.stringify(updatedConfig),
        });
      } else {
        const response = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updatedConfig),
        });
        if (!response.ok) throw new Error("Failed to save");
      }

      setConfig(updatedConfig);
      toast({
        title: "Settings saved",
        description: "Your configuration has been updated.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to save settings. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <main className="container mx-auto px-4 py-6 max-w-4xl">
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          <span className="ml-2 text-muted-foreground">Loading configuration...</span>
        </div>
      </main>
    );
  }

  return (
    <main className="container mx-auto px-4 py-6 max-w-4xl">
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="api">API Keys</TabsTrigger>
          <TabsTrigger value="models">Models</TabsTrigger>
          <TabsTrigger value="mcp">Integrations</TabsTrigger>
          <TabsTrigger value="memory">Memory</TabsTrigger>
        </TabsList>

        <TabsContent value="api">
          <ApiKeySettings
            config={config}
            onSave={saveConfig}
            isSaving={isSaving}
          />
        </TabsContent>

        <TabsContent value="models">
          <ModelSettings
            config={config}
            onSave={saveConfig}
            isSaving={isSaving}
          />
        </TabsContent>

        <TabsContent value="mcp">
          <McpServerSettings
            config={config}
            onSave={saveConfig}
            isSaving={isSaving}
          />
        </TabsContent>

        <TabsContent value="memory">
          <MemorySettings
            config={config}
            onSave={saveConfig}
            isSaving={isSaving}
          />
        </TabsContent>
      </Tabs>
    </main>
  );
}

export default function ConfigPage() {
  return (
    <AuthGuard>
      <div className="min-h-screen bg-background">
        <ConfigHeader />
        <Suspense
          fallback={
            <main className="container mx-auto px-4 py-6 max-w-4xl">
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                <span className="ml-2 text-muted-foreground">Loading...</span>
              </div>
            </main>
          }
        >
          <ConfigContent />
        </Suspense>
      </div>
    </AuthGuard>
  );
}
