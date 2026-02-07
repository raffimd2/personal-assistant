import * as functions from "firebase-functions";
import * as admin from "firebase-admin";
import Anthropic from "@anthropic-ai/sdk";
import { defineString } from "firebase-functions/params";

// Define environment parameters (new approach instead of functions.config())
const anthropicApiKey = defineString("ANTHROPIC_API_KEY");
const googleClientId = defineString("GOOGLE_CLIENT_ID");
const googleClientSecret = defineString("GOOGLE_CLIENT_SECRET");

// Initialize Firebase Admin
admin.initializeApp();
const db = admin.firestore();

// ============================================
// GOOGLE API HELPERS
// ============================================

async function refreshGoogleToken(refreshToken: string): Promise<string> {
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: googleClientId.value(),
      client_secret: googleClientSecret.value(),
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }),
  });

  if (!response.ok) {
    throw new Error("Failed to refresh token");
  }

  const data = await response.json();
  return data.access_token;
}

async function getValidAccessToken(
  mcpServer: { accessToken?: string; refreshToken?: string; tokenExpiry?: number }
): Promise<string | null> {
  if (!mcpServer.accessToken || !mcpServer.refreshToken) {
    return null;
  }

  // Check if token is expired (with 5 min buffer)
  if (mcpServer.tokenExpiry && Date.now() > mcpServer.tokenExpiry - 300000) {
    try {
      return await refreshGoogleToken(mcpServer.refreshToken);
    } catch {
      return null;
    }
  }

  return mcpServer.accessToken;
}

