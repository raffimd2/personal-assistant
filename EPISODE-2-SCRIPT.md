# AI Agents Demystified - Episode 2
## "Building a Multi-Agent Personal Assistant with Claude AI"
### GenAI Mentor Series | Hosts: Raffi & Sreeja

---

## COLD OPEN (Before Intro)

**[Screen: A live demo of the Personal Assistant chat interface. Someone types "What's on my calendar today?" and the assistant responds with actual calendar events, showing the tool usage indicator spinning and completing.]**

**Raffi:** What if I told you that in the next 30 minutes, you'll understand exactly how to build an AI assistant that reads your emails, manages your calendar, and remembers your preferences -- all by writing code you can actually follow?

**Sreeja:** And the best part? You don't need a PhD in machine learning. If you know basic TypeScript, you're good to go.

**[Intro music / GenAI Mentor title card]**

---

## SEGMENT 1: WELCOME & RECAP (~2 min)

**Sreeja:** Welcome back to AI Agents Demystified! I'm Sreeja...

**Raffi:** ...and I'm Raffi. If you watched Episode 1, you already know what AI agents are and how autonomy works -- the idea that an agent can observe, think, and act on its own.

**Sreeja:** Right, and in Episode 1 we talked a lot about the theory. But I remember thinking -- OK, that all makes sense conceptually, but what does it actually look like in code? Like, how do you go from "an agent that can use tools" to a real working application?

**Raffi:** And that's exactly what we're going to do today. We're going to open up a real project -- a Personal Assistant that I built -- and walk through every layer, line by line. No black boxes, no hand-waving.

**Sreeja:** So by the end of this episode, if someone pauses the video and opens their code editor, they could actually start building something like this?

**Raffi:** Absolutely. All the code is on our GitHub. But more importantly, you'll understand the *patterns* -- because once you get how this works, you can build any kind of agent. A customer support agent, a research assistant, a coding helper -- the architecture is the same.

**Sreeja:** Love it. So where do we start?

---

## SEGMENT 2: THE BIG PICTURE (~4 min)

**Raffi:** Let me tell you a quick story. Every morning I wake up, I check my email, look at my calendar, maybe search for a document I need for a meeting. That's like 15 minutes of context-switching between apps. I thought -- what if I just had one interface where I type "What's happening today?" and it does all of that for me?

**Sreeja:** So instead of you going to Gmail, then Google Calendar, then Google Drive separately...

**Raffi:** Exactly. The AI agent does it. You talk to it like a human assistant, and it figures out which tools to use behind the scenes.

**Sreeja:** OK, so give me the 30-second overview. What's the tech stack?

**Raffi:** Let me show you.

**[Screen: Show the architecture diagram]**

```
                    +-------------------+
                    |   React Frontend  |   (Next.js 15 + Tailwind)
                    |   Chat Interface  |
                    +--------+----------+
                             |
                             | REST API
                             v
                    +-------------------+
                    | Firebase Cloud     |   (Node.js Cloud Functions)
                    | Functions          |
                    +--------+----------+
                             |
                    +--------v----------+
                    |   Agent Core      |   (Anthropic Claude SDK)
                    |                   |
                    |  +-- Tools -----+ |
                    |  | Gmail API    | |
                    |  | Calendar API | |
                    |  | Drive API    | |
                    |  | Memory       | |
                    |  +--------------+ |
                    +--------+----------+
                             |
                    +--------v----------+
                    |   Firestore DB    |   (Conversations, Memory, Config)
                    +-------------------+
```

**Raffi:** So, four layers. The **frontend** is a React chat app built with Next.js. The **backend** is Firebase Cloud Functions -- serverless, so no server management. The **brain** is Claude, Anthropic's AI model, connected through their SDK. And the **persistence** layer is Firestore for conversations, memory, and config.

**Sreeja:** And the "multi-agent" part? I don't see multiple agents in the diagram.

**Raffi:** Great observation. So here's the thing -- when we say "multi-agent" in this context, it's not about having five separate AI models running. It's about a single AI orchestrator that has access to multiple specialized tools. Each tool is like a specialist agent. Gmail is your email specialist, Calendar is your scheduling specialist, Drive is your document specialist, and Memory is your recall specialist. The AI decides which specialist to call and when.

**Sreeja:** Oh! So the AI model is like the manager, and the tools are the team members.

**Raffi:** Exactly. And the beauty is -- Claude doesn't just call one tool and stop. It can call multiple tools in sequence. It might read your calendar, realize you have a meeting, search your Drive for the meeting document, and then summarize it -- all in one conversation turn.

**Sreeja:** That's the "agentic loop" we talked about in Episode 1!

**Raffi:** Exactly. Let's see it in code.

---

## SEGMENT 3: PROJECT STRUCTURE WALKTHROUGH (~3 min)

