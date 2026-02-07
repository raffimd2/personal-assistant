"use client";

import { useState, useEffect, useCallback } from "react";
import { ChatContainer } from "@/components/chat/ChatContainer";
import { ChatInput } from "@/components/chat/ChatInput";
import { ChatHeader } from "@/components/chat/ChatHeader";
import { WelcomeScreen } from "@/components/chat/WelcomeScreen";
import { ConversationSidebar } from "@/components/chat/ConversationSidebar";
import { AuthGuard } from "@/components/auth-guard";
import { Message } from "@/types";
import { apiCall, API_ENDPOINTS } from "@/lib/api-client";
import { v4 as uuidv4 } from "uuid";
import { getFirebaseAuth } from "@/lib/firebase/auth";
import {
  getFirestore,
  collection,
  query,
  orderBy,
  getDocs,
} from "firebase/firestore";
import { getApp } from "firebase/app";

function ChatContent() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingConversation, setIsLoadingConversation] = useState(false);
  const [conversationId, setConversationId] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setConversationId(uuidv4());
  }, []);

  const loadConversation = useCallback(async (convId: string) => {
    setIsLoadingConversation(true);
    setError(null);
    try {
      const auth = getFirebaseAuth();
      const user = auth?.currentUser;
      if (!user) throw new Error("Not authenticated");

      const app = getApp();
      const db = getFirestore(app);
      const messagesRef = collection(
        db,
        "users",
        user.uid,
        "conversations",
        convId,
        "messages"
      );
      const q = query(messagesRef, orderBy("timestamp", "asc"));
      const snapshot = await getDocs(q);

      const loadedMessages: Message[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        loadedMessages.push({
          id: doc.id,
          role: data.role,
          content: data.content,
          timestamp: data.timestamp?.toDate() || new Date(),
          toolsUsed: data.toolsUsed?.map((tool: string) => ({
            name: tool,
            status: "completed" as const,
          })),
        });
      });

      setMessages(loadedMessages);
      setConversationId(convId);
    } catch (err) {
      console.error("Failed to load conversation:", err);
      setError("Failed to load conversation");
    } finally {
      setIsLoadingConversation(false);
    }
  }, []);

  const handleSendMessage = async (content: string) => {
    if (!content.trim() || isLoading) return;

    const userMessage: Message = {
      id: uuidv4(),
      role: "user",
      content,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setIsLoading(true);
    setError(null);

    try {
      // Use authenticated API call in production, local API in development
      const endpoint = API_ENDPOINTS.isProduction
        ? API_ENDPOINTS.chat()
        : "/api/chat";

      const data = API_ENDPOINTS.isProduction
        ? await apiCall<{ response: string; toolsUsed: string[] }>(endpoint, {
            method: "POST",
            body: JSON.stringify({
              message: content,
              conversationId,
              history: messages.slice(-10),
            }),
          })
        : await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              message: content,
              conversationId,
              history: messages.slice(-10),
            }),
          }).then((res) => {
            if (!res.ok) throw new Error("Failed to get response");
            return res.json();
          });

      const assistantMessage: Message = {
        id: uuidv4(),
        role: "assistant",
        content: data.response,
        timestamp: new Date(),
        toolsUsed: data.toolsUsed?.map((tool: string) => ({
          name: tool,
          status: "completed" as const,
        })),
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Unknown error";
      setError(`Failed to send message: ${errorMessage}`);
      console.error("Chat error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleNewConversation = () => {
    setMessages([]);
    setConversationId(uuidv4());
    setError(null);
  };

  return (
    <div className="flex h-screen bg-background">
      {/* Conversation Sidebar */}
      <ConversationSidebar
        currentConversationId={conversationId}
        onSelectConversation={loadConversation}
        onNewConversation={handleNewConversation}
      />

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <ChatHeader onNewConversation={handleNewConversation} />

        <main className="flex-1 overflow-hidden">
          {isLoadingConversation ? (
            <div className="flex items-center justify-center h-full">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : messages.length === 0 ? (
            <WelcomeScreen onSuggestionClick={handleSendMessage} />
          ) : (
            <ChatContainer messages={messages} isLoading={isLoading} />
          )}
        </main>

        {error && (
          <div className="px-4 py-2 bg-destructive/10 text-destructive text-sm text-center">
            {error}
          </div>
        )}

        <ChatInput onSend={handleSendMessage} isLoading={isLoading} />
      </div>
    </div>
  );
}

export default function ChatPage() {
  return (
    <AuthGuard>
      <ChatContent />
    </AuthGuard>
  );
}