// Gmail API calls
async function listEmails(accessToken: string, maxResults = 10, query = ""): Promise<unknown> {
  const url = new URL("https://gmail.googleapis.com/gmail/v1/users/me/messages");
  url.searchParams.set("maxResults", maxResults.toString());
  if (query) url.searchParams.set("q", query);

  const response = await fetch(url.toString(), {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!response.ok) {
    throw new Error(`Gmail API error: ${response.status}`);
  }

  const data = await response.json();

  // Get details for each message
  const messages = [];
  for (const msg of (data.messages || []).slice(0, maxResults)) {
    const detailResponse = await fetch(
      `https://gmail.googleapis.com/gmail/v1/users/me/messages/${msg.id}?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=Date`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    if (detailResponse.ok) {
      const detail = await detailResponse.json();
      const headers = detail.payload?.headers || [];
      messages.push({
        id: msg.id,
        threadId: msg.threadId,
        subject: headers.find((h: {name: string}) => h.name === "Subject")?.value || "(no subject)",
        from: headers.find((h: {name: string}) => h.name === "From")?.value || "",
        date: headers.find((h: {name: string}) => h.name === "Date")?.value || "",
        snippet: detail.snippet || "",
      });
    }
  }

  return { emails: messages, totalCount: data.resultSizeEstimate || messages.length };
}

async function readEmail(accessToken: string, emailId: string): Promise<unknown> {
  const response = await fetch(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages/${emailId}`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );

  if (!response.ok) {
    throw new Error(`Gmail API error: ${response.status}`);
  }

  const data = await response.json();
  const headers = data.payload?.headers || [];

  // Extract body
  let body = "";
  if (data.payload?.body?.data) {
    body = Buffer.from(data.payload.body.data, "base64").toString("utf-8");
  } else if (data.payload?.parts) {
    const textPart = data.payload.parts.find((p: {mimeType: string}) => p.mimeType === "text/plain");
    if (textPart?.body?.data) {
      body = Buffer.from(textPart.body.data, "base64").toString("utf-8");
    }
  }

  return {
    id: data.id,
    subject: headers.find((h: {name: string}) => h.name === "Subject")?.value || "",
    from: headers.find((h: {name: string}) => h.name === "From")?.value || "",
    to: headers.find((h: {name: string}) => h.name === "To")?.value || "",
    date: headers.find((h: {name: string}) => h.name === "Date")?.value || "",
    body: body,
  };
}

async function sendEmail(accessToken: string, to: string, subject: string, body: string): Promise<unknown> {
  const email = [
    `To: ${to}`,
    `Subject: ${subject}`,
    "Content-Type: text/plain; charset=utf-8",
    "",
    body,
  ].join("\r\n");

  const encodedEmail = Buffer.from(email).toString("base64").replace(/\+/g, "-").replace(/\//g, "_");

  const response = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ raw: encodedEmail }),
  });

  if (!response.ok) {
    throw new Error(`Gmail API error: ${response.status}`);
  }

  return { success: true, message: "Email sent successfully" };
}

// Calendar API calls
async function listCalendarEvents(accessToken: string, maxResults = 10, timeMin?: string): Promise<unknown> {
  const url = new URL("https://www.googleapis.com/calendar/v3/calendars/primary/events");
  url.searchParams.set("maxResults", maxResults.toString());
  url.searchParams.set("orderBy", "startTime");
  url.searchParams.set("singleEvents", "true");
  url.searchParams.set("timeMin", timeMin || new Date().toISOString());

  const response = await fetch(url.toString(), {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!response.ok) {
    throw new Error(`Calendar API error: ${response.status}`);
  }

  const data = await response.json();
  return {
    events: (data.items || []).map((event: {id: string; summary: string; start: {dateTime?: string; date?: string}; end: {dateTime?: string; date?: string}; location?: string; description?: string}) => ({
      id: event.id,
      title: event.summary,
      start: event.start?.dateTime || event.start?.date,
      end: event.end?.dateTime || event.end?.date,
      location: event.location,
      description: event.description,
    })),
  };
}

async function createCalendarEvent(
  accessToken: string,
  summary: string,
  startTime: string,
  endTime: string,
  description?: string,
  location?: string
): Promise<unknown> {
  const response = await fetch("https://www.googleapis.com/calendar/v3/calendars/primary/events", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      summary,
      description,
      location,
      start: { dateTime: startTime },
      end: { dateTime: endTime },
    }),
  });

  if (!response.ok) {
    throw new Error(`Calendar API error: ${response.status}`);
  }

  const event = await response.json();
  return { success: true, eventId: event.id, link: event.htmlLink };
}

// Drive API calls
async function listDriveFiles(accessToken: string, maxResults = 10, query?: string): Promise<unknown> {
  const url = new URL("https://www.googleapis.com/drive/v3/files");
  url.searchParams.set("pageSize", maxResults.toString());
  url.searchParams.set("fields", "files(id,name,mimeType,modifiedTime,webViewLink)");
  if (query) url.searchParams.set("q", query);

  const response = await fetch(url.toString(), {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!response.ok) {
    throw new Error(`Drive API error: ${response.status}`);
  }

  const data = await response.json();
  return { files: data.files || [] };
}

async function searchDriveFiles(accessToken: string, searchQuery: string): Promise<unknown> {
  const query = `name contains '${searchQuery}' or fullText contains '${searchQuery}'`;
  return listDriveFiles(accessToken, 20, query);
}

// Tool definitions for Claude
const getTools = (mcpServers: {
  gmail?: { enabled: boolean; authenticated: boolean };
  gcalendar?: { enabled: boolean; authenticated: boolean };
  gdrive?: { enabled: boolean; authenticated: boolean };
}): Anthropic.Tool[] => {
  const tools: Anthropic.Tool[] = [];

  if (mcpServers.gmail?.enabled && mcpServers.gmail?.authenticated) {
    tools.push(
      {
        name: "list_emails",
        description: "List recent emails from the user's Gmail inbox. Can filter by search query.",
        input_schema: {
          type: "object" as const,
          properties: {
            max_results: { type: "number", description: "Maximum number of emails to return (default 10)" },
            query: { type: "string", description: "Search query to filter emails (e.g., 'from:boss@company.com', 'is:unread', 'subject:meeting')" },
          },
          required: [],
        },
      },
      {
        name: "read_email",
        description: "Read the full content of a specific email by its ID",
        input_schema: {
          type: "object" as const,
          properties: {
            email_id: { type: "string", description: "The ID of the email to read" },
          },
          required: ["email_id"],
        },
      },
      {
        name: "send_email",
        description: "Send an email on behalf of the user",
        input_schema: {
          type: "object" as const,
          properties: {
            to: { type: "string", description: "Recipient email address" },
            subject: { type: "string", description: "Email subject" },
            body: { type: "string", description: "Email body content" },
          },
          required: ["to", "subject", "body"],
        },
      }
    );
  }

  if (mcpServers.gcalendar?.enabled && mcpServers.gcalendar?.authenticated) {
    tools.push(
      {
        name: "list_calendar_events",
        description: "List upcoming calendar events",
        input_schema: {
          type: "object" as const,
          properties: {
            max_results: { type: "number", description: "Maximum number of events to return (default 10)" },
            time_min: { type: "string", description: "Start time in ISO format (default: now)" },
          },
          required: [],
        },
      },
      {
        name: "create_calendar_event",
        description: "Create a new calendar event",
        input_schema: {
          type: "object" as const,
          properties: {
            summary: { type: "string", description: "Event title" },
            start_time: { type: "string", description: "Start time in ISO format" },
            end_time: { type: "string", description: "End time in ISO format" },
            description: { type: "string", description: "Event description" },
            location: { type: "string", description: "Event location" },
          },
          required: ["summary", "start_time", "end_time"],
        },
      }
    );
  }

  if (mcpServers.gdrive?.enabled && mcpServers.gdrive?.authenticated) {
    tools.push(
      {
        name: "list_drive_files",
        description: "List files from Google Drive",
        input_schema: {
          type: "object" as const,
          properties: {
            max_results: { type: "number", description: "Maximum number of files to return (default 10)" },
          },
          required: [],
        },
      },
      {
        name: "search_drive_files",
        description: "Search for files in Google Drive",
        input_schema: {
          type: "object" as const,
          properties: {
            query: { type: "string", description: "Search query" },
          },
          required: ["query"],
        },
      }
    );
  }

  return tools;
};

// Execute tool calls
async function executeTool(
  toolName: string,
  toolInput: Record<string, unknown>,
  mcpServers: Record<string, { accessToken?: string; refreshToken?: string; tokenExpiry?: number }>
): Promise<unknown> {
  let accessToken: string | null = null;

  // Gmail tools
  if (["list_emails", "read_email", "send_email"].includes(toolName)) {
    accessToken = await getValidAccessToken(mcpServers.gmail || {});
    if (!accessToken) throw new Error("Gmail not authenticated");

    switch (toolName) {
      case "list_emails":
        return await listEmails(accessToken, (toolInput.max_results as number) || 10, toolInput.query as string);
      case "read_email":
        return await readEmail(accessToken, toolInput.email_id as string);
      case "send_email":
        return await sendEmail(accessToken, toolInput.to as string, toolInput.subject as string, toolInput.body as string);
    }
  }

  // Calendar tools
  if (["list_calendar_events", "create_calendar_event"].includes(toolName)) {
    accessToken = await getValidAccessToken(mcpServers.gcalendar || {});
    if (!accessToken) throw new Error("Google Calendar not authenticated");

    switch (toolName) {
      case "list_calendar_events":
        return await listCalendarEvents(accessToken, (toolInput.max_results as number) || 10, toolInput.time_min as string);
      case "create_calendar_event":
        return await createCalendarEvent(
          accessToken,
          toolInput.summary as string,
          toolInput.start_time as string,
          toolInput.end_time as string,
          toolInput.description as string,
          toolInput.location as string
        );
    }
  }

  // Drive tools
  if (["list_drive_files", "search_drive_files"].includes(toolName)) {
    accessToken = await getValidAccessToken(mcpServers.gdrive || {});
    if (!accessToken) throw new Error("Google Drive not authenticated");

    switch (toolName) {
      case "list_drive_files":
        return await listDriveFiles(accessToken, (toolInput.max_results as number) || 10);
      case "search_drive_files":
        return await searchDriveFiles(accessToken, toolInput.query as string);
    }
  }

  throw new Error(`Unknown tool: ${toolName}`);
}

// CORS headers for all responses
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

// Helper to verify Firebase Auth token
async function verifyAuth(
  request: functions.https.Request
): Promise<admin.auth.DecodedIdToken | null> {
  const authHeader = request.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    return null;
  }

  const token = authHeader.split("Bearer ")[1];
  try {
    return await admin.auth().verifyIdToken(token);
  } catch (error) {
    console.error("Auth verification failed:", error);
    return null;
  }
}

// Helper to send JSON response
function sendJson(
  response: functions.Response,
  status: number,
  data: Record<string, unknown>
) {
  response.set(corsHeaders);
  response.status(status).json(data);
}

// ============================================
// CONFIG ENDPOINTS
// ============================================

export const getConfig = functions.https.onRequest(async (request, response) => {
  // Handle CORS preflight
  if (request.method === "OPTIONS") {
    response.set(corsHeaders);
    response.status(204).send("");
    return;
  }

  const user = await verifyAuth(request);
  if (!user) {
    sendJson(response, 401, { error: "Unauthorized" });
    return;
  }

  try {
    const configDoc = await db.collection("users").doc(user.uid).collection("config").doc("settings").get();
    const config = configDoc.exists ? configDoc.data() : {};

    // Don't expose sensitive tokens
    const safeConfig = {
      ...config,
      anthropicApiKey: config?.anthropicApiKey ? "••••••••" : "",
      mcpServers: config?.mcpServers
        ? {
            gmail: {
              ...config.mcpServers.gmail,
              accessToken: undefined,
              refreshToken: undefined,
            },
            gdrive: {
              ...config.mcpServers.gdrive,
              accessToken: undefined,
              refreshToken: undefined,
            },
            gcalendar: {
              ...config.mcpServers.gcalendar,
              accessToken: undefined,
              refreshToken: undefined,
            },
          }
        : undefined,
    };

    sendJson(response, 200, safeConfig);
  } catch (error) {
    console.error("getConfig error:", error);
    sendJson(response, 500, { error: "Failed to load configuration" });
  }
});

export const saveConfig = functions.https.onRequest(async (request, response) => {
  if (request.method === "OPTIONS") {
    response.set(corsHeaders);
    response.status(204).send("");
    return;
  }

  const user = await verifyAuth(request);
  if (!user) {
    sendJson(response, 401, { error: "Unauthorized" });
    return;
  }

  try {
    const body = request.body;

    // Don't save masked API keys
    if (body.anthropicApiKey === "••••••••") {
      delete body.anthropicApiKey;
    }

    await db
      .collection("users")
      .doc(user.uid)
      .collection("config")
      .doc("settings")
      .set({ ...body, updatedAt: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });

    sendJson(response, 200, { success: true });
  } catch (error) {
    console.error("saveConfig error:", error);
    sendJson(response, 500, { error: "Failed to save configuration" });
  }
});

// ============================================
// CHAT ENDPOINT
// ============================================

export const chat = functions.https.onRequest(async (request, response) => {
  if (request.method === "OPTIONS") {
    response.set(corsHeaders);
    response.status(204).send("");
    return;
  }

  const user = await verifyAuth(request);
  if (!user) {
    sendJson(response, 401, { error: "Unauthorized" });
    return;
  }

  try {
    const { message, conversationId, history } = request.body;

    if (!message || !conversationId) {
      sendJson(response, 400, { error: "Missing required fields" });
      return;
    }

    // Load user config
    const configDoc = await db.collection("users").doc(user.uid).collection("config").doc("settings").get();
    const config = configDoc.data() || {};

    const apiKey = config.anthropicApiKey || anthropicApiKey.value();
    if (!apiKey) {
      sendJson(response, 400, { error: "Anthropic API key not configured" });
      return;
    }

    const client = new Anthropic({ apiKey });
    const mcpServers = config.mcpServers || {};

    // Get available tools based on enabled integrations
    const tools = getTools(mcpServers);
    console.log("Available tools:", tools.map(t => t.name));

    // Build messages from history
    const messages: Anthropic.MessageParam[] = (history || []).map(
      (msg: { role: string; content: string }) => ({
        role: msg.role as "user" | "assistant",
        content: msg.content,
      })
    );
    messages.push({ role: "user", content: message });

    // Build system prompt based on available integrations
    let systemPrompt = `You are a helpful personal assistant. You help the user with their daily tasks, answer questions, and provide assistance. Be concise but thorough.`;

    if (tools.length > 0) {
      const capabilities = [];
      if (mcpServers.gmail?.authenticated) capabilities.push("Gmail (read, send emails)");
      if (mcpServers.gcalendar?.authenticated) capabilities.push("Google Calendar (view, create events)");
      if (mcpServers.gdrive?.authenticated) capabilities.push("Google Drive (search, list files)");

      systemPrompt += `\n\nYou have access to the following integrations: ${capabilities.join(", ")}. Use these tools when the user asks about emails, calendar events, or documents.`;
    }

    const toolsUsed: string[] = [];
    let finalResponse = "";

    // Initial API call
    let result = await client.messages.create({
      model: config.models?.reasoningModel || "claude-sonnet-4-20250514",
      max_tokens: config.models?.maxTokens || 4096,
      messages,
      system: systemPrompt,
      tools: tools.length > 0 ? tools : undefined,
    });

    // Handle tool use loop (max 10 iterations to prevent infinite loops)
    let iterations = 0;
    while (result.stop_reason === "tool_use" && iterations < 10) {
      iterations++;

      const toolUseBlocks = result.content.filter(
        (block): block is Anthropic.ToolUseBlock => block.type === "tool_use"
      );

      const toolResults: Anthropic.ToolResultBlockParam[] = [];

      for (const toolUse of toolUseBlocks) {
        console.log(`Executing tool: ${toolUse.name}`, toolUse.input);
        toolsUsed.push(toolUse.name);

        try {
          const toolResult = await executeTool(
            toolUse.name,
            toolUse.input as Record<string, unknown>,
            mcpServers
          );
          toolResults.push({
            type: "tool_result",
            tool_use_id: toolUse.id,
            content: JSON.stringify(toolResult),
          });
        } catch (error) {
          console.error(`Tool ${toolUse.name} failed:`, error);
          toolResults.push({
            type: "tool_result",
            tool_use_id: toolUse.id,
            content: JSON.stringify({ error: error instanceof Error ? error.message : "Tool execution failed" }),
            is_error: true,
          });
        }
      }

      // Continue conversation with tool results
      messages.push({ role: "assistant", content: result.content });
      messages.push({ role: "user", content: toolResults });

      result = await client.messages.create({
        model: config.models?.reasoningModel || "claude-sonnet-4-20250514",
        max_tokens: config.models?.maxTokens || 4096,
        messages,
        system: systemPrompt,
        tools: tools.length > 0 ? tools : undefined,
      });
    }

    // Extract final text response
    const textContent = result.content.find((c): c is Anthropic.TextBlock => c.type === "text");
    finalResponse = textContent ? textContent.text : "I couldn't generate a response.";

    // Save conversation to Firestore
    const convRef = db
      .collection("users")
      .doc(user.uid)
      .collection("conversations")
      .doc(conversationId);

    await convRef.set(
      {
        title: message.slice(0, 50),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    // Save messages
    const messagesRef = convRef.collection("messages");
    await messagesRef.add({
      role: "user",
      content: message,
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
    });
    await messagesRef.add({
      role: "assistant",
      content: finalResponse,
      toolsUsed: toolsUsed,
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
    });

    console.log("Chat completed. Tools used:", toolsUsed);
    sendJson(response, 200, { response: finalResponse, toolsUsed });
  } catch (error) {
    console.error("chat error:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";

    if (errorMessage.includes("Invalid API Key")) {
      sendJson(response, 401, { error: "Invalid API key" });
      return;
    }

    sendJson(response, 500, { error: "Failed to process message" });
  }
});

// ============================================
// TEST API KEY ENDPOINT
// ============================================

export const testKey = functions.https.onRequest(async (request, response) => {
  if (request.method === "OPTIONS") {
    response.set(corsHeaders);
    response.status(204).send("");
    return;
  }

  try {
    const { apiKey } = request.body;

    if (!apiKey) {
      sendJson(response, 400, { error: "API key is required" });
      return;
    }

    const client = new Anthropic({ apiKey });
    const result = await client.messages.create({
      model: "claude-3-5-haiku-20241022",
      max_tokens: 10,
      messages: [{ role: "user", content: "Hi" }],
    });

    if (result.id) {
      sendJson(response, 200, { valid: true });
    } else {
      sendJson(response, 400, { valid: false });
    }
  } catch (error) {
    console.error("testKey error:", error);
    const errorMessage = error instanceof Error ? error.message : "";

    if (errorMessage.includes("Invalid API Key") || errorMessage.includes("invalid x-api-key")) {
      sendJson(response, 401, { valid: false, error: "Invalid API key" });
      return;
    }

    sendJson(response, 500, { valid: false, error: "Failed to validate" });
  }
});

// ============================================
// GOOGLE OAUTH ENDPOINTS
// ============================================

export const googleAuth = functions.https.onRequest(async (request, response) => {
  // Handle CORS preflight
  if (request.method === "OPTIONS") {
    response.set(corsHeaders);
    response.status(204).send("");
    return;
  }

  // Verify user is authenticated before starting OAuth
  const user = await verifyAuth(request);
  if (!user) {
    sendJson(response, 401, { error: "Unauthorized - please sign in first" });
    return;
  }

  const { service, scopes } = request.query;

  const clientId = googleClientId.value();
  if (!clientId) {
    sendJson(response, 500, { error: "Google OAuth not configured" });
    return;
  }

  if (!service || !scopes) {
    sendJson(response, 400, { error: "Missing parameters" });
    return;
  }

  // Use the googleCallback function URL for the callback
  const projectId = process.env.GCLOUD_PROJECT || process.env.FIREBASE_PROJECT_ID;
  const callbackUri = `https://us-central1-${projectId}.cloudfunctions.net/googleCallback`;

  console.log("OAuth request - service:", service, "projectId:", projectId);
  console.log("OAuth redirect_uri:", callbackUri);
  console.log("OAuth scopes:", scopes);

  const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authUrl.searchParams.set("client_id", clientId);
  authUrl.searchParams.set("redirect_uri", callbackUri);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", scopes as string);
  authUrl.searchParams.set("access_type", "offline");
  authUrl.searchParams.set("prompt", "consent");
  // Include user ID in state so callback knows which user to update
  authUrl.searchParams.set("state", JSON.stringify({ service, uid: user.uid }));

  console.log("Full auth URL:", authUrl.toString());

  // Return JSON with auth URL so frontend can redirect
  sendJson(response, 200, { authUrl: authUrl.toString() });
});

export const googleCallback = functions.https.onRequest(async (request, response) => {
  // Note: No auth verification here - Google redirects browser directly to this URL
  // User ID is passed through the state parameter from googleAuth

  try {
    const { code, state, error } = request.query;

    if (error) {
      console.error("OAuth error from Google:", error);
      response.redirect(`https://assistant-raffi.web.app/config?error=${error}`);
      return;
    }

    if (!code || !state) {
      console.error("Missing code or state in callback");
      response.redirect("https://assistant-raffi.web.app/config?error=missing_params");
      return;
    }

    // Extract service and user ID from state
    const { service, uid } = JSON.parse(state as string);

    if (!uid) {
      console.error("No user ID in state parameter");
      response.redirect("https://assistant-raffi.web.app/config?error=invalid_state");
      return;
    }

    // Use the same redirect URI that was used in googleAuth
    const projectId = process.env.GCLOUD_PROJECT || process.env.FIREBASE_PROJECT_ID;
    const redirectUri = `https://us-central1-${projectId}.cloudfunctions.net/googleCallback`;

    // Exchange code for tokens
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code: code as string,
        client_id: googleClientId.value(),
        client_secret: googleClientSecret.value(),
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenResponse.ok) {
      const errorData = await tokenResponse.text();
      console.error("Token exchange failed:", errorData);
      response.redirect("https://assistant-raffi.web.app/config?error=token_exchange_failed");
      return;
    }

    const tokens = await tokenResponse.json();
    console.log("Tokens received for user:", uid, "service:", service);

    // Update user config with tokens
    const configRef = db.collection("users").doc(uid).collection("config").doc("settings");
    const configDoc = await configRef.get();
    const config = configDoc.data() || {};

    const serviceKey = service as "gmail" | "gdrive" | "gcalendar";
    const updatedMcpServers = {
      ...config.mcpServers,
      [serviceKey]: {
        ...config.mcpServers?.[serviceKey],
        enabled: true,
        authenticated: true,
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token,
        tokenExpiry: Date.now() + tokens.expires_in * 1000,
      },
    };

    await configRef.set({ mcpServers: updatedMcpServers }, { merge: true });

    response.redirect(`https://assistant-raffi.web.app/config?success=${service}_connected`);
  } catch (error) {
    console.error("googleCallback error:", error);
    response.redirect("https://assistant-raffi.web.app/config?error=callback_failed");
  }
});

// ============================================
// MEMORY ENDPOINTS
// ============================================

export const clearMemory = functions.https.onRequest(async (request, response) => {
  if (request.method === "OPTIONS") {
    response.set(corsHeaders);
    response.status(204).send("");
    return;
  }

  const user = await verifyAuth(request);
  if (!user) {
    sendJson(response, 401, { error: "Unauthorized" });
    return;
  }

  try {
    // Delete all conversations
    const convsRef = db.collection("users").doc(user.uid).collection("conversations");
    const convs = await convsRef.get();

    const batch = db.batch();
    for (const conv of convs.docs) {
      // Delete messages in conversation
      const messagesRef = conv.ref.collection("messages");
      const messages = await messagesRef.get();
      messages.docs.forEach((msg) => batch.delete(msg.ref));
      batch.delete(conv.ref);
    }

    // Delete memories
    const memoriesRef = db.collection("users").doc(user.uid).collection("memory");
    const memories = await memoriesRef.get();
    memories.docs.forEach((mem) => batch.delete(mem.ref));

    await batch.commit();

    sendJson(response, 200, { success: true, message: "Memory cleared" });
  } catch (error) {
    console.error("clearMemory error:", error);
    sendJson(response, 500, { error: "Failed to clear memory" });
  }
});
