import Anthropic from "@anthropic-ai/sdk";
import { AppConfig } from "@/types/config";

export function getMcpToolDefinitions(
  mcpServers: AppConfig["mcpServers"]
): Anthropic.Tool[] {
  const tools: Anthropic.Tool[] = [];

  // Gmail tools
  if (mcpServers.gmail.enabled && mcpServers.gmail.authenticated) {
    tools.push(
      {
        name: "gmail_send",
        description: "Send an email via Gmail. Always confirm with the user before sending.",
        input_schema: {
          type: "object" as const,
          properties: {
            to: {
              type: "string",
              description: "Recipient email address",
            },
            subject: {
              type: "string",
              description: "Email subject line",
            },
            body: {
              type: "string",
              description: "Email body content",
            },
            cc: {
              type: "string",
              description: "CC recipients (comma-separated)",
            },
          },
          required: ["to", "subject", "body"],
        },
      },
      {
        name: "gmail_read",
        description: "Read recent emails from Gmail inbox",
        input_schema: {
          type: "object" as const,
          properties: {
            query: {
              type: "string",
              description: "Search query (e.g., 'from:example@email.com', 'is:unread')",
            },
            maxResults: {
              type: "number",
              description: "Maximum number of emails to return (default: 10)",
            },
          },
          required: [],
        },
      },
      {
        name: "gmail_search",
        description: "Search for specific emails in Gmail",
        input_schema: {
          type: "object" as const,
          properties: {
            query: {
              type: "string",
              description: "Search query using Gmail search syntax",
            },
            maxResults: {
              type: "number",
              description: "Maximum number of results (default: 10)",
            },
          },
          required: ["query"],
        },
      }
    );
  }

  // Google Calendar tools
  if (mcpServers.gcalendar.enabled && mcpServers.gcalendar.authenticated) {
    tools.push(
      {
        name: "calendar_list",
        description: "List upcoming calendar events",
        input_schema: {
          type: "object" as const,
          properties: {
            timeMin: {
              type: "string",
              description: "Start time for event search (ISO 8601 format, default: now)",
            },
            timeMax: {
              type: "string",
              description: "End time for event search (ISO 8601 format)",
            },
            maxResults: {
              type: "number",
              description: "Maximum number of events to return (default: 10)",
            },
          },
          required: [],
        },
      },
      {
        name: "calendar_create",
        description: "Create a new calendar event. Always check for conflicts first.",
        input_schema: {
          type: "object" as const,
          properties: {
            summary: {
              type: "string",
              description: "Event title",
            },
            description: {
              type: "string",
              description: "Event description",
            },
            start: {
              type: "string",
              description: "Start time (ISO 8601 format)",
            },
            end: {
              type: "string",
              description: "End time (ISO 8601 format)",
            },
            attendees: {
              type: "string",
              description: "Comma-separated email addresses of attendees",
            },
            location: {
              type: "string",
              description: "Event location",
            },
          },
          required: ["summary", "start", "end"],
        },
      },
      {
        name: "calendar_check_conflicts",
        description: "Check for scheduling conflicts at a specific time",
        input_schema: {
          type: "object" as const,
          properties: {
            start: {
              type: "string",
              description: "Start time to check (ISO 8601 format)",
            },
            end: {
              type: "string",
              description: "End time to check (ISO 8601 format)",
            },
          },
          required: ["start", "end"],
        },
      }
    );
  }

  // Google Drive tools
  if (mcpServers.gdrive.enabled && mcpServers.gdrive.authenticated) {
    tools.push(
      {
        name: "drive_search",
        description: "Search for files in Google Drive",
        input_schema: {
          type: "object" as const,
          properties: {
            query: {
              type: "string",
              description: "Search query (file name or content)",
            },
            mimeType: {
              type: "string",
              description: "Filter by file type (e.g., 'application/pdf', 'application/vnd.google-apps.document')",
            },
            maxResults: {
              type: "number",
              description: "Maximum number of results (default: 10)",
            },
          },
          required: ["query"],
        },
      },
      {
        name: "drive_read",
        description: "Read content from a Google Drive document",
        input_schema: {
          type: "object" as const,
          properties: {
            fileId: {
              type: "string",
              description: "The ID of the file to read",
            },
          },
          required: ["fileId"],
        },
      },
      {
        name: "drive_list",
        description: "List recent files in Google Drive",
        input_schema: {
          type: "object" as const,
          properties: {
            folderId: {
              type: "string",
              description: "Folder ID to list files from (default: root)",
            },
            maxResults: {
              type: "number",
              description: "Maximum number of files to return (default: 20)",
            },
          },
          required: [],
        },
      }
    );
  }

  return tools;
}
