import Anthropic from "@anthropic-ai/sdk";
import { Message } from "@/types";

export async function summarizeMessages(
  messages: Message[],
  apiKey: string
): Promise<string> {
  if (messages.length < 5) {
    return formatSimpleSummary(messages);
  }

  try {
    const client = new Anthropic({ apiKey });

    const conversationText = messages
      .map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.content}`)
      .join("\n\n");

    const response = await client.messages.create({
      model: "claude-3-5-haiku-20241022",
      max_tokens: 500,
      messages: [
        {
          role: "user",
          content: `Summarize this conversation in 2-3 sentences, capturing the main topics and any important decisions or information shared:

${conversationText}

Summary:`,
        },
      ],
    });

    const textContent = response.content.find((c) => c.type === "text");
    return textContent ? textContent.text : formatSimpleSummary(messages);
  } catch (error) {
    console.error("Error summarizing messages:", error);
    return formatSimpleSummary(messages);
  }
}

function formatSimpleSummary(messages: Message[]): string {
  const userMessages = messages.filter((m) => m.role === "user");
  const topics = userMessages
    .slice(0, 3)
    .map((m) => m.content.slice(0, 50))
    .join("; ");

  return `Conversation with ${messages.length} messages about: ${topics}`;
}

export async function extractMemorableInfo(
  messages: Message[],
  apiKey: string
): Promise<{ preferences: string[]; facts: string[] }> {
  try {
    const client = new Anthropic({ apiKey });

    const conversationText = messages
      .map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.content}`)
      .join("\n\n");

    const response = await client.messages.create({
      model: "claude-3-5-haiku-20241022",
      max_tokens: 500,
      messages: [
        {
          role: "user",
          content: `Analyze this conversation and extract:
1. User preferences (things they like/dislike, how they prefer things done)
2. Facts about the user (name, location, job, interests, etc.)

Only include clear, explicit information. Format as JSON:
{"preferences": ["..."], "facts": ["..."]}

Conversation:
${conversationText}

JSON:`,
        },
      ],
    });

    const textContent = response.content.find((c) => c.type === "text");
    if (textContent) {
      try {
        const parsed = JSON.parse(textContent.text);
        return {
          preferences: parsed.preferences || [],
          facts: parsed.facts || [],
        };
      } catch {
        return { preferences: [], facts: [] };
      }
    }
  } catch (error) {
    console.error("Error extracting memorable info:", error);
  }

  return { preferences: [], facts: [] };
}
