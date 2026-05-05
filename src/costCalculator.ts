// Anthropic API & AWS Bedrock pricing ($/1M tokens)
// Note: Bedrock and direct API have identical pricing for these models
// Verify at: https://www.anthropic.com/pricing or https://aws.amazon.com/bedrock/pricing/
// Cache pricing formula: Write = Input × 1.25, Read = Input × 0.1
// Pricing ordered by model family (Opus -> Sonnet -> Haiku) and version (newest first)
const PRICING: Record<
  string,
  {
    input: number;
    output: number;
    cacheWrite: number;
    cacheRead: number;
  }
> = {
  // Claude 4 Opus (most capable)
  "claude-opus-4": {
    input: 15.0,
    output: 75.0,
    cacheWrite: 18.75,
    cacheRead: 1.5,
  },
  // Claude 4 Sonnet (balanced)
  "claude-sonnet-4-6": {
    input: 3.0,
    output: 15.0,
    cacheWrite: 3.75,
    cacheRead: 0.3,
  },
  "claude-sonnet-4-5": {
    input: 3.0,
    output: 15.0,
    cacheWrite: 3.75,
    cacheRead: 0.3,
  },
  "claude-sonnet-4": {
    input: 3.0,
    output: 15.0,
    cacheWrite: 3.75,
    cacheRead: 0.3,
  },
  // Claude 3 Sonnet
  "claude-3-7-sonnet": {
    input: 3.0,
    output: 15.0,
    cacheWrite: 3.75,
    cacheRead: 0.3,
  },
  "claude-3-5-sonnet": {
    input: 3.0,
    output: 15.0,
    cacheWrite: 3.75,
    cacheRead: 0.3,
  },
  // Claude 4 Haiku (fastest)
  "claude-haiku-4-5": {
    input: 0.8,
    output: 4.0,
    cacheWrite: 1.0,
    cacheRead: 0.08,
  },
  "claude-haiku-4": {
    input: 0.8,
    output: 4.0,
    cacheWrite: 1.0,
    cacheRead: 0.08,
  },
  // Claude 3 Haiku
  "claude-3-5-haiku": {
    input: 0.8,
    output: 4.0,
    cacheWrite: 1.0,
    cacheRead: 0.08,
  },
  "claude-3-haiku": {
    input: 0.25,
    output: 1.25,
    cacheWrite: 0.3125, // 0.25 × 1.25
    cacheRead: 0.025, // 0.25 × 0.1
  },
};

function getPrice(modelId: string) {
  const key = Object.keys(PRICING).find((k) => modelId.includes(k));
  if (key) {
    return PRICING[key];
  }

  // Unknown model - use fallback pricing
  console.warn(
    `[Claude Cost Tracker] Unknown model "${modelId}" - using Sonnet 4 fallback pricing ($3/$15 per 1M tokens). Cost estimate may be inaccurate.`,
  );
  return { input: 3.0, output: 15.0, cacheWrite: 3.75, cacheRead: 0.3 };
}

export function calculateCost(
  modelId: string,
  usage: {
    input_tokens?: number;
    output_tokens?: number;
    cache_creation_input_tokens?: number;
    cache_read_input_tokens?: number;
    cache_creation?: {
      ephemeral_1h_input_tokens?: number;
      ephemeral_5m_input_tokens?: number;
    };
  },
): number {
  const p = getPrice(modelId);
  const M = 1_000_000;

  // Handle both old and new cache structures
  let cacheCreationTokens = usage.cache_creation_input_tokens ?? 0;
  if (usage.cache_creation) {
    cacheCreationTokens +=
      (usage.cache_creation.ephemeral_1h_input_tokens ?? 0) +
      (usage.cache_creation.ephemeral_5m_input_tokens ?? 0);
  }

  return (
    ((usage.input_tokens ?? 0) / M) * p.input +
    ((usage.output_tokens ?? 0) / M) * p.output +
    (cacheCreationTokens / M) * p.cacheWrite +
    ((usage.cache_read_input_tokens ?? 0) / M) * p.cacheRead
  );
}
