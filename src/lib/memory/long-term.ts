import { saveMemory, getMemories } from "@/lib/firebase/firestore";
import { UserMemory } from "@/types";

export type MemoryType = "preference" | "fact" | "instruction";

export async function storePreference(
  content: string,
  source: string
): Promise<string | null> {
  return saveMemory({
    type: "preference",
    content,
    source,
    createdAt: new Date(),
  });
}

export async function storeFact(
  content: string,
  source: string
): Promise<string | null> {
  return saveMemory({
    type: "fact",
    content,
    source,
    createdAt: new Date(),
  });
}

export async function storeInstruction(
  content: string,
  source: string
): Promise<string | null> {
  return saveMemory({
    type: "instruction",
    content,
    source,
    createdAt: new Date(),
  });
}

export async function getPreferences(): Promise<UserMemory[]> {
  return getMemories("preference");
}

export async function getFacts(): Promise<UserMemory[]> {
  return getMemories("fact");
}

export async function getInstructions(): Promise<UserMemory[]> {
  return getMemories("instruction");
}

export async function getAllMemories(): Promise<UserMemory[]> {
  return getMemories();
}

export function formatMemoriesForContext(memories: UserMemory[]): string {
  if (memories.length === 0) return "";

  const grouped = memories.reduce(
    (acc, memory) => {
      if (!acc[memory.type]) acc[memory.type] = [];
      acc[memory.type].push(memory.content);
      return acc;
    },
    {} as Record<string, string[]>
  );

  let context = "";

  if (grouped.preference?.length) {
    context += `\nUser Preferences:\n${grouped.preference.map((p) => `- ${p}`).join("\n")}`;
  }

  if (grouped.fact?.length) {
    context += `\nKnown Facts:\n${grouped.fact.map((f) => `- ${f}`).join("\n")}`;
  }

  if (grouped.instruction?.length) {
    context += `\nCustom Instructions:\n${grouped.instruction.map((i) => `- ${i}`).join("\n")}`;
  }

  return context;
}
