import {
  saveConversation,
  getConversation,
  getRecentConversations,
} from "@/lib/firebase/firestore";
import { Message, Conversation } from "@/types";

export async function saveChat(
  conversationId: string,
  messages: Message[]
): Promise<boolean> {
  return saveConversation(conversationId, messages);
}

export async function loadChat(conversationId: string): Promise<Message[]> {
  return getConversation(conversationId);
}

export async function getRecentChats(limit?: number): Promise<Conversation[]> {
  return getRecentConversations(limit);
}

export function summarizeConversation(messages: Message[]): string {
  if (messages.length === 0) return "";

  const userMessages = messages.filter((m) => m.role === "user");
  const assistantMessages = messages.filter((m) => m.role === "assistant");

  // Create a simple summary
  const topics = userMessages.map((m) => m.content.slice(0, 100)).join("; ");

  return `Conversation with ${messages.length} messages. Topics discussed: ${topics}`;
}

export function formatConversationHistory(
  messages: Message[],
  maxMessages: number = 10
): string {
  const recent = messages.slice(-maxMessages);

  return recent
    .map((m) => {
      const role = m.role === "user" ? "User" : "Assistant";
      const content =
        m.content.length > 500 ? m.content.slice(0, 500) + "..." : m.content;
      return `${role}: ${content}`;
    })
    .join("\n\n");
}

export function extractKeyPoints(messages: Message[]): string[] {
  const keyPoints: string[] = [];

  for (const message of messages) {
    // Extract questions asked
    if (message.role === "user" && message.content.includes("?")) {
      keyPoints.push(`User asked: ${message.content.slice(0, 100)}`);
    }

    // Extract tool usage
    if (message.toolsUsed?.length) {
      const tools = message.toolsUsed.map((t) => t.name).join(", ");
      keyPoints.push(`Tools used: ${tools}`);
    }
  }

  return keyPoints;
}
