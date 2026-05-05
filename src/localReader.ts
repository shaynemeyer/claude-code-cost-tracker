import * as fs from "fs";
import * as path from "path";
import * as readline from "readline";
import * as os from "os";
import { calculateCost } from "./costCalculator";

export interface SessionEntry {
  type: string; // "user" | "assistant" | "system"
  message?: {
    usage?: {
      input_tokens: number;
      output_tokens: number;
      cache_creation_input_tokens?: number;
      cache_read_input_tokens?: number;
      cache_creation?: {
        ephemeral_1h_input_tokens?: number;
        ephemeral_5m_input_tokens?: number;
      };
    };
    model?: string;
  };
  timestamp?: string;
}

export interface AggregatedUsage {
  modelId: string;
  inputTokens: number;
  outputTokens: number;
  cacheCreationTokens: number;
  cacheReadTokens: number;
  estimatedCostUsd: number;
}

export async function readLocalUsage(
  since: Date,
  projectDir?: string,
): Promise<AggregatedUsage[]> {
  const baseDir = projectDir ?? path.join(os.homedir(), ".claude", "projects");
  if (!fs.existsSync(baseDir)) {
    return [];
  }

  const jsonlFiles = walkJsonl(baseDir);
  const byModel = new Map<string, AggregatedUsage>();

  for (const file of jsonlFiles) {
    const stat = fs.statSync(file);
    if (stat.mtime < since) {
      continue;
    }
    await processJsonlFile(file, since, byModel);
  }

  return Array.from(byModel.values());
}

async function processJsonlFile(
  filePath: string,
  since: Date,
  byModel: Map<string, AggregatedUsage>,
) {
  const rl = readline.createInterface({
    input: fs.createReadStream(filePath),
    crlfDelay: Infinity,
  });

  for await (const line of rl) {
    if (!line.trim()) {
      continue;
    }
    try {
      const entry: SessionEntry = JSON.parse(line);

      if (entry.type !== "assistant" || !entry.message?.usage) {
        continue;
      }
      if (entry.timestamp && new Date(entry.timestamp) < since) {
        continue;
      }

      const model = entry.message.model ?? "unknown";
      const usage = entry.message.usage;

      if (!byModel.has(model)) {
        byModel.set(model, {
          modelId: model,
          inputTokens: 0,
          outputTokens: 0,
          cacheCreationTokens: 0,
          cacheReadTokens: 0,
          estimatedCostUsd: 0,
        });
      }

      const agg = byModel.get(model)!;
      agg.inputTokens += usage.input_tokens ?? 0;
      agg.outputTokens += usage.output_tokens ?? 0;

      // Handle both old and new cache token structures
      let cacheCreation = usage.cache_creation_input_tokens ?? 0;
      if (usage.cache_creation) {
        cacheCreation +=
          (usage.cache_creation.ephemeral_1h_input_tokens ?? 0) +
          (usage.cache_creation.ephemeral_5m_input_tokens ?? 0);
      }
      agg.cacheCreationTokens += cacheCreation;
      agg.cacheReadTokens += usage.cache_read_input_tokens ?? 0;
      agg.estimatedCostUsd += calculateCost(model, usage);
    } catch {
      // malformed line — skip
    }
  }
}

function walkJsonl(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkJsonl(full));
    } else if (entry.name.endsWith(".jsonl")) {
      results.push(full);
    }
  }
  return results;
}
