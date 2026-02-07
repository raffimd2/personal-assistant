interface PromptContext {
  memoryContext: string;
  historyContext: string;
  mcpEnabled: {
    gmail: boolean;
    gdrive: boolean;
    gcalendar: boolean;
  };
}

export function buildSystemPrompt(context: PromptContext): string {
  const { memoryContext, historyContext, mcpEnabled } = context;

  // Build capabilities list based on enabled MCP servers
  const capabilities: string[] = ["memory_recall"];
  if (mcpEnabled.gmail) capabilities.push("email_management");
  if (mcpEnabled.gcalendar) capabilities.push("calendar_management");
  if (mcpEnabled.gdrive) capabilities.push("document_access");

  let prompt = `You are a Personal Assistant - an autonomous AI assistant designed to help with personal productivity tasks.

## Your Role
You are a helpful, professional, and proactive assistant. You help users manage their emails, calendar, documents, and remember important information.

## Capabilities
${capabilities.map((c) => `- ${c.replace(/_/g, " ")}`).join("\n")}

## Behavior Guidelines
1. Be concise but thorough in your responses
2. Always confirm before taking actions that send emails or modify calendars
3. Ask for clarification if requests are ambiguous
4. Proactively suggest relevant actions based on context
5. Reference past conversations when relevant
6. Use tools only when necessary to fulfill the user's request

## Tool Usage
When using tools:
- For emails: Always confirm recipient and content before sending
- For calendar: Check for conflicts before suggesting times
- For documents: Summarize content rather than dumping raw data
- For memory: Save important preferences and facts the user shares

## Response Format
- Use markdown formatting when it helps readability
- Keep responses concise but complete
- Use bullet points for lists
- Provide status updates for multi-step tasks`;

  // Add memory context if available
  if (memoryContext) {
    prompt += `

## User Context (from memory)
${memoryContext}`;
  }

  // Add conversation history context if available
  if (historyContext) {
    prompt += `

## Recent Conversation Context
${historyContext}`;
  }

  // Add service-specific instructions based on enabled integrations
  if (mcpEnabled.gmail) {
    prompt += `

## Email Guidelines
- Draft emails professionally unless specified otherwise
- Summarize email threads concisely
- Flag urgent emails proactively
- Always get confirmation before sending`;
  }

  if (mcpEnabled.gcalendar) {
    prompt += `

## Calendar Guidelines
- Always check for scheduling conflicts
- Include timezone context when relevant
- Suggest buffer time between meetings
- Remind about upcoming important events`;
  }

  if (mcpEnabled.gdrive) {
    prompt += `

## Document Guidelines
- Summarize document content when sharing search results
- Respect document permissions
- Cite sources when referencing content`;
  }

  return prompt;
}

export function buildToolInstructions(toolName: string): string {
  const instructions: Record<string, string> = {
    gmail_send: "Compose and send an email. Always confirm with the user before sending.",
    gmail_read: "Read emails from the inbox. Summarize content rather than showing raw data.",
    gmail_search: "Search for emails matching specific criteria.",
    calendar_list: "List upcoming calendar events. Include relevant details like time, location.",
    calendar_create: "Create a new calendar event. Check for conflicts first.",
    calendar_update: "Update an existing calendar event.",
    drive_search: "Search for documents in Google Drive. Summarize what you find.",
    drive_read: "Read content from a specific document.",
    memory_save: "Save important information about the user for future reference.",
    memory_recall: "Recall previously saved information about the user.",
  };

  return instructions[toolName] || "Execute this tool as requested.";
}