**[Screen: VS Code file explorer showing the project tree]**

**Sreeja:** Before we dive into the code, can you walk us through how the project is organized? I think that helps people know where to look.

**Raffi:** Sure. Let me open the project.

**[Screen: Highlight each folder as Raffi mentions it]**

```
personal-assistant/
  src/
    app/              <-- Next.js pages (chat, login, config)
    components/       <-- React UI components
    lib/
      agent/          <-- THE BRAIN - agent orchestration + tools
      memory/         <-- 3-tier memory system
      mcp/            <-- Tool definitions for Google services
      firebase/       <-- Database operations
      config/         <-- Configuration management
      toon/           <-- Token-efficient data format
    types/            <-- TypeScript interfaces
  functions/          <-- Firebase Cloud Functions (production backend)
```

**Raffi:** The most important folder is `src/lib/agent/`. That's where the magic happens. Everything else is supporting infrastructure.

**Sreeja:** I notice there's both a `src/lib/agent/` and a `functions/src/`. What's the difference?

**Raffi:** Great question. The `src/lib/agent/` folder is our client-side agent code that works during local development. The `functions/src/index.ts` is the production backend that runs on Firebase Cloud Functions. They do similar things, but the Cloud Functions version is the real one that handles authentication, token refresh, and actual Google API calls. Think of it as: `src/lib/` is the blueprint, `functions/` is the factory.

**Sreeja:** Got it. So in production, everything flows through Cloud Functions?

**Raffi:** Exactly.

---

## SEGMENT 4: THE AGENT CORE - The Brain of the System (~8 min)

**Sreeja:** OK, let's look at the brain. Show me the code that makes this thing think.

**Raffi:** Let's open the heart of the system.

**[Screen: Open `src/lib/agent/index.ts`]**

**Raffi:** Here's our `PersonalAssistantAgent` class. Look at how clean it is:

```typescript
export class PersonalAssistantAgent {
  private client: Anthropic;
  private config: AppConfig;

  constructor(apiKey: string, config: AppConfig) {
    this.client = new Anthropic({ apiKey });
    this.config = config;
  }
```

**Raffi:** Two things. An Anthropic client, and a config object. That's all the agent needs to be born.

**Sreeja:** That's it? I expected something much more complicated.

**Raffi:** That's the beauty of building on top of a powerful foundation model. The intelligence is in Claude. Our job is to give it the right context and the right tools. Now let me show you the `chat` method -- this is where a user's message gets processed:

```typescript
async chat(userMessage: string, conversationId: string, history: Message[] = []): Promise<AgentResponse> {
    const toolsUsed: ToolUsage[] = [];

    // Step 1: Build context from memory
    const memories = await getAllMemories();
    const memoryContext = formatMemoriesForContext(memories);

    // Step 2: Get recent session messages
    const sessionMessages = getRecentMessages(conversationId);
    const historyContext = formatConversationHistory(
      history.length > 0 ? history : sessionMessages
    );

    // Step 3: Build system prompt with context
    const systemPrompt = buildSystemPrompt({
      memoryContext,
      historyContext,
      mcpEnabled: {
        gmail: this.config.mcpServers.gmail.enabled && this.config.mcpServers.gmail.authenticated,
        gdrive: this.config.mcpServers.gdrive.enabled && this.config.mcpServers.gdrive.authenticated,
        gcalendar: this.config.mcpServers.gcalendar.enabled && this.config.mcpServers.gcalendar.authenticated,
      },
    });

    // Step 4: Get available tools
    const tools = [
      ...getToolDefinitions(),
      ...getMcpToolDefinitions(this.config.mcpServers),
    ];
```

**Sreeja:** Wait, let me make sure I understand this. Before Claude even sees the user's message, you're loading up all this context?

**Raffi:** Exactly! Think of it like this. Imagine you're a new employee starting at a company. On your first day, someone hands you a folder that says: "Here's what this person likes, here's what we talked about last week, and here are the tools on your desk." That's what we're doing for Claude on every single message.

**Sreeja:** So the memory context is like the employee's notes from past interactions...

**Raffi:** The history context is the recent conversation thread...

**Sreeja:** And the tools are like the phone on the desk -- "you can call Gmail, you can call Calendar..."

**Raffi:** Right! And notice this line -- `mcpEnabled`. We only tell Claude about tools that the user has actually connected. If you haven't linked your Gmail, Claude doesn't even know Gmail exists. No point confusing it with tools it can't use.

**Sreeja:** Smart. OK, so now Claude has all this context. What happens next?

**Raffi:** Now we make the API call:

```typescript
    let response = await this.client.messages.create({
      model: this.config.models.taskModel,
      max_tokens: this.config.models.maxTokens,
      system: systemPrompt,
      messages,
      tools: tools.length > 0 ? tools : undefined,
    });
```

