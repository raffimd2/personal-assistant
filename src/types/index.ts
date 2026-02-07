export interface Message {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  timestamp: Date;
  toolsUsed?: ToolUsage[];
}

export interface ToolUsage {
  name: string;
  status: "pending" | "running" | "completed" | "error";
  result?: string;
}

export interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  createdAt: Date;
  updatedAt: Date;
  summary?: string;
}

export interface UserMemory {
  id: string;
  type: "preference" | "fact" | "instruction";
  content: string;
  createdAt: Date;
  source: string;
}

export interface ChatRequest {
  message: string;
  conversationId: string;
  history: Message[];
}

export interface ChatResponse {
  response: string;
  toolsUsed?: ToolUsage[];
  memoryUpdates?: UserMemory[];
}
