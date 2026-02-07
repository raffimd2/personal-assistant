"use client";

import { Bot, Mail, Calendar, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";

interface WelcomeScreenProps {
  onSuggestionClick: (message: string) => void;
}

const suggestions = [
  {
    icon: Mail,
    title: "Check my emails",
    prompt: "What are my latest unread emails?",
  },
  {
    icon: Calendar,
    title: "Today's schedule",
    prompt: "What's on my calendar for today?",
  },
  {
    icon: FileText,
    title: "Find documents",
    prompt: "Search my Google Drive for recent documents",
  },
  {
    icon: Bot,
    title: "Help me draft",
    prompt: "Help me draft an email to schedule a meeting",
  },
];

export function WelcomeScreen({ onSuggestionClick }: WelcomeScreenProps) {
  return (
    <div className="flex flex-col items-center justify-center h-full p-4">
      <div className="max-w-2xl mx-auto text-center space-y-8">
        {/* Logo/Icon */}
        <div className="flex justify-center">
          <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
            <Bot className="w-8 h-8 text-primary" />
          </div>
        </div>

        {/* Welcome Text */}
        <div className="space-y-2">
          <h2 className="text-2xl font-semibold">Welcome to Personal Assistant</h2>
          <p className="text-muted-foreground">
            I can help you manage emails, calendar, and documents. What would you like to do?
          </p>
        </div>

        {/* Suggestion Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-8">
          {suggestions.map((suggestion) => (
            <Button
              key={suggestion.title}
              variant="outline"
              className="h-auto py-4 px-4 flex flex-col items-start gap-2 text-left hover:bg-accent"
              onClick={() => onSuggestionClick(suggestion.prompt)}
            >
              <div className="flex items-center gap-2">
                <suggestion.icon className="w-4 h-4 text-primary" />
                <span className="font-medium">{suggestion.title}</span>
              </div>
              <span className="text-xs text-muted-foreground line-clamp-1">
                {suggestion.prompt}
              </span>
            </Button>
          ))}
        </div>

        {/* Setup Hint */}
        <p className="text-xs text-muted-foreground mt-8">
          Make sure to configure your API keys and connect your Google account in{" "}
          <a href="/config" className="text-primary hover:underline">
            Settings
          </a>
        </p>
      </div>
    </div>
  );
}