**Raffi:** We send the system prompt, the conversation messages, and the tool definitions. Claude looks at all of this and makes a decision: "Should I respond with text, or should I use a tool?"

**Sreeja:** And how do we know which one it chose?

**Raffi:** That's the next part -- the **agentic loop**. This is the most important pattern in the entire codebase:

```typescript
    // Handle tool use loop
    while (response.stop_reason === "tool_use") {
      const toolUseBlocks = response.content.filter(
        (block): block is Anthropic.ToolUseBlock => block.type === "tool_use"
      );

      const toolResults: Anthropic.ToolResultBlockParam[] = [];

      for (const toolUse of toolUseBlocks) {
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
        } catch (error) {
          toolResults.push({
            type: "tool_result",
            tool_use_id: toolUse.id,
            content: `Error: ${error instanceof Error ? error.message : "Unknown error"}`,
            is_error: true,
          });
        }
      }

      // Send tool results back to Claude and get next response
      response = await this.client.messages.create({
        model: this.config.models.taskModel,
        max_tokens: this.config.models.maxTokens,
        system: systemPrompt,
        messages: [
          ...messages,
          { role: "assistant", content: response.content },
          { role: "user", content: toolResults },
        ],
        tools: tools.length > 0 ? tools : undefined,
      });
    }
```

**Sreeja:** OK, walk me through this slowly. This `while` loop...

**Raffi:** So here's what's happening. Claude responds. If its `stop_reason` is `"tool_use"`, that means Claude is saying: "I need to use a tool before I can give you my final answer." So we:

1. Extract which tools Claude wants to call
2. Actually execute those tools -- call the Gmail API, hit the Calendar, whatever
3. Collect the results
4. Send those results *back* to Claude as if the user said "here are your tool results"
5. Claude looks at the results and decides again: "Do I need another tool, or can I answer now?"

**Sreeja:** And the loop keeps going until Claude says "OK, I have enough information, here's my text answer."

**Raffi:** Exactly. And notice we handle errors gracefully -- if a tool fails, we send the error back to Claude with `is_error: true`. Claude can then decide what to do. Maybe it tries a different approach, or it tells the user "Sorry, I couldn't access your email right now."

**Sreeja:** That's really elegant. So Claude is genuinely making decisions in a loop. It's not a pre-scripted workflow.

**Raffi:** Right. That's the difference between a chatbot and an agent. A chatbot follows a script. An agent reasons about what to do next.

---

## SEGMENT 5: TOOLS - Teaching the Agent New Skills (~6 min)

**Sreeja:** So we saw that the agent calls tools. Let's see how those tools are actually defined.

**Raffi:** Let's start with the built-in tools -- memory.

**[Screen: Open `src/lib/agent/tools/custom-tools.ts`]**

```typescript
export function getToolDefinitions(): Anthropic.Tool[] {
  return [
    {
      name: "save_memory",
      description: "Save important information about the user for future reference.
        Use this when the user shares preferences, facts about themselves,
        or instructions for how they want things done.",
      input_schema: {
        type: "object",
        properties: {
          content: {
            type: "string",
            description: "The information to remember",
          },
          type: {
            type: "string",
            enum: ["preference", "fact", "instruction"],
            description: "The type of information",
          },
        },
        required: ["content", "type"],
      },
    },
    // ... recall_memory tool
  ];
}
```

**Sreeja:** So this is literally telling Claude: "Hey, you have a tool called `save_memory`. Here's what it does and what inputs it needs."

**Raffi:** Exactly. And here's the key insight -- that `description` field is incredibly important. It's not just documentation for developers. Claude *reads* this description to decide when to use the tool. If you write a vague description, Claude won't know when to call it.

**Sreeja:** So the description is like the job description you give to your employee: "Here's when you should do this task."

**Raffi:** Perfect analogy. And look at the `type` field with the enum: `["preference", "fact", "instruction"]`. This tells Claude there are exactly three categories. So when a user says "I prefer morning meetings," Claude categorizes that as a `preference` and saves it.

**Sreeja:** And then on the next conversation, when the user says "Schedule a meeting for me," the agent recalls that preference and suggests morning slots?

**Raffi:** Exactly! Now let's look at how tools get executed:

```typescript
export async function executeToolCall(
  toolName: string,
  input: Record<string, unknown>,
  config: AppConfig
): Promise<unknown> {
  if (toolName === "save_memory") {
    const content = input.content as string;
    const type = input.type as "preference" | "fact" | "instruction";
    // ... save to Firestore
    return { success: true, message: "Information saved successfully" };
  }

  if (toolName === "recall_memory") {
    const memories = await getAllMemories();
    return { memories: memories.map(m => ({
      type: m.type, content: m.content, savedAt: m.createdAt
    }))};
  }

  // Handle Google service tools
  if (toolName.startsWith("gmail_") || toolName.startsWith("calendar_") || toolName.startsWith("drive_")) {
    return executeMcpTool(toolName, input, config);
  }

  throw new Error(`Unknown tool: ${toolName}`);
}
```

