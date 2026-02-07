import Anthropic from "@anthropic-ai/sdk";
import { AppConfig } from "@/types/config";
import { storePreference, storeFact, getAllMemories } from "@/lib/memory/long-term";
import { executeMcpTool } from "@/lib/mcp/executor";

export function getToolDefinitions(): Anthropic.Tool[] {
  return [
    {
      name: "save_memory",
      description: "Save important information about the user for future reference. Use this when the user shares preferences, facts about themselves, or instructions for how they want things done.",
      input_schema: {
        type: "object" as const,
        properties: {
          content: {
            type: "string",
            description: "The information to remember",
          },
          type: {
            type: "string",
            enum: ["preference", "fact", "instruction", "email id"],
            description: "The type of information: preference (likes/dislikes), fact (personal info), or instruction (how to do things)",
          },
        },
        required: ["content", "type"],
      },
    },
    {
      name: "recall_memory",
      description: "Recall previously saved information about the user. Use this to retrieve preferences, facts, or instructions that were saved earlier.",
      input_schema: {
        type: "object" as const,
        properties: {
          query: {
            type: "string",
            description: "What type of information to recall (optional - leave empty for all)",
          },
        },
        required: [],
      },
    },
  ];
}

export async function executeToolCall(
  toolName: string,
  input: Record<string, unknown>,
  config: AppConfig
): Promise<unknown> {
  // Handle memory tools
  if (toolName === "save_memory") {
    const content = input.content as string;
    const type = input.type as "preference" | "fact" | "instruction";

    let result: string | null = null;
    if (type === "preference") {
      result = await storePreference(content, "conversation");
    } else if (type === "fact") {
      result = await storeFact(content, "conversation");
    } else {
      // instruction type - store as preference for now
      result = await storePreference(content, "conversation");
    }

    return result
      ? { success: true, message: "Information saved successfully" }
      : { success: false, message: "Failed to save information" };
  }

  if (toolName === "recall_memory") {
    const memories = await getAllMemories();
    return {
      memories: memories.map((m) => ({
        type: m.type,
        content: m.content,
        savedAt: m.createdAt,
      })),
    };
  }

  // Handle MCP tools
  if (
    toolName.startsWith("gmail_") ||
    toolName.startsWith("calendar_") ||
    toolName.startsWith("drive_")
  ) {
    return executeMcpTool(toolName, input, config);
  }

  throw new Error(`Unknown tool: ${toolName}`);
}
