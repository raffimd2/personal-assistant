import Anthropic from "@anthropic-ai/sdk";
import { Message, ToolUsage } from "@/types";
import { AppConfig } from "@/types/config";
import { getRecentMessages, addMessageToSession } from "@/lib/memory/short-term";
import { getAllMemories, formatMemoriesForContext } from "@/lib/memory/long-term";
import { formatConversationHistory } from "@/lib/memory/episodic";
import { buildSystemPrompt } from "./prompts/builder";
import { getToolDefinitions, executeToolCall } from "./tools/custom-tools";
import { getMcpToolDefinitions } from "@/lib/mcp/tools";

export interface AgentResponse {
  response: string;
  toolsUsed: ToolUsage[];
}

export class PersonalAssistantAgent {
  private client: Anthropic;
  private config: AppConfig;

  constructor(apiKey: string, config: AppConfig) {
    this.client = new Anthropic({ apiKey });
    this.config = config;
  }

  async chat(
    userMessage: string,
    conversationId: string,
    history: Message[] = []
  ): Promise<AgentResponse> {
    const toolsUsed: ToolUsage[] = [];

    // Build context from memory
    const memories = await getAllMemories();
    const memoryContext = formatMemoriesForContext(memories);

    // Get recent session messages
    const sessionMessages = getRecentMessages(conversationId);
    const historyContext = formatConversationHistory(
      history.length > 0 ? history : sessionMessages
    );

    // Build system prompt with context
    const systemPrompt = buildSystemPrompt({
      memoryContext,
      historyContext,
      mcpEnabled: {
        gmail: this.config.mcpServers.gmail.enabled && this.config.mcpServers.gmail.authenticated,
        gdrive: this.config.mcpServers.gdrive.enabled && this.config.mcpServers.gdrive.authenticated,
        gcalendar: this.config.mcpServers.gcalendar.enabled && this.config.mcpServers.gcalendar.authenticated,
      },
    });

    // Get available tools
    const tools = [
      ...getToolDefinitions(),
      ...getMcpToolDefinitions(this.config.mcpServers),
    ];

    // Build messages for API call
    const messages: Anthropic.MessageParam[] = [
      ...history.map((m) => ({
        role: m.role as "user" | "assistant",
        content: m.content,
      })),
      { role: "user" as const, content: userMessage },
    ];

    try {
      // Initial API call
      let response = await this.client.messages.create({
        model: this.config.models.taskModel,
        max_tokens: this.config.models.maxTokens,
        system: systemPrompt,
        messages,
        tools: tools.length > 0 ? tools : undefined,
      });

      // Handle tool use loop
      while (response.stop_reason === "tool_use") {
        const toolUseBlocks = response.content.filter(
          (block): block is Anthropic.ToolUseBlock => block.type === "tool_use"
        );

        const toolResults: Anthropic.ToolResultBlockParam[] = [];

        for (const toolUse of toolUseBlocks) {
          toolsUsed.push({
            name: toolUse.name,
            status: "running",
          });

          try {
            const result = await executeToolCall(
              toolUse.name,
              toolUse.input as Record<string, unknown>,
              this.config
            );

            toolResults.push({
              type: "tool_result",
              tool_use_id: toolUse.id,
              content: JSON.stringify(result),
            });

            // Update tool status
            const toolIndex = toolsUsed.findIndex(
              (t) => t.name === toolUse.name && t.status === "running"
            );
            if (toolIndex !== -1) {
              toolsUsed[toolIndex].status = "completed";
              toolsUsed[toolIndex].result = JSON.stringify(result);
            }
          } catch (error) {
            toolResults.push({
              type: "tool_result",
              tool_use_id: toolUse.id,
              content: `Error: ${error instanceof Error ? error.message : "Unknown error"}`,
              is_error: true,
            });

            const toolIndex = toolsUsed.findIndex(
              (t) => t.name === toolUse.name && t.status === "running"
            );
            if (toolIndex !== -1) {
              toolsUsed[toolIndex].status = "error";
            }
          }
        }

        // Continue conversation with tool results
        response = await this.client.messages.create({
          model: this.config.models.taskModel,
          max_tokens: this.config.models.maxTokens,
          system: systemPrompt,
          messages: [
            ...messages,
            { role: "assistant" as const, content: response.content },
            { role: "user" as const, content: toolResults },
          ],
          tools: tools.length > 0 ? tools : undefined,
        });
      }

      // Extract final text response
      const textContent = response.content.find(
        (block): block is Anthropic.TextBlock => block.type === "text"
      );

      const finalResponse = textContent?.text || "I apologize, but I couldn't generate a response.";

      // Add to session memory
      addMessageToSession(conversationId, {
        id: crypto.randomUUID(),
        role: "user",
        content: userMessage,
        timestamp: new Date(),
      });

      addMessageToSession(conversationId, {
        id: crypto.randomUUID(),
        role: "assistant",
        content: finalResponse,
        timestamp: new Date(),
        toolsUsed,
      });

      return {
        response: finalResponse,
        toolsUsed,
      };
    } catch (error) {
      console.error("Agent error:", error);
      throw error;
    }
  }
}

// Factory function for creating agent instances
export function createAgent(apiKey: string, config: AppConfig): PersonalAssistantAgent {
  return new PersonalAssistantAgent(apiKey, config);
}