**Sreeja:** So it's basically a router. Claude says "I want to call `save_memory`," your code looks at the tool name and routes it to the right function.

**Raffi:** Exactly. Simple pattern matching. And notice how the Google tools are grouped by prefix -- `gmail_`, `calendar_`, `drive_`. That keeps things organized as you add more tools.

**Sreeja:** Now what about the Google service tools? Those are the cool ones!

**Raffi:** Let me show you the MCP tool definitions.

**[Screen: Open `src/lib/mcp/tools.ts`]**

```typescript
export function getMcpToolDefinitions(mcpServers: AppConfig["mcpServers"]): Anthropic.Tool[] {
  const tools: Anthropic.Tool[] = [];

  if (mcpServers.gmail.enabled && mcpServers.gmail.authenticated) {
    tools.push(
      {
        name: "gmail_send",
        description: "Send an email via Gmail. Always confirm with the user before sending.",
        input_schema: {
          type: "object",
          properties: {
            to: { type: "string", description: "Recipient email address" },
            subject: { type: "string", description: "Email subject line" },
            body: { type: "string", description: "Email body content" },
          },
          required: ["to", "subject", "body"],
        },
      },
      // ... gmail_read, gmail_search
    );
  }

  if (mcpServers.gcalendar.enabled && mcpServers.gcalendar.authenticated) {
    tools.push(
      // ... calendar_list, calendar_create, calendar_check_conflicts
    );
  }

  // ... Google Drive tools
  return tools;
}
```

**Raffi:** See the pattern? First check: is the service enabled? Second check: is it authenticated? Only then do we register those tools. Claude literally can't try to read your email if you haven't connected Gmail.

**Sreeja:** That's a nice safety feature. And I noticed something in the Gmail send description -- "Always confirm with the user before sending." Does Claude actually follow that?

**Raffi:** Yes! That's the power of good prompt engineering. When Claude sees that instruction in the tool description, it will draft the email and ask "Should I send this?" before actually calling the send tool. The model respects these behavioral instructions.

**Sreeja:** That's a great safety guardrail.

---

## SEGMENT 6: THE MEMORY SYSTEM - Making the Agent Remember (~5 min)

**Sreeja:** Let's talk about memory. In Episode 1, we said that one of the key features of a truly autonomous agent is that it can remember things across conversations. How does that work here?

**Raffi:** So I designed a three-tier memory system, inspired by how human memory actually works.

**[Screen: Show diagram]**

```
    SHORT-TERM MEMORY          LONG-TERM MEMORY           EPISODIC MEMORY
    (Working Memory)           (Persistent Storage)       (Conversation History)

    In-memory Map              Firestore Database         Firestore Collection
    Last 10 messages           Preferences, Facts         Full conversations
    30-min TTL                 Instructionss              Auto-summarization
    Per-session                Permanent (30-day default) Searchable history
```

**Sreeja:** OK so short-term memory is like what I'm thinking about right now in this conversation...

**Raffi:** Right. Let me show you the code.

**[Screen: Open `src/lib/memory/short-term.ts`]**

```typescript
const sessions = new Map<string, SessionContext>();
const MAX_MESSAGES = 10;
const SESSION_TTL = 30 * 60 * 1000; // 30 minutes

interface SessionContext {
  messages: Message[];
  intent?: string;
  entities: Record<string, string>;
  lastActivity: Date;
}
```

**Raffi:** It's a simple in-memory Map. Each conversation gets its own session. We keep the last 10 messages, and after 30 minutes of inactivity, we clean it up. This is your "working memory" -- what happened recently in this conversation.

**Sreeja:** And the intent and entities fields?

**Raffi:** Those are for tracking what the user is trying to do. If someone says "Send an email to John about the project update," the intent is "send email" and the entities are `{recipient: "John", topic: "project update"}`. This helps maintain context across multiple turns.

**Sreeja:** So if I say "actually, make that about the budget review instead," the agent knows I'm still talking about the same email.

**Raffi:** Exactly. Now let's look at long-term memory.

**[Screen: Open `src/lib/memory/long-term.ts`]**

