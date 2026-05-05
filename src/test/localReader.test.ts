import * as assert from "assert";
import * as fs from "fs";
import * as path from "path";
import * as os from "os";
import { readLocalUsage } from "../localReader";

suite("Local Reader Test Suite", () => {
  let testDir: string;

  setup(() => {
    // Create a temporary test directory
    testDir = fs.mkdtempSync(path.join(os.tmpdir(), "claude-cost-test-"));
  });

  teardown(() => {
    // Clean up test directory
    if (fs.existsSync(testDir)) {
      fs.rmSync(testDir, { recursive: true, force: true });
    }
  });

  test("returns empty array when directory does not exist", async () => {
    const result = await readLocalUsage(
      new Date(),
      path.join(testDir, "nonexistent"),
    );
    assert.strictEqual(result.length, 0);
  });

  test("parses valid JSONL file with assistant messages", async () => {
    const projectDir = path.join(testDir, "project1");
    fs.mkdirSync(projectDir, { recursive: true });

    const jsonlContent = [
      JSON.stringify({
        type: "assistant",
        timestamp: new Date().toISOString(),
        message: {
          model: "claude-sonnet-4",
          usage: {
            input_tokens: 1000,
            output_tokens: 2000,
            cache_creation_input_tokens: 500,
            cache_read_input_tokens: 250,
          },
        },
      }),
    ].join("\n");

    fs.writeFileSync(path.join(projectDir, "session.jsonl"), jsonlContent);

    const result = await readLocalUsage(new Date(0), projectDir);

    assert.strictEqual(result.length, 1);
    assert.strictEqual(result[0].modelId, "claude-sonnet-4");
    assert.strictEqual(result[0].inputTokens, 1000);
    assert.strictEqual(result[0].outputTokens, 2000);
    assert.strictEqual(result[0].cacheCreationTokens, 500);
    assert.strictEqual(result[0].cacheReadTokens, 250);
    assert.ok(result[0].estimatedCostUsd > 0);
  });

  test("aggregates usage by model", async () => {
    const projectDir = path.join(testDir, "project2");
    fs.mkdirSync(projectDir, { recursive: true });

    const jsonlContent = [
      JSON.stringify({
        type: "assistant",
        timestamp: new Date().toISOString(),
        message: {
          model: "claude-sonnet-4",
          usage: { input_tokens: 1000, output_tokens: 1000 },
        },
      }),
      JSON.stringify({
        type: "assistant",
        timestamp: new Date().toISOString(),
        message: {
          model: "claude-sonnet-4",
          usage: { input_tokens: 500, output_tokens: 500 },
        },
      }),
    ].join("\n");

    fs.writeFileSync(path.join(projectDir, "session.jsonl"), jsonlContent);

    const result = await readLocalUsage(new Date(0), projectDir);

    assert.strictEqual(result.length, 1);
    assert.strictEqual(result[0].inputTokens, 1500);
    assert.strictEqual(result[0].outputTokens, 1500);
  });

  test("handles multiple models in same file", async () => {
    const projectDir = path.join(testDir, "project3");
    fs.mkdirSync(projectDir, { recursive: true });

    const jsonlContent = [
      JSON.stringify({
        type: "assistant",
        timestamp: new Date().toISOString(),
        message: {
          model: "claude-sonnet-4",
          usage: { input_tokens: 1000, output_tokens: 1000 },
        },
      }),
      JSON.stringify({
        type: "assistant",
        timestamp: new Date().toISOString(),
        message: {
          model: "claude-3-haiku",
          usage: { input_tokens: 500, output_tokens: 500 },
        },
      }),
    ].join("\n");

    fs.writeFileSync(path.join(projectDir, "session.jsonl"), jsonlContent);

    const result = await readLocalUsage(new Date(0), projectDir);

    assert.strictEqual(result.length, 2);
    const sonnet = result.find((r) => r.modelId === "claude-sonnet-4");
    const haiku = result.find((r) => r.modelId === "claude-3-haiku");
    assert.ok(sonnet);
    assert.ok(haiku);
    assert.strictEqual(sonnet!.inputTokens, 1000);
    assert.strictEqual(haiku!.inputTokens, 500);
  });

  test("filters by timestamp", async () => {
    const projectDir = path.join(testDir, "project4");
    fs.mkdirSync(projectDir, { recursive: true });

    const oldDate = new Date("2024-01-01T00:00:00Z");
    const newDate = new Date();

    const jsonlContent = [
      JSON.stringify({
        type: "assistant",
        timestamp: oldDate.toISOString(),
        message: {
          model: "claude-sonnet-4",
          usage: { input_tokens: 1000, output_tokens: 1000 },
        },
      }),
      JSON.stringify({
        type: "assistant",
        timestamp: newDate.toISOString(),
        message: {
          model: "claude-sonnet-4",
          usage: { input_tokens: 500, output_tokens: 500 },
        },
      }),
    ].join("\n");

    fs.writeFileSync(path.join(projectDir, "session.jsonl"), jsonlContent);

    // Should only include the new entry
    const cutoffDate = new Date("2024-06-01T00:00:00Z");
    const result = await readLocalUsage(cutoffDate, projectDir);

    assert.strictEqual(result.length, 1);
    assert.strictEqual(result[0].inputTokens, 500);
    assert.strictEqual(result[0].outputTokens, 500);
  });

  test("ignores non-assistant messages", async () => {
    const projectDir = path.join(testDir, "project5");
    fs.mkdirSync(projectDir, { recursive: true });

    const jsonlContent = [
      JSON.stringify({
        type: "user",
        message: { content: "Hello" },
      }),
      JSON.stringify({
        type: "assistant",
        timestamp: new Date().toISOString(),
        message: {
          model: "claude-sonnet-4",
          usage: { input_tokens: 1000, output_tokens: 1000 },
        },
      }),
    ].join("\n");

    fs.writeFileSync(path.join(projectDir, "session.jsonl"), jsonlContent);

    const result = await readLocalUsage(new Date(0), projectDir);

    assert.strictEqual(result.length, 1);
    assert.strictEqual(result[0].inputTokens, 1000);
  });

  test("handles malformed JSON lines gracefully", async () => {
    const projectDir = path.join(testDir, "project6");
    fs.mkdirSync(projectDir, { recursive: true });

    const jsonlContent = [
      "invalid json line",
      JSON.stringify({
        type: "assistant",
        timestamp: new Date().toISOString(),
        message: {
          model: "claude-sonnet-4",
          usage: { input_tokens: 1000, output_tokens: 1000 },
        },
      }),
    ].join("\n");

    fs.writeFileSync(path.join(projectDir, "session.jsonl"), jsonlContent);

    const result = await readLocalUsage(new Date(0), projectDir);

    // Should skip malformed line and process valid one
    assert.strictEqual(result.length, 1);
    assert.strictEqual(result[0].inputTokens, 1000);
  });

  test("handles empty lines", async () => {
    const projectDir = path.join(testDir, "project7");
    fs.mkdirSync(projectDir, { recursive: true });

    const jsonlContent = [
      "",
      JSON.stringify({
        type: "assistant",
        timestamp: new Date().toISOString(),
        message: {
          model: "claude-sonnet-4",
          usage: { input_tokens: 1000, output_tokens: 1000 },
        },
      }),
      "",
    ].join("\n");

    fs.writeFileSync(path.join(projectDir, "session.jsonl"), jsonlContent);

    const result = await readLocalUsage(new Date(0), projectDir);

    assert.strictEqual(result.length, 1);
    assert.strictEqual(result[0].inputTokens, 1000);
  });

  test("recursively finds JSONL files in subdirectories", async () => {
    const projectDir = path.join(testDir, "project8");
    const subDir = path.join(projectDir, "subdir");
    fs.mkdirSync(subDir, { recursive: true });

    const jsonlContent = JSON.stringify({
      type: "assistant",
      timestamp: new Date().toISOString(),
      message: {
        model: "claude-sonnet-4",
        usage: { input_tokens: 1000, output_tokens: 1000 },
      },
    });

    fs.writeFileSync(path.join(projectDir, "session1.jsonl"), jsonlContent);
    fs.writeFileSync(path.join(subDir, "session2.jsonl"), jsonlContent);

    const result = await readLocalUsage(new Date(0), projectDir);

    assert.strictEqual(result.length, 1);
    assert.strictEqual(result[0].inputTokens, 2000); // Aggregated from both files
  });

  test("handles missing usage field", async () => {
    const projectDir = path.join(testDir, "project9");
    fs.mkdirSync(projectDir, { recursive: true });

    const jsonlContent = JSON.stringify({
      type: "assistant",
      timestamp: new Date().toISOString(),
      message: {
        model: "claude-sonnet-4",
        // No usage field
      },
    });

    fs.writeFileSync(path.join(projectDir, "session.jsonl"), jsonlContent);

    const result = await readLocalUsage(new Date(0), projectDir);

    // Should skip entries without usage
    assert.strictEqual(result.length, 0);
  });

  test("defaults to unknown model when model field is missing", async () => {
    const projectDir = path.join(testDir, "project10");
    fs.mkdirSync(projectDir, { recursive: true });

    const jsonlContent = JSON.stringify({
      type: "assistant",
      timestamp: new Date().toISOString(),
      message: {
        usage: { input_tokens: 1000, output_tokens: 1000 },
        // No model field
      },
    });

    fs.writeFileSync(path.join(projectDir, "session.jsonl"), jsonlContent);

    const result = await readLocalUsage(new Date(0), projectDir);

    assert.strictEqual(result.length, 1);
    assert.strictEqual(result[0].modelId, "unknown");
  });
});
