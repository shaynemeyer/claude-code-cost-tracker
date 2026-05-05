# Bedrock vs Anthropic API Pricing

## TL;DR

**The pricing is identical!** No need for separate pricing tables.

## Detailed Comparison

### Base Token Pricing (per 1M tokens)

| Model | Bedrock Input | Bedrock Output | API Input | API Output |
|-------|---------------|----------------|-----------|------------|
| Opus 4 | $15 | $75 | $15 | $75 |
| Sonnet 4.x | $3 | $15 | $3 | $15 |
| Haiku 4.x | $0.8 | $4 | $0.8 | $4 |
| Haiku 3 | $0.25 | $1.25 | $0.25 | $1.25 |

**Result: 100% identical ✅**

### Prompt Caching Pricing

Both Bedrock and Anthropic API use the same formula:
- **Cache Write**: Input price × 1.25
- **Cache Read**: Input price × 0.1 (90% discount)

**Result: 100% identical ✅**

### Example: Sonnet 4.6
- Input: $3.00 per 1M tokens
- Output: $15.00 per 1M tokens
- Cache Write: $3.75 per 1M tokens (1.25x)
- Cache Read: $0.30 per 1M tokens (0.1x)

**Same on both platforms!**

## Claude Code Usage

Claude Code currently uses **AWS Bedrock** (specifically application inference profiles):
```
arn:aws:bedrock:us-west-2:366420209268:application-inference-profile/ff5hr39x3f7k
```

However, because the pricing is identical, **our extension works correctly regardless of which backend is used**.

## Why Separate Pricing Tables Aren't Needed

1. **Identical pricing**: Both platforms charge exactly the same
2. **Same models**: Both offer the same Claude models
3. **Automatic detection not needed**: The costs are the same either way
4. **Simpler maintenance**: One pricing table to update
5. **User experience**: No configuration needed

## Billing Differences

The only difference is **where the bill comes from**:
- **Bedrock**: Charges appear on AWS bill
- **Anthropic API**: Charges appear on Anthropic bill

But the **cost per token is identical**, so our extension's estimates are accurate for both.

## Sources

- AWS Bedrock Pricing: https://aws.amazon.com/bedrock/pricing/
- Anthropic API Pricing: https://www.anthropic.com/pricing

## Conclusion

**No separate pricing configuration needed!** The extension correctly calculates costs whether Claude Code uses Bedrock or the direct Anthropic API.

## Fixed in This Version

- ✅ Corrected Haiku 3 cache pricing ($0.3125 write, $0.025 read)
- ✅ Added comment noting Bedrock/API pricing equivalence
- ✅ Verified cache pricing formula (1.25x write, 0.1x read) matches both platforms