```typescript
export async function storePreference(content: string, source: string): Promise<string | null> {
  return saveMemory({
    type: "preference",
    content,
    source,
    createdAt: new Date(),
  });
}

export function formatMemoriesForContext(memories: UserMemory[]): string {
  const grouped = memories.reduce((acc, memory) => {
    if (!acc[memory.type]) acc[memory.type] = [];
    acc[memory.type].push(memory.content);
    return acc;
  }, {} as Record<string, string[]>);

  let context = "";
  if (grouped.preference?.length) {
    context += `\nUser Preferences:\n${grouped.preference.map(p => `- ${p}`).join("\n")}`;
  }
  if (grouped.fact?.length) {
    context += `\nKnown Facts:\n${grouped.fact.map(f => `- ${f}`).join("\n")}`;
  }
  // ...
  return context;
}
```

**Sreeja:** Oh, that's clever! So when the agent loads up memory, it groups it into categories and formats it as a nice readable list for Claude.

**Raffi:** Right. And this formatted context goes straight into the system prompt. So every time you chat, Claude sees something like:

```
User Preferences:
- Prefers morning meetings
- Likes concise email summaries

Known Facts:
- Works at Acme Corp
- Manager's name is Sarah
```

**Sreeja:** So it's like a cheat sheet that Claude reads before every conversation.

**Raffi:** Exactly. And the `episodic.ts` file handles full conversation history -- storing entire conversations, summarizing them, extracting key points. This is how the agent can say "remember last week when we discussed the project timeline?"

**[Screen: Open `src/lib/memory/episodic.ts`]**

```typescript
export function summarizeConversation(messages: Message[]): string {
  const userMessages = messages.filter(m => m.role === "user");
  const topics = userMessages.map(m => m.content.slice(0, 100)).join("; ");
  return `Conversation with ${messages.length} messages. Topics discussed: ${topics}`;
}

export function extractKeyPoints(messages: Message[]): string[] {
  const keyPoints: string[] = [];
  for (const message of messages) {
    if (message.role === "user" && message.content.includes("?")) {
      keyPoints.push(`User asked: ${message.content.slice(0, 100)}`);
    }
    if (message.toolsUsed?.length) {
      keyPoints.push(`Tools used: ${message.toolsUsed.map(t => t.name).join(", ")}`);
    }
  }
  return keyPoints;
}
```

**Sreeja:** So it pulls out questions that were asked and which tools were used. That's really useful for a quick recap.

**Raffi:** Right. Three tiers of memory, each serving a different purpose. Short-term for the current conversation, long-term for who the user is, and episodic for what you've done together in the past.

---

## SEGMENT 7: SYSTEM PROMPT ENGINEERING (~4 min)

**Sreeja:** We keep mentioning the "system prompt." I feel like that's the secret sauce. Can we look at how it's built?

**Raffi:** This is one of my favorite parts.

**[Screen: Open `src/lib/agent/prompts/builder.ts`]**

```typescript
export function buildSystemPrompt(context: PromptContext): string {
  const { memoryContext, historyContext, mcpEnabled } = context;

  const capabilities: string[] = ["memory_recall"];
  if (mcpEnabled.gmail) capabilities.push("email_management");
  if (mcpEnabled.gcalendar) capabilities.push("calendar_management");
  if (mcpEnabled.gdrive) capabilities.push("document_access");

  let prompt = `You are a Personal Assistant - an autonomous AI assistant
designed to help with personal productivity tasks.

## Your Role
You are a helpful, professional, and proactive assistant.

## Capabilities
${capabilities.map(c => `- ${c.replace(/_/g, " ")}`).join("\n")}

