"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Loader2, Trash2 } from "lucide-react";
import { AppConfig } from "@/types/config";

interface MemorySettingsProps {
  config: AppConfig;
  onSave: (config: Partial<AppConfig>) => Promise<void>;
  isSaving: boolean;
}

export function MemorySettings({
  config,
  onSave,
  isSaving,
}: MemorySettingsProps) {
  const [memory, setMemory] = useState(config.memory);
  const [isClearing, setIsClearing] = useState(false);

  useEffect(() => {
    setMemory(config.memory);
  }, [config.memory]);

  const handleSave = () => {
    onSave({ memory });
  };

  const handleClearMemory = async () => {
    if (
      !confirm(
        "Are you sure you want to clear all memory? This will delete all conversation history and learned preferences."
      )
    ) {
      return;
    }

    setIsClearing(true);
    try {
      await fetch("/api/memory/clear", { method: "POST" });
    } catch (error) {
      console.error("Failed to clear memory:", error);
    } finally {
      setIsClearing(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Memory Settings</CardTitle>
        <CardDescription>
          Configure how the assistant remembers information across conversations
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <Label htmlFor="memory-enabled">Enable Memory</Label>
            <p className="text-sm text-muted-foreground">
              Remember information across conversations
            </p>
          </div>
          <Switch
            id="memory-enabled"
            checked={memory.enabled}
            onCheckedChange={(checked) =>
              setMemory({ ...memory, enabled: checked })
            }
          />
        </div>

        <div className="flex items-center justify-between">
          <div>
            <Label htmlFor="auto-summarize">Auto-Summarize</Label>
            <p className="text-sm text-muted-foreground">
              Automatically summarize long conversations
            </p>
          </div>
          <Switch
            id="auto-summarize"
            checked={memory.autoSummarize}
            onCheckedChange={(checked) =>
              setMemory({ ...memory, autoSummarize: checked })
            }
            disabled={!memory.enabled}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="retention-days">Retention Period (days)</Label>
            <Input
              id="retention-days"
              type="number"
              min="1"
              max="365"
              value={memory.retentionDays}
              onChange={(e) =>
                setMemory({
                  ...memory,
                  retentionDays: parseInt(e.target.value) || 30,
                })
              }
              disabled={!memory.enabled}
            />
            <p className="text-xs text-muted-foreground">
              How long to keep memories
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="max-conversation">Max Messages per Chat</Label>
            <Input
              id="max-conversation"
              type="number"
              min="10"
              max="200"
              value={memory.maxConversationLength}
              onChange={(e) =>
                setMemory({
                  ...memory,
                  maxConversationLength: parseInt(e.target.value) || 50,
                })
              }
              disabled={!memory.enabled}
            />
            <p className="text-xs text-muted-foreground">
              Before auto-summarization
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between pt-4 border-t">
          <div>
            <Label className="text-destructive">Clear All Memory</Label>
            <p className="text-sm text-muted-foreground">
              Delete all stored conversations and preferences
            </p>
          </div>
          <Button
            variant="destructive"
            size="sm"
            onClick={handleClearMemory}
            disabled={isClearing}
          >
            {isClearing ? (
              <Loader2 className="w-4 h-4 animate-spin mr-2" />
            ) : (
              <Trash2 className="w-4 h-4 mr-2" />
            )}
            Clear Memory
          </Button>
        </div>

        <Button onClick={handleSave} disabled={isSaving}>
          {isSaving ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            "Save Memory Settings"
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
