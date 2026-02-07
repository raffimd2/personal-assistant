import { promises as fs } from "fs";
import path from "path";
import { AppConfig, DEFAULT_CONFIG } from "@/types/config";

const CONFIG_DIR = path.join(process.cwd(), ".config");
const CONFIG_FILE = path.join(CONFIG_DIR, "app-config.json");

async function ensureConfigDir() {
  try {
    await fs.mkdir(CONFIG_DIR, { recursive: true });
  } catch (error) {
    // Directory might already exist
  }
}

export async function loadLocalConfig(): Promise<Partial<AppConfig> | null> {
  try {
    await ensureConfigDir();
    const data = await fs.readFile(CONFIG_FILE, "utf-8");
    return JSON.parse(data);
  } catch (error) {
    // File doesn't exist yet, return null
    return null;
  }
}

export async function saveLocalConfig(config: Partial<AppConfig>): Promise<boolean> {
  try {
    await ensureConfigDir();

    // Load existing config and merge
    const existing = await loadLocalConfig();
    const merged = { ...existing, ...config, updatedAt: new Date().toISOString() };

    await fs.writeFile(CONFIG_FILE, JSON.stringify(merged, null, 2), "utf-8");
    return true;
  } catch (error) {
    console.error("Error saving local config:", error);
    return false;
  }
}

export async function getFullConfig(): Promise<AppConfig> {
  const localConfig = await loadLocalConfig();
  return { ...DEFAULT_CONFIG, ...localConfig };
}
