"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2 } from "lucide-react";
import { AppConfig, AVAILABLE_MODELS } from "@/types/config";

interface ModelSettingsProps {
  config: AppConfig;
  onSave: (config: Partial<AppConfig>) => Promise<void>;
  isSaving: boolean;
}

export function ModelSettings({ config, onSave, isSaving }: ModelSettingsProps) {
  const [models, setModels] = useState(config.models);

  useEffect(() => {
    setModels(config.models);
  }, [config.models]);

  const handleSave = () => {
    onSave({ models });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Model Settings</CardTitle>
        <CardDescription>
          Configure which Claude models to use for different tasks
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="reasoning-model">Reasoning Model</Label>
          <Select
            value={models.reasoningModel}
            onValueChange={(value) =>
              setModels({ ...models, reasoningModel: value })
            }
          >
            <SelectTrigger id="reasoning-model">
              <SelectValue placeholder="Select model" />
            </SelectTrigger>
            <SelectContent>
              {AVAILABLE_MODELS.reasoning.map((model) => (
                <SelectItem key={model.id} value={model.id}>
                  {model.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">
            Used for complex planning and decision-making
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="task-model">Task Model</Label>
          <Select
            value={models.taskModel}
            onValueChange={(value) =>
              setModels({ ...models, taskModel: value })
            }
          >
            <SelectTrigger id="task-model">
              <SelectValue placeholder="Select model" />
            </SelectTrigger>
            <SelectContent>
              {AVAILABLE_MODELS.task.map((model) => (
                <SelectItem key={model.id} value={model.id}>
                  {model.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">
            Used for quick tasks and tool execution
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="temperature">Temperature</Label>
            <Input
              id="temperature"
              type="number"
              min="0"
              max="1"
              step="0.1"
              value={models.temperature}
              onChange={(e) =>
                setModels({
                  ...models,
                  temperature: parseFloat(e.target.value) || 0,
                })
              }
            />
            <p className="text-xs text-muted-foreground">
              0 = focused, 1 = creative
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="max-tokens">Max Tokens</Label>
            <Input
              id="max-tokens"
              type="number"
              min="256"
              max="8192"
              step="256"
              value={models.maxTokens}
              onChange={(e) =>
                setModels({
                  ...models,
                  maxTokens: parseInt(e.target.value) || 4096,
                })
              }
            />
            <p className="text-xs text-muted-foreground">Response length limit</p>
          </div>
        </div>

        <Button onClick={handleSave} disabled={isSaving}>
          {isSaving ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            "Save Model Settings"
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
