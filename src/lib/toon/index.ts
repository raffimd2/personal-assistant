/**
 * TOON Format Utilities
 * Token-Oriented Object Notation for efficient LLM context
 *
 * TOON combines YAML's indentation-based structure with CSV-style tabular arrays
 * for ~40% fewer tokens than JSON while maintaining readability.
 */

export interface ToonObject {
  [key: string]: string | number | boolean | ToonObject | ToonArray;
}

export type ToonArray = (string | number | boolean | ToonObject)[];

/**
 * Encode a JavaScript object to TOON format
 */
export function encode(obj: ToonObject, indent: number = 0): string {
  const lines: string[] = [];
  const prefix = "  ".repeat(indent);

  for (const [key, value] of Object.entries(obj)) {
    if (Array.isArray(value)) {
      lines.push(encodeArray(key, value, indent));
    } else if (typeof value === "object" && value !== null) {
      lines.push(`${prefix}${key}:`);
      lines.push(encode(value as ToonObject, indent + 1));
    } else {
      lines.push(`${prefix}${key}: ${formatValue(value)}`);
    }
  }

  return lines.join("\n");
}

/**
 * Encode an array in TOON format
 */
function encodeArray(key: string, arr: ToonArray, indent: number): string {
  const prefix = "  ".repeat(indent);

  if (arr.length === 0) {
    return `${prefix}${key}[0]:`;
  }

  // Check if array contains uniform objects
  if (arr.every((item) => typeof item === "object" && item !== null && !Array.isArray(item))) {
    const objects = arr as ToonObject[];
    const fields = Object.keys(objects[0]);

    // Use tabular format for uniform objects
    const header = `${prefix}${key}[${arr.length}]{${fields.join(",")}}:`;
    const rows = objects.map((obj) =>
      `${prefix}  ${fields.map((f) => formatValue(obj[f])).join(",")}`
    );

    return [header, ...rows].join("\n");
  }

  // Simple array format for primitives
  if (arr.every((item) => typeof item !== "object")) {
    return `${prefix}${key}[${arr.length}]: ${arr.map(formatValue).join(",")}`;
  }

  // Mixed array - fall back to expanded format
  const lines = [`${prefix}${key}[${arr.length}]:`];
  for (const item of arr) {
    if (typeof item === "object" && item !== null) {
      lines.push(encode(item as ToonObject, indent + 1));
    } else {
      lines.push(`${prefix}  - ${formatValue(item)}`);
    }
  }

  return lines.join("\n");
}

/**
 * Format a primitive value for TOON
 */
function formatValue(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") {
    // Quote strings that contain special characters
    if (value.includes(",") || value.includes(":") || value.includes("\n")) {
      return `"${value.replace(/"/g, '\\"')}"`;
    }
    return value;
  }
  if (typeof value === "boolean") return value.toString();
  if (typeof value === "number") return value.toString();
  return String(value);
}

/**
 * Parse TOON format back to JavaScript object
 */
export function decode(toon: string): ToonObject {
  const lines = toon.split("\n").filter((line) => line.trim());
  return parseLines(lines, 0).result;
}

interface ParseResult {
  result: ToonObject;
  consumed: number;
}

function parseLines(lines: string[], startIndent: number): ParseResult {
  const result: ToonObject = {};
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const indent = getIndent(line);
    const content = line.trim();

    if (indent < startIndent) {
      break;
    }

    if (indent > startIndent) {
      i++;
      continue;
    }

    // Parse key-value or array
    const colonIdx = content.indexOf(":");
    if (colonIdx === -1) {
      i++;
      continue;
    }

    const keyPart = content.slice(0, colonIdx);
    const valuePart = content.slice(colonIdx + 1).trim();

    // Check for array notation
    const arrayMatch = keyPart.match(/^(\w+)\[(\d+)\](?:\{([^}]+)\})?$/);
    if (arrayMatch) {
      const [, key, countStr, fields] = arrayMatch;
      const count = parseInt(countStr);

      if (fields && count > 0) {
        // Tabular format
        const fieldNames = fields.split(",");
        const items: ToonObject[] = [];

        for (let j = 0; j < count; j++) {
          const rowLine = lines[i + 1 + j]?.trim();
          if (rowLine) {
            const values = parseCSVLine(rowLine);
            const obj: ToonObject = {};
            fieldNames.forEach((f, idx) => {
              obj[f] = parseValue(values[idx] || "");
            });
            items.push(obj);
          }
        }

        result[key] = items;
        i += count + 1;
        continue;
      } else if (valuePart) {
        // Simple array
        result[key] = valuePart.split(",").map(parseValue);
      }

      i++;
      continue;
    }

    const key = keyPart;

    if (valuePart) {
      result[key] = parseValue(valuePart);
    } else {
      // Nested object
      const nested = parseLines(lines.slice(i + 1), indent + 2);
      result[key] = nested.result;
      i += nested.consumed;
    }

    i++;
  }

  return { result, consumed: i };
}

function getIndent(line: string): number {
  let indent = 0;
  for (const char of line) {
    if (char === " ") indent++;
    else if (char === "\t") indent += 2;
    else break;
  }
  return indent;
}

function parseValue(value: string): string | number | boolean {
  value = value.trim();

  if (value === "true") return true;
  if (value === "false") return false;
  if (value === "") return "";

  // Try parsing as number
  const num = Number(value);
  if (!isNaN(num) && value !== "") return num;

  // Remove quotes if present
  if (value.startsWith('"') && value.endsWith('"')) {
    return value.slice(1, -1).replace(/\\"/g, '"');
  }

  return value;
}

function parseCSVLine(line: string): string[] {
  const values: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (char === '"' && !inQuotes) {
      inQuotes = true;
    } else if (char === '"' && inQuotes) {
      if (line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = false;
      }
    } else if (char === "," && !inQuotes) {
      values.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }

  values.push(current.trim());
  return values;
}

/**
 * Convert context data to TOON format for efficient LLM prompting
 */
export function contextToToon(context: {
  memories?: Array<{ type: string; content: string }>;
  history?: Array<{ role: string; content: string }>;
  tools?: Array<{ name: string; description: string }>;
}): string {
  const toonObj: ToonObject = {};

  if (context.memories?.length) {
    toonObj.memories = context.memories as ToonArray;
  }

  if (context.history?.length) {
    toonObj.history = context.history as ToonArray;
  }

  if (context.tools?.length) {
    toonObj.tools = context.tools as ToonArray;
  }

  return encode(toonObj);
}
