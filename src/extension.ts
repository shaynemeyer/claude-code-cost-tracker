import * as vscode from "vscode";
import * as path from "path";
import * as os from "os";
import { ClaudeCostStatusBar } from "./statusBar";

export function activate(context: vscode.ExtensionContext) {
  const statusBar = new ClaudeCostStatusBar(context);
  statusBar.refresh();

  // File watcher — updates within seconds of any Claude Code activity
  const watcher = vscode.workspace.createFileSystemWatcher(
    new vscode.RelativePattern(
      vscode.Uri.file(path.join(os.homedir(), ".claude", "projects")),
      "**/*.jsonl",
    ),
  );
  watcher.onDidChange(() => statusBar.refresh());
  watcher.onDidCreate(() => statusBar.refresh());
  context.subscriptions.push(watcher);

  context.subscriptions.push(
    vscode.commands.registerCommand("claudeCost.refresh", () =>
      statusBar.refresh(),
    ),
  );
}

export function deactivate() {}
