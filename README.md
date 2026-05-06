# Claude Code Cost Tracker

Track your Claude Code usage costs in real-time directly in VS Code's status bar. This extension monitors your local Claude Code activity and displays estimated API costs based on token usage.

## Features

- **Real-time cost tracking** - Displays estimated costs in the VS Code status bar
- **Project-specific costs** - Shows costs for the current workspace project separately from all projects
- **Daily tracking** - Automatically resets at midnight to track daily usage
- **Configurable warnings** - Highlight the status bar when costs exceed your threshold
- **Automatic updates** - File watcher updates costs within seconds of Claude Code activity
- **Privacy-focused** - All data is read locally from your `~/.claude/projects` directory

### Status Bar Display

The status bar shows:
- `$(cloud) $0.123 · $0.456` - Project cost · Total daily cost
- Click to refresh costs manually
- Yellow background when exceeding warning threshold

## Installation

1. Download the `.vsix` file from the releases page
2. Open VS Code
3. Go to Extensions (`Cmd+Shift+X` or `Ctrl+Shift+X`)
4. Click the `...` menu → "Install from VSIX..."
5. Select the downloaded `.vsix` file

## Development & Packaging

### Building the Extension

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```
3. Build the extension:
   ```bash
   npm run compile
   ```
   This will:
   - Type check TypeScript files
   - Run linting
   - Bundle the extension using esbuild into `dist/extension.js`

4. For development, watch mode:
   ```bash
   npm run watch
   ```
   This will automatically rebuild on file changes.

5. Run tests:
   ```bash
   npm test
   ```

### Packaging for Distribution

Package the extension as a `.vsix` file:

```bash
npx vsce package
```

This creates a `claude-code-cost-tracker-0.0.1.vsix` file that can be installed locally or published to the VS Code Marketplace.

**Note:** If you don't have `vsce` installed globally, the `npx` command will download it temporarily.

### Installing Your Packaged Extension

After packaging, install it locally:

1. Open VS Code
2. Go to Extensions (`Cmd+Shift+X` or `Ctrl+Shift+X`)
3. Click the `...` menu → "Install from VSIX..."
4. Select the generated `.vsix` file

### Publishing to Marketplace

To publish to the VS Code Marketplace:

1. Create a [Personal Access Token](https://dev.azure.com/) for Azure DevOps
2. Create a publisher account at [VS Code Marketplace](https://marketplace.visualstudio.com/manage)
3. Publish:
   ```bash
   npx vsce publish
   ```

For more details, see the [VS Code Extension Publishing Guide](https://code.visualstudio.com/api/working-with-extensions/publishing-extension).

## Requirements

- VS Code 1.116.0 or higher
- [Claude Code](https://claude.ai/code) installed and configured
- Active Claude Code usage (creates files in `~/.claude/projects`)

## Extension Settings

This extension contributes the following settings:

- `claudeCost.showProjectCost` (default: `true`)
  - Show cost filtered to the active workspace project
  - When enabled, displays both project and total costs
  - When disabled, displays only total daily costs

- `claudeCost.warningThresholdUsd` (default: `10`)
  - Highlight status bar when daily cost exceeds this amount (in USD)
  - Set to a higher value if you frequently exceed the default threshold

### Example Configuration

```json
{
  "claudeCost.showProjectCost": true,
  "claudeCost.warningThresholdUsd": 25.00
}
```

## Commands

- `Claude Code: Refresh Costs` - Manually refresh cost calculations

## How It Works

The extension monitors your local `~/.claude/projects/**/*.jsonl` files where Claude Code stores conversation history. It:

1. Watches for file changes in the `.claude/projects` directory
2. Parses JSONL files to extract token usage from assistant messages
3. Calculates costs based on current Anthropic API pricing
4. Aggregates usage by model (Claude Sonnet 4, Claude 3.5 Haiku, etc.)
5. Displays estimated costs in the status bar

### Supported Models

- Claude 4 Opus
- Claude 4 Sonnet (4.6, 4.5, 4)
- Claude 3 Sonnet (3.7, 3.5)
- Claude 4 Haiku (4.5, 4)
- Claude 3 Haiku (3.5, 3)
- Automatic fallback for unknown models

### Cost Calculation

Costs include:
- Input tokens
- Output tokens
- Cache creation tokens (prompt caching)
- Cache read tokens (prompt caching)

Pricing is based on [Anthropic's current API pricing](https://www.anthropic.com/pricing#api).

## Privacy & Data

**This extension only reads local files** - No data is sent to external servers. All usage data is read from your local `~/.claude/projects` directory where Claude Code stores conversation logs.

## Known Limitations

- **Estimates only** - Costs are estimates based on token usage; actual costs may vary
- **File system access** - Requires read access to `~/.claude/projects` directory
- **Timezone** - Daily tracking uses local system timezone

## Troubleshooting

### Status bar shows "--"
- Ensure Claude Code is installed and has been used at least once
- Check that `~/.claude/projects` directory exists
- Try clicking the status bar to manually refresh

### Project costs not showing
- Ensure `claudeCost.showProjectCost` is enabled
- Verify you have an open workspace folder
- The workspace must have been used with Claude Code

### Costs seem incorrect
- Verify your model usage in Claude Code
- Check the browser console for warnings (F12 → Console tab)
- Look for warnings about unknown models using fallback pricing
- Remember that costs are estimates based on token usage

## Release Notes

### 0.0.1 (Initial Release)

- Real-time cost tracking in status bar
- Project-specific and total daily cost display
- Configurable warning thresholds
- Automatic file watching for instant updates
- Support for all Claude models with prompt caching

## Contributing

Found a bug or have a feature request? Please open an issue on the [GitHub repository](https://github.com/shaynemeyer/claude-code-cost-tracker).

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

### What does this mean?
- ✅ Free to use, modify, and distribute
- ✅ Can be used in commercial projects
- ✅ Just keep the copyright notice

---

**Note:** This is an unofficial extension and is not affiliated with or endorsed by Anthropic. Cost estimates are based on publicly available pricing information and may not reflect your actual usage or billing.
