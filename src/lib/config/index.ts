import { getConfig } from "@/lib/firebase/firestore";
import { isFirebaseConfigured } from "@/lib/firebase/config";
import { loadLocalConfig } from "./local-storage";
import { AppConfig, DEFAULT_CONFIG, McpServerConfig } from "@/types/config";

/**
 * Deep merge saved config with defaults to ensure all nested properties exist
 */
function mergeConfig(saved: Partial<AppConfig> | null): AppConfig {
  if (!saved) return DEFAULT_CONFIG;

  // Deep merge mcpServers to preserve scopes and other defaults
  const mcpServers = saved.mcpServers
    ? {
        gmail: { ...DEFAULT_CONFIG.mcpServers.gmail, ...saved.mcpServers.gmail } as McpServerConfig,
        gdrive: { ...DEFAULT_CONFIG.mcpServers.gdrive, ...saved.mcpServers.gdrive } as McpServerConfig,
        gcalendar: { ...DEFAULT_CONFIG.mcpServers.gcalendar, ...saved.mcpServers.gcalendar } as McpServerConfig,
      }
    : DEFAULT_CONFIG.mcpServers;

  return {
    ...DEFAULT_CONFIG,
    ...saved,
    firebase: { ...DEFAULT_CONFIG.firebase, ...saved.firebase },
    models: { ...DEFAULT_CONFIG.models, ...saved.models },
    mcpServers,
    memory: { ...DEFAULT_CONFIG.memory, ...saved.memory },
  };
}

/**
 * Load configuration from available sources.
 * Priority: Firebase (if configured) -> Local storage -> Defaults
 */
export async function getAppConfig(): Promise<AppConfig> {
  let savedConfig = null;

  // Try Firebase first if configured
  if (isFirebaseConfigured()) {
    savedConfig = await getConfig();
  }

  // Fallback to local storage
  if (!savedConfig) {
    savedConfig = await loadLocalConfig();
  }

  // Deep merge with defaults
  return mergeConfig(savedConfig);
}

/**
 * Get the API key from config or environment
 */
export async function getApiKey(): Promise<string | null> {
  const config = await getAppConfig();
  return config.anthropicApiKey || process.env.ANTHROPIC_API_KEY || null;
}
