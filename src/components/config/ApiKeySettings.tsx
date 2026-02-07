"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Eye, EyeOff, Check, Loader2 } from "lucide-react";
import { AppConfig } from "@/types/config";

interface ApiKeySettingsProps {
  config: AppConfig;
  onSave: (config: Partial<AppConfig>) => Promise<void>;
  isSaving: boolean;
}

export function ApiKeySettings({
  config,
  onSave,
  isSaving,
}: ApiKeySettingsProps) {
  const [showApiKey, setShowApiKey] = useState(false);
  const [apiKey, setApiKey] = useState(config.anthropicApiKey);
  const [isTestingKey, setIsTestingKey] = useState(false);
  const [keyValid, setKeyValid] = useState<boolean | null>(null);

  // Sync local state when config prop changes (after async load)
  useEffect(() => {
    if (config.anthropicApiKey && config.anthropicApiKey !== apiKey) {
      setApiKey(config.anthropicApiKey);
    }
  }, [config.anthropicApiKey]);

  const testApiKey = async () => {
    if (!apiKey) return;
    setIsTestingKey(true);
    try {
      const response = await fetch("/api/test-key", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey }),
      });
      setKeyValid(response.ok);
    } catch {
      setKeyValid(false);
    } finally {
      setIsTestingKey(false);
    }
  };

  const handleSave = () => {
    onSave({ anthropicApiKey: apiKey });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>API Keys</CardTitle>
        <CardDescription>
          Configure your Anthropic API key to enable the assistant
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="anthropic-key">Anthropic API Key</Label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Input
                id="anthropic-key"
                type={showApiKey ? "text" : "password"}
                value={apiKey}
                onChange={(e) => {
                  setApiKey(e.target.value);
                  setKeyValid(null);
                }}
                placeholder="sk-ant-..."
                className="pr-10"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute right-0 top-0 h-full"
                onClick={() => setShowApiKey(!showApiKey)}
              >
                {showApiKey ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </Button>
            </div>
            <Button
              variant="outline"
              onClick={testApiKey}
              disabled={!apiKey || isTestingKey}
            >
              {isTestingKey ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : keyValid === true ? (
                <Check className="h-4 w-4 text-green-500" />
              ) : (
                "Test"
              )}
            </Button>
          </div>
          {keyValid === false && (
            <p className="text-sm text-destructive">
              Invalid API key. Please check and try again.
            </p>
          )}
          {keyValid === true && (
            <p className="text-sm text-green-600">API key is valid!</p>
          )}
          <p className="text-xs text-muted-foreground">
            Get your API key from{" "}
            <a
              href="https://console.anthropic.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline"
            >
              console.anthropic.com
            </a>
          </p>
        </div>

        <Button onClick={handleSave} disabled={isSaving}>
          {isSaving ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            "Save API Key"
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
