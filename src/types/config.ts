export interface AppConfig {
  // API Keys
  anthropicApiKey: string;

  // Firebase Config
  firebase: {
    apiKey: string;
    authDomain: string;
    projectId: string;
    storageBucket: string;
    messagingSenderId: string;
    appId: string;
  };

  // Model Settings
  models: {
    reasoningModel: string;
    taskModel: string;
    temperature: number;
    maxTokens: number;
  };

  // MCP Server Settings
  mcpServers: {
    gmail: McpServerConfig;
    gdrive: McpServerConfig;
    gcalendar: McpServerConfig;
  };

  // Memory Settings
  memory: {
    enabled: boolean;
    retentionDays: number;
    autoSummarize: boolean;
    maxConversationLength: number;
  };
}

export interface McpServerConfig {
  enabled: boolean;
  authenticated: boolean;
  accessToken?: string;
  refreshToken?: string;
  tokenExpiry?: number;
  scopes: string[];
}

export const DEFAULT_CONFIG: AppConfig = {
  anthropicApiKey: "",
  firebase: {
    apiKey: "",
    authDomain: "",
    projectId: "",
    storageBucket: "",
    messagingSenderId: "",
    appId: "",
  },
  models: {
    reasoningModel: "claude-sonnet-4-20250514",
    taskModel: "claude-3-5-haiku-20241022",
    temperature: 0.7,
    maxTokens: 4096,
  },
  mcpServers: {
    gmail: {
      enabled: false,
      authenticated: false,
      scopes: [
        "https://www.googleapis.com/auth/gmail.send",
        "https://www.googleapis.com/auth/gmail.readonly",
      ],
    },
    gdrive: {
      enabled: false,
      authenticated: false,
      scopes: [
        "https://www.googleapis.com/auth/drive.readonly",
        "https://www.googleapis.com/auth/drive.file",
      ],
    },
    gcalendar: {
      enabled: false,
      authenticated: false,
      scopes: [
        "https://www.googleapis.com/auth/calendar.readonly",
        "https://www.googleapis.com/auth/calendar.events",
      ],
    },
  },
  memory: {
    enabled: true,
    retentionDays: 30,
    autoSummarize: true,
    maxConversationLength: 50,
  },
};

export const AVAILABLE_MODELS = {
  reasoning: [
    { id: "claude-sonnet-4-20250514", name: "Claude Sonnet 4 (Recommended)" },
    { id: "claude-opus-4-20250514", name: "Claude Opus 4 (Most capable)" },
    { id: "claude-3-5-sonnet-20241022", name: "Claude 3.5 Sonnet" },
  ],
  task: [
    { id: "claude-3-5-haiku-20241022", name: "Claude 3.5 Haiku (Fastest)" },
    { id: "claude-sonnet-4-20250514", name: "Claude Sonnet 4" },
    { id: "claude-3-5-sonnet-20241022", name: "Claude 3.5 Sonnet" },
  ],
};
