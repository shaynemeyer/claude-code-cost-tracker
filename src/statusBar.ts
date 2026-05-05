import * as vscode from "vscode";
import * as path from "path";
import * as os from "os";
import { readLocalUsage } from "./localReader";

export class ClaudeCostStatusBar {
  private item: vscode.StatusBarItem;

  constructor(context: vscode.ExtensionContext) {
    this.item = vscode.window.createStatusBarItem(
      vscode.StatusBarAlignment.Right,
      100,
    );
    this.item.command = "claudeCost.refresh";
    this.item.tooltip = "Claude Code usage today — click to refresh";
    context.subscriptions.push(this.item);
    this.item.show();
  }

  async refresh() {
    this.item.text = "$(sync~spin) Claude";
    try {
      const now = new Date();
      const startOfDay = new Date(now);
      startOfDay.setHours(0, 0, 0, 0);

      const config = vscode.workspace.getConfiguration("claudeCost");
      const showProject = config.get<boolean>("showProjectCost", true);
      const threshold = config.get<number>("warningThresholdUsd", 10);

      // All-day total
      const allUsage = await readLocalUsage(startOfDay);
      const totalCost = allUsage.reduce((s, u) => s + u.estimatedCostUsd, 0);

      // Optionally scope to current workspace project
      let projectCost: number | null = null;
      if (showProject) {
        const projectDir = getCurrentProjectDir();
        if (projectDir) {
          const projectUsage = await readLocalUsage(startOfDay, projectDir);
          projectCost = projectUsage.reduce(
            (s, u) => s + u.estimatedCostUsd,
            0,
          );
        }
      }

      this.item.text =
        projectCost !== null
          ? `$(cloud) $${projectCost.toFixed(3)} · $${totalCost.toFixed(3)}`
          : `$(cloud) $${totalCost.toFixed(3)}`;

      this.item.tooltip =
        `Claude Code today\n` +
        (projectCost !== null
          ? `This project: $${projectCost.toFixed(4)}\n`
          : "") +
        `All projects: $${totalCost.toFixed(4)}`;

      this.item.backgroundColor =
        totalCost > threshold
          ? new vscode.ThemeColor("statusBarItem.warningBackground")
          : undefined;
    } catch (err) {
      this.item.text = "$(cloud) --";
      this.item.tooltip = `Claude cost read failed: ${err}`;
    }
  }

  dispose() {
    this.item.dispose();
  }
}

function getCurrentProjectDir(): string | null {
  const workspacePath = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
  if (!workspacePath) {
    return null;
  }
  // Claude encodes the project path as a directory name
  // e.g. /home/user/src/myapp → -home-user-src-myapp
  // e.g. C:\Users\user\src\myapp → -C--Users-user-src-myapp
  const encoded = workspacePath
    .replace(/[/\\]/g, "-") // Replace both forward and back slashes
    .replace(/:/g, "-") // Replace colons (Windows drive letters)
    .replace(/^-/, ""); // Remove leading dash
  return path.join(os.homedir(), ".claude", "projects", encoded);
}