## Behavior Guidelines
1. Be concise but thorough in your responses
2. Always confirm before taking actions that send emails or modify calendars
3. Ask for clarification if requests are ambiguous
4. Proactively suggest relevant actions based on context
5. Reference past conversations when relevant
6. Use tools only when necessary to fulfill the user's request
```

**Sreeja:** So the prompt is literally a job description for the AI.

**Raffi:** It is! And notice how it's *dynamic*. The capabilities list changes based on what's connected. If you've only connected Gmail, the prompt only mentions email management. This is important because you don't want Claude hallucinating about calendar features if Calendar isn't even available.

**Sreeja:** And then the behavioral guidelines -- "Always confirm before sending emails." That's the guardrail we talked about.

**Raffi:** Exactly. And look at what comes next:

```typescript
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
```

**Raffi:** Each integration gets its own set of behavioral instructions. Gmail gets email etiquette. Calendar gets scheduling best practices. And these only appear when the integration is active.

**Sreeja:** So the system prompt is like a living document that adapts to the user's setup.

**Raffi:** Exactly. And at the end, we inject the user's memory context and recent conversation history. So when Claude reads the full prompt, it knows: who it is, what it can do, how to behave, what the user likes, and what was discussed recently.

**Sreeja:** That's really well thought out. The prompt is doing a lot of heavy lifting here.

**Raffi:** In my experience, 80% of agent quality comes from prompt engineering. The code patterns are important, but a well-crafted system prompt is what separates a mediocre agent from a great one.

---

## SEGMENT 8: THE PRODUCTION BACKEND (~5 min)

**Sreeja:** OK so we've been looking at the client-side agent code. But in production, things work a bit differently, right?

**Raffi:** Right. In production, everything goes through Firebase Cloud Functions. Let me show you the main chat endpoint.

**[Screen: Open `functions/src/index.ts` and scroll to the `chat` function]**

```typescript
export const chat = functions.https.onRequest(async (request, response) => {
  // Step 1: Verify the user is authenticated
  const user = await verifyAuth(request);
  if (!user) {
    sendJson(response, 401, { error: "Unauthorized" });
    return;
  }

  // Step 2: Load user's config from Firestore
  const configDoc = await db.collection("users").doc(user.uid)
    .collection("config").doc("settings").get();
  const config = configDoc.data() || {};

  // Step 3: Initialize Claude client
  const apiKey = config.anthropicApiKey || anthropicApiKey.value();
  const client = new Anthropic({ apiKey });

  // Step 4: Build tools based on what's connected
  const tools = getTools(config.mcpServers || {});

  // Step 5: The same agentic loop we saw before!
  let result = await client.messages.create({ ... });

  let iterations = 0;
  while (result.stop_reason === "tool_use" && iterations < 10) {
    iterations++;
    // Execute tools, send results back, get next response
    // ...
  }

  // Step 6: Save conversation to Firestore
  await convRef.set({ title: message.slice(0, 50), updatedAt: ... });
});
```

**Sreeja:** So the pattern is the same -- but now it's wrapped in authentication and database persistence.

**Raffi:** Exactly. And notice `iterations < 10`. That's a safety limit. We don't want the agent getting stuck in an infinite loop of tool calls. Ten iterations is more than enough for any reasonable task.

**Sreeja:** What about the actual Google API calls? How does the agent actually read a real email?

**Raffi:** Let me show you:

```typescript
async function listEmails(accessToken: string, maxResults = 10, query = "") {
  const url = new URL("https://gmail.googleapis.com/gmail/v1/users/me/messages");
  url.searchParams.set("maxResults", maxResults.toString());
  if (query) url.searchParams.set("q", query);

  const response = await fetch(url.toString(), {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  const data = await response.json();

  // Get details for each message
  const messages = [];
  for (const msg of data.messages.slice(0, maxResults)) {
    const detail = await fetch(
      `https://gmail.googleapis.com/gmail/v1/users/me/messages/${msg.id}?format=metadata`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    // Extract subject, from, date, snippet...
    messages.push({ id, subject, from, date, snippet });
  }

  return { emails: messages, totalCount: data.resultSizeEstimate };
}
```

**Sreeja:** So it's just standard REST API calls to Google's APIs, using an OAuth access token.

**Raffi:** Exactly. Nothing magical. The magic is in the orchestration -- Claude deciding *when* to make these calls and *what to do* with the results. The API calls themselves are straightforward.

**Sreeja:** And how does the OAuth token get there in the first place?

**Raffi:** Great question. There's a whole OAuth flow. When a user clicks "Connect Gmail" in the settings page, we redirect them to Google's OAuth consent screen. Google sends back an authorization code, we exchange it for tokens, and store them securely in Firestore. There's even automatic token refresh when tokens expire:

```typescript
async function getValidAccessToken(mcpServer) {
  if (mcpServer.tokenExpiry && Date.now() > mcpServer.tokenExpiry - 300000) {
    // Token expired or about to expire (5-min buffer)
    return await refreshGoogleToken(mcpServer.refreshToken);
  }
  return mcpServer.accessToken;
}
```

**Sreeja:** The 5-minute buffer is nice -- preemptively refresh before it actually expires.

**Raffi:** Exactly. No one wants their assistant to fail mid-task because a token expired.

---

## SEGMENT 9: THE FRONTEND - Chat Experience (~4 min)

**Sreeja:** Let's talk about the user experience. What does the chat interface look like?

**Raffi:** Let me show you.

**[Screen: Open `src/app/chat/page.tsx`]**

**Raffi:** The chat page is structured like any modern messaging app:

```typescript
function ChatContent() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string>("");

  const handleSendMessage = async (content: string) => {
    // Add user message to UI immediately
    const userMessage: Message = {
      id: uuidv4(),
      role: "user",
      content,
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);

    // Send to backend
    const data = await apiCall(endpoint, {
      method: "POST",
      body: JSON.stringify({
        message: content,
        conversationId,
        history: messages.slice(-10),  // Last 10 messages for context
      }),
    });

    // Add assistant response to UI
    const assistantMessage: Message = {
      id: uuidv4(),
      role: "assistant",
      content: data.response,
      toolsUsed: data.toolsUsed?.map(tool => ({
        name: tool,
        status: "completed",
      })),
    };
    setMessages(prev => [...prev, assistantMessage]);
  };
```

**Sreeja:** I see -- the user's message appears instantly in the UI, then the backend processes it, and the response gets added when it comes back.

**Raffi:** Right. That `messages.slice(-10)` is important. We send the last 10 messages as history, so Claude has conversation context but we don't blow up the token count.

**Sreeja:** And I see `toolsUsed` in the response. How does that show up in the UI?

**[Screen: Open `src/components/chat/ToolUsageDisplay.tsx`]**

**Raffi:** We have a nice component for that:

```typescript
const toolIcons: Record<string, React.ComponentType> = {
  gmail: Mail,
  calendar: Calendar,
  drive: FileText,
  search: Search,
};

export function ToolUsageDisplay({ tools }: { tools: ToolUsage[] }) {
  return (
    <div className="mt-2 space-y-1">
      {tools.map((tool) => {
        const Icon = toolIcons[tool.name] || Wrench;
        const StatusIcon = statusIcons[tool.status];
        return (
          <div className="flex items-center gap-2 text-xs rounded-lg bg-muted/50">
            <Icon className="w-3.5 h-3.5" />
            <span>{tool.name}</span>
            <StatusIcon className={tool.status === "completed" ? "text-green-500" : ""} />
          </div>
        );
      })}
    </div>
  );
}
```

**Sreeja:** So when the assistant reads your email, you see a little Gmail icon with a green checkmark. That's transparent -- you know exactly what the agent did.

**Raffi:** Transparency is huge for trust. Users need to see what tools were used, especially when the agent is accessing their personal data.

**Sreeja:** And the welcome screen has those nice suggestion cards?

**Raffi:** Yep -- "Check my emails," "Today's schedule," "Find documents," "Help me draft." One click and it sends that prompt. Lowers the barrier for first-time users.

---

## SEGMENT 10: TOON FORMAT - A TOKEN EFFICIENCY TRICK (~2 min)

**Sreeja:** Before we wrap up, I noticed something in the codebase called "TOON." What is that?

**Raffi:** So TOON stands for Token-Oriented Object Notation. It's a data format I implemented that's optimized for LLM context.

**[Screen: Open `src/lib/toon/index.ts`]**

**Raffi:** The problem with JSON is it wastes tokens on syntax -- all those curly braces, quotes, colons, commas. When you're paying per token and have limited context windows, every token counts. TOON uses YAML-style indentation with CSV-style tabular data:

```
// JSON (lots of tokens):
{"memories": [{"type": "preference", "content": "morning meetings"},
              {"type": "fact", "content": "works at Acme"}]}

// TOON (fewer tokens):
memories[2]{type,content}:
  preference,morning meetings
  fact,works at Acme
```

**Sreeja:** That's significantly shorter! And it's still human-readable.

**Raffi:** Claims about 40% fewer tokens. For a system that sends memory context on every request, that adds up.

**Sreeja:** That's a neat optimization. Small thing, big impact over thousands of API calls.

---

## SEGMENT 11: PUTTING IT ALL TOGETHER (~3 min)

**Sreeja:** OK let's take a step back. Can you walk me through what happens end-to-end when I type "What meetings do I have tomorrow?"

**Raffi:** Sure, let's trace the full journey.

**[Screen: Show a flow diagram animating each step]**

1. **You type the message** in the React chat interface and hit Enter.

2. **The frontend** adds your message to the UI immediately, then sends a POST request to `/api/chat` with your message, conversation ID, and the last 10 messages.

3. **Firebase Cloud Function** receives it, verifies your auth token, loads your config from Firestore.

4. **System prompt gets built** -- your role, capabilities, behavioral rules, your saved preferences, and recent chat history are all assembled into one prompt.

5. **Tools are registered** -- since you've connected Google Calendar, the `calendar_list` and `calendar_create` tools are included.

6. **First Claude API call** -- Claude receives everything and thinks: "The user wants meetings for tomorrow. I have a calendar tool. Let me use it." Claude responds with `stop_reason: "tool_use"` and requests `list_calendar_events` with tomorrow's date range.

7. **Tool execution** -- Our code calls the Google Calendar API with your OAuth token, gets back your events.

8. **Results sent back to Claude** -- Claude receives the raw calendar data and now has enough info to respond.

9. **Claude generates a natural language response** -- "You have 3 meetings tomorrow: a team standup at 9 AM, a 1-on-1 with Sarah at 11 AM, and a project review at 2 PM."

10. **Response flows back** -- Cloud Function saves the conversation to Firestore and returns the response. The frontend displays it with a little Calendar icon showing the tool was used.

**Sreeja:** All of that happens in just a couple of seconds?

**Raffi:** Usually 2-4 seconds. Most of the time is the Claude API call. The Google API calls are fast.

**Sreeja:** And the user just sees a clean chat message. They don't need to know about any of this complexity.

**Raffi:** That's the whole point. The complexity is in the backend. The user experience is simple.

---

## SEGMENT 12: KEY TAKEAWAYS & CLOSING (~3 min)

**Sreeja:** Alright, let's recap what we learned today. If someone wants to build their own AI agent, what are the essential patterns?

**Raffi:** I'd say there are five key patterns:

**Pattern 1: The Agentic Loop.** Your agent calls the LLM, the LLM might request tools, you execute the tools, send results back, and loop until you get a final answer. That `while (response.stop_reason === "tool_use")` pattern is the foundation of every agent.

**Pattern 2: Dynamic Tool Registration.** Only give the agent tools it can actually use. Check that integrations are enabled and authenticated before registering tools.

**Pattern 3: Multi-Tier Memory.** Short-term for the current conversation, long-term for user identity and preferences, episodic for history. Each serves a different purpose.

**Pattern 4: Dynamic System Prompts.** Don't hardcode your prompt. Build it based on what's available, what the user's context is, and what behavioral rules apply. The prompt is a living document.

**Pattern 5: Transparency.** Show the user what tools were used. Build trust by being transparent about what the agent is doing with their data.

**Sreeja:** And for the tech stack? What would you recommend for someone starting out?

**Raffi:** Start simple. TypeScript, the Anthropic SDK, and any database. You don't need Firebase or Cloud Functions on day one. Build the agentic loop first, add tools second, add memory third, then worry about deployment.

**Sreeja:** That's great advice. So what's coming in Episode 3?

**Raffi:** In Episode 3, we're going to talk about **agent-to-agent communication** -- what happens when you have multiple AI agents that need to collaborate on a complex task. Think of it like a team of specialists working together.

**Sreeja:** Can't wait. If you made it this far, you're already ahead of 99% of developers who are still just using ChatGPT in a browser. Drop a comment and let us know what kind of agent you want to build.

**Raffi:** All the code from today's episode is on our GitHub -- link in the description. And if you haven't already, check out the live demo at genai-mentor.ai.

**Sreeja:** Thanks for watching! See you in Episode 3.

**Raffi:** Happy building!

**[Outro music / End card with links: GitHub repo, genai-mentor.ai, Episode 1 link]**

---

## PRODUCTION NOTES

### Screen Shares Needed
1. Live demo of the personal assistant (cold open)
2. Architecture diagram (Segment 2)
3. VS Code: file explorer / project structure (Segment 3)
4. VS Code: `src/lib/agent/index.ts` -- PersonalAssistantAgent class (Segment 4)
5. VS Code: `src/lib/agent/tools/custom-tools.ts` -- tool definitions (Segment 5)
6. VS Code: `src/lib/mcp/tools.ts` -- MCP tool definitions (Segment 5)
7. Memory tier diagram (Segment 6)
8. VS Code: `src/lib/memory/short-term.ts` (Segment 6)
9. VS Code: `src/lib/memory/long-term.ts` (Segment 6)
10. VS Code: `src/lib/agent/prompts/builder.ts` -- system prompt (Segment 7)
11. VS Code: `functions/src/index.ts` -- Cloud Function (Segment 8)
12. VS Code: `src/app/chat/page.tsx` -- chat page (Segment 9)
13. VS Code: `src/components/chat/ToolUsageDisplay.tsx` (Segment 9)
14. TOON format comparison (Segment 10)
15. End-to-end flow animation (Segment 11)

### Estimated Runtime
- Total: ~45-50 minutes (with natural conversation pacing)
- Can trim to 30-35 minutes by condensing Segments 8 and 9

### Thumbnail Suggestions
- Split screen: Raffi and Sreeja with code in the background
- Text overlay: "Build an AI Personal Assistant (Full Code Walkthrough)"
- Visual elements: Gmail + Calendar + AI brain icons

### Description Template
```
Episode 2 of AI Agents Demystified! In this episode, Raffi walks through the
complete code for building a multi-agent personal assistant powered by Claude AI.

What you'll learn:
- The agentic loop pattern (tool use cycle)
- Multi-tier memory system (short-term, long-term, episodic)
- Dynamic system prompt engineering
- Google OAuth integration (Gmail, Calendar, Drive)
- Token-efficient TOON format
- Production deployment with Firebase

Tech Stack: TypeScript, Next.js 15, Anthropic Claude SDK, Firebase, Firestore

Code: [GitHub link]
Live Demo: https://genai-mentor.ai
Episode 1: https://www.youtube.com/watch?v=G1k7a2jQgLU

#AIAgents #Claude #TypeScript #BuildWithAI #GenAIMentor
```
