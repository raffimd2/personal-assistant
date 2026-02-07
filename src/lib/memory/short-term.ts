import { Message } from "@/types";

interface SessionContext {
  messages: Message[];
  intent?: string;
  entities: Record<string, string>;
  lastActivity: Date;
}

const sessions = new Map<string, SessionContext>();
const MAX_MESSAGES = 10;
const SESSION_TTL = 30 * 60 * 1000; // 30 minutes

export function getSessionContext(sessionId: string): SessionContext {
  const session = sessions.get(sessionId);

  if (session) {
    session.lastActivity = new Date();
    return session;
  }

  const newSession: SessionContext = {
    messages: [],
    entities: {},
    lastActivity: new Date(),
  };

  sessions.set(sessionId, newSession);
  return newSession;
}

export function addMessageToSession(sessionId: string, message: Message): void {
  const session = getSessionContext(sessionId);
  session.messages.push(message);

  // Keep only the last MAX_MESSAGES
  if (session.messages.length > MAX_MESSAGES) {
    session.messages = session.messages.slice(-MAX_MESSAGES);
  }

  session.lastActivity = new Date();
}

export function getRecentMessages(sessionId: string, count?: number): Message[] {
  const session = getSessionContext(sessionId);
  const limit = count || MAX_MESSAGES;
  return session.messages.slice(-limit);
}

export function setSessionIntent(sessionId: string, intent: string): void {
  const session = getSessionContext(sessionId);
  session.intent = intent;
}

export function setSessionEntity(
  sessionId: string,
  key: string,
  value: string
): void {
  const session = getSessionContext(sessionId);
  session.entities[key] = value;
}

export function getSessionEntities(
  sessionId: string
): Record<string, string> {
  const session = getSessionContext(sessionId);
  return session.entities;
}

export function clearSession(sessionId: string): void {
  sessions.delete(sessionId);
}

// Cleanup old sessions periodically
export function cleanupSessions(): void {
  const now = Date.now();
  for (const [sessionId, session] of sessions.entries()) {
    if (now - session.lastActivity.getTime() > SESSION_TTL) {
      sessions.delete(sessionId);
    }
  }
}

// Run cleanup every 10 minutes
if (typeof setInterval !== "undefined") {
  setInterval(cleanupSessions, 10 * 60 * 1000);
}
