import * as assert from "assert";
import * as vscode from "vscode";

suite("Extension Integration Test Suite", () => {
  test("Extension should be present", () => {
    assert.ok(vscode.extensions.getExtension("undefined_publisher.claude-code-cost-tracker"));
  });

  test("Should register claudeCost.refresh command", async () => {
    const commands = await vscode.commands.getCommands(true);
    assert.ok(commands.includes("claudeCost.refresh"));
  });

  test("Should activate extension", async () => {
    const ext = vscode.extensions.getExtension(
      "undefined_publisher.claude-code-cost-tracker",
    );
    if (ext) {
      await ext.activate();
      assert.ok(ext.isActive);
    }
  });
});
