import * as assert from "assert";
import { calculateCost } from "../costCalculator";

suite("Cost Calculator Test Suite", () => {
  test("calculates cost for Claude Sonnet 4", () => {
    const cost = calculateCost("claude-sonnet-4", {
      input_tokens: 1000000,
      output_tokens: 1000000,
    });
    // $3 input + $15 output = $18
    assert.strictEqual(cost, 18.0);
  });

  test("calculates cost for Claude 3.5 Haiku", () => {
    const cost = calculateCost("claude-3-5-haiku", {
      input_tokens: 1000000,
      output_tokens: 1000000,
    });
    // $0.8 input + $4 output = $4.8
    assert.strictEqual(cost, 4.8);
  });

  test("calculates cost with cache creation tokens", () => {
    const cost = calculateCost("claude-sonnet-4", {
      input_tokens: 500000,
      output_tokens: 500000,
      cache_creation_input_tokens: 1000000,
    });
    // $1.5 input + $7.5 output + $3.75 cache write = $12.75
    assert.strictEqual(cost, 12.75);
  });

  test("calculates cost with cache read tokens", () => {
    const cost = calculateCost("claude-sonnet-4", {
      input_tokens: 500000,
      output_tokens: 500000,
      cache_read_input_tokens: 1000000,
    });
    // $1.5 input + $7.5 output + $0.3 cache read = $9.3
    assert.strictEqual(cost, 9.3);
  });

  test("handles missing optional token counts", () => {
    const cost = calculateCost("claude-3-haiku", {});
    assert.strictEqual(cost, 0);
  });

  test("handles partial token data", () => {
    const cost = calculateCost("claude-3-haiku", {
      input_tokens: 1000000,
    });
    // $0.25 input + $0 output = $0.25
    assert.strictEqual(cost, 0.25);
  });

  test("falls back to default pricing for unknown models", () => {
    // Capture console.warn calls
    const originalWarn = console.warn;
    let warningCalled = false;
    let warningMessage = "";
    console.warn = (message: string) => {
      warningCalled = true;
      warningMessage = message;
    };

    const cost = calculateCost("unknown-model", {
      input_tokens: 1000000,
      output_tokens: 1000000,
    });

    // Restore console.warn
    console.warn = originalWarn;

    // Should default to Sonnet pricing: $3 + $15 = $18
    assert.strictEqual(cost, 18.0);
    // Should have logged a warning
    assert.strictEqual(warningCalled, true);
    assert.ok(warningMessage.includes("unknown-model"));
    assert.ok(warningMessage.includes("fallback pricing"));
  });

  test("matches model IDs with partial strings", () => {
    const cost = calculateCost("claude-sonnet-4-20250514", {
      input_tokens: 1000000,
      output_tokens: 1000000,
    });
    // Should match "claude-sonnet-4" and use its pricing
    assert.strictEqual(cost, 18.0);
  });

  test("calculates cost for small token counts", () => {
    const cost = calculateCost("claude-3-haiku", {
      input_tokens: 1000,
      output_tokens: 2000,
    });
    // $0.25 * 0.001 + $1.25 * 0.002 = $0.0025 + $0.0025 = $0.005
    assert.strictEqual(cost, 0.0025 + 0.0025);
  });

  test("handles all token types together", () => {
    const cost = calculateCost("claude-3-5-haiku", {
      input_tokens: 500000,
      output_tokens: 500000,
      cache_creation_input_tokens: 250000,
      cache_read_input_tokens: 250000,
    });
    // $0.4 input + $2 output + $0.25 cache write + $0.02 cache read = $2.67
    assert.strictEqual(cost, 2.67);
  });

  test("calculates cost with new ephemeral cache structure", () => {
    const cost = calculateCost("claude-sonnet-4", {
      input_tokens: 1000000,
      output_tokens: 500000,
      cache_creation: {
        ephemeral_5m_input_tokens: 500000,
        ephemeral_1h_input_tokens: 250000,
      },
      cache_read_input_tokens: 100000,
    });
    // $3 input + $7.5 output + $2.8125 cache write (750k tokens) + $0.03 cache read = $13.3425
    assert.strictEqual(cost, 13.3425);
  });

  test("combines old and new cache token structures", () => {
    const cost = calculateCost("claude-sonnet-4", {
      input_tokens: 1000000,
      output_tokens: 500000,
      cache_creation_input_tokens: 500000,
      cache_creation: {
        ephemeral_5m_input_tokens: 250000,
      },
    });
    // $3 input + $7.5 output + $2.8125 cache write (750k tokens total) = $13.3125
    assert.strictEqual(cost, 13.3125);
  });

  test("matches versioned model IDs", () => {
    const cost = calculateCost("claude-sonnet-4-5-20250929", {
      input_tokens: 1000000,
      output_tokens: 1000000,
    });
    // Should match "claude-sonnet-4" pricing
    assert.strictEqual(cost, 18.0);
  });

  test("calculates cost for Opus 4.7", () => {
    const cost = calculateCost("claude-opus-4-7", {
      input_tokens: 1000000,
      output_tokens: 1000000,
    });
    // $15 input + $75 output = $90
    assert.strictEqual(cost, 90.0);
  });

  test("calculates cost for Haiku 4.5", () => {
    const cost = calculateCost("claude-haiku-4-5", {
      input_tokens: 1000000,
      output_tokens: 1000000,
    });
    // Should match "claude-haiku-4-5" pricing: $0.8 input + $4 output = $4.8
    assert.strictEqual(cost, 4.8);
  });

  test("calculates cost for Sonnet 4.6", () => {
    const cost = calculateCost("claude-sonnet-4-6", {
      input_tokens: 1000000,
      output_tokens: 1000000,
    });
    // $3 input + $15 output = $18
    assert.strictEqual(cost, 18.0);
  });

  test("matches Sonnet 4.6 with version suffix", () => {
    const cost = calculateCost("claude-sonnet-4-6-20260115", {
      input_tokens: 1000000,
      output_tokens: 1000000,
    });
    // Should match "claude-sonnet-4-6" pricing
    assert.strictEqual(cost, 18.0);
  });
});
