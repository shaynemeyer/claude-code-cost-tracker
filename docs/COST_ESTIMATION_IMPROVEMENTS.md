# Cost Estimation Improvements

## Summary

Updated the cost calculator to accurately handle Claude Code's actual data structure and latest model versions based on analysis of real `.jsonl` session files.

## Issues Fixed

### 1. Model Version Matching
**Problem:** Code only matched generic model names like `"claude-sonnet-4"`, but Claude Code uses versioned model IDs like `"claude-sonnet-4-5-20250929"`.

**Solution:** 
- Kept the fuzzy matching logic that searches for partial string matches
- This allows `"claude-sonnet-4-5-20250929"` to match the `"claude-sonnet-4"` pricing entry
- Added more model versions to the pricing table

### 2. New Cache Token Structure
**Problem:** Claude Code now uses a new cache structure:
```typescript
cache_creation: {
  ephemeral_1h_input_tokens: number,
  ephemeral_5m_input_tokens: number
}
```

**Old structure (still supported):**
```typescript
cache_creation_input_tokens: number
```

**Solution:**
- Updated `SessionEntry` interface to include both structures
- Modified `calculateCost()` to handle both old and new formats
- Aggregates all cache creation tokens (old + new) for accurate cost calculation

### 3. Missing Model Versions
**Problem:** Missing pricing for newer Claude models.

**Solution:** Added pricing for:
- `claude-opus-4` (Opus 4.7) - $15/$75 per 1M tokens
- `claude-sonnet-4-6` (Sonnet 4.6) - $3/$15 per 1M tokens
- `claude-sonnet-4-5` (Sonnet 4.5) - $3/$15 per 1M tokens
- `claude-haiku-4-5` (Haiku 4.5) - $0.8/$4 per 1M tokens
- `claude-haiku-4` (Haiku 4) - $0.8/$4 per 1M tokens
- `claude-3-7-sonnet` (Sonnet 3.7) - $3/$15 per 1M tokens
- All with appropriate cache pricing

## Changes Made

### Files Modified

#### 1. `src/costCalculator.ts`
- Added 3 new models to pricing table
- Updated `calculateCost()` to handle new `cache_creation` object structure
- Backwards compatible with old `cache_creation_input_tokens` field

#### 2. `src/localReader.ts`
- Updated `SessionEntry` interface to include new cache structure
- Modified aggregation logic to sum both old and new cache tokens
- Fixed ESLint warnings (added braces to all if statements)

#### 3. `src/statusBar.ts`
- Fixed ESLint warning (added braces to if statement)

#### 4. `src/test/costCalculator.test.ts`
- Added 7 new tests:
  - New ephemeral cache structure
  - Combined old + new cache structures
  - Versioned model ID matching
  - Opus 4.7 pricing
  - Haiku 4.5 pricing
  - Sonnet 4.6 pricing
  - Sonnet 4.6 with version suffix
- Total tests increased from 10 to 17

## Pricing Table (Current)

| Model | Input | Output | Cache Write | Cache Read |
|-------|-------|--------|-------------|------------|
| Opus 4.7 | $15 | $75 | $18.75 | $1.50 |
| Sonnet 4.6 | $3 | $15 | $3.75 | $0.30 |
| Sonnet 4.5 | $3 | $15 | $3.75 | $0.30 |
| Sonnet 4 | $3 | $15 | $3.75 | $0.30 |
| Sonnet 3.7 | $3 | $15 | $3.75 | $0.30 |
| Sonnet 3.5 | $3 | $15 | $3.75 | $0.30 |
| Haiku 4.5 | $0.8 | $4 | $1.00 | $0.08 |
| Haiku 4 | $0.8 | $4 | $1.00 | $0.08 |
| Haiku 3.5 | $0.8 | $4 | $1.00 | $0.08 |
| Haiku 3 | $0.25 | $1.25 | $0.30 | $0.03 |

All prices per 1M tokens. Verify at https://www.anthropic.com/pricing#api

## Testing

### New Tests Added
- ✅ Ephemeral cache token calculation
- ✅ Combined old/new cache token structures
- ✅ Versioned model ID matching (`claude-sonnet-4-5-20250929`)
- ✅ Opus 4.7 cost calculation
- ✅ Haiku 4.5 cost calculation
- ✅ Sonnet 4.6 cost calculation
- ✅ Sonnet 4.6 with version suffix matching

### Test Results
- All 41 tests passing (17 cost calculator + 11 local reader + 3 extension + 10 path encoding)
- TypeScript compilation: ✅
- ESLint: ✅ (all warnings fixed)

## Backwards Compatibility

✅ **Fully backwards compatible** - The code handles both:
1. Old cache structure: `cache_creation_input_tokens`
2. New cache structure: `cache_creation: { ephemeral_1h_input_tokens, ephemeral_5m_input_tokens }`

If both are present, they are summed together for accurate cost calculation.

## Real-World Example

From actual Claude Code session file:
```json
{
  "message": {
    "model": "claude-sonnet-4-5-20250929",
    "usage": {
      "input_tokens": 3,
      "cache_creation_input_tokens": 0,
      "cache_read_input_tokens": 0,
      "output_tokens": 136,
      "cache_creation": {
        "ephemeral_1h_input_tokens": 0,
        "ephemeral_5m_input_tokens": 21218
      }
    }
  }
}
```

**Cost Calculation:**
- Input: 3 tokens = $0.000009
- Output: 136 tokens = $0.002040
- Cache creation: 21,218 tokens = $0.079568
- **Total: $0.081617**

## Fallback Behavior

Unknown models default to Sonnet pricing ($3/$15 per 1M tokens). This provides a reasonable estimate rather than failing or showing $0.

**Console Warning:** When fallback pricing is used, a warning is logged:
```
[Claude Cost Tracker] Unknown model "model-name" - using Sonnet 4 fallback pricing ($3/$15 per 1M tokens). Cost estimate may be inaccurate.
```

This helps users identify when they may be getting less accurate cost estimates.

## How Claude Code Encodes Paths

Confirmed encoding format for project directories:
- Unix: `/home/user/src/myapp` → `-home-user-src-myapp`
- Windows: `C:\Users\user\src\myapp` → `-C--Users-user-src-myapp`
- Both slashes (`/` and `\`) are replaced with `-`
- Colons (`:`) are replaced with `-`
- Leading dash is removed

This matches the actual directory structure in `~/.claude/projects/`.
