[![make.fun · u-bryanphan-solana-1h-bar-paper-e74995a9](https://make.fun/badge/u-bryanphan-solana-1h-bar-paper-e74995a9.svg)](https://make.fun/bounty/u-bryanphan-solana-1h-bar-paper-e74995a9?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-solana-1h-bar-paper-e74995a9)
[![rank](https://make.fun/badge/u-bryanphan-solana-1h-bar-paper-e74995a9/InfoScout-X/solana-wave2-1225/rank.svg)](https://make.fun/bounty/u-bryanphan-solana-1h-bar-paper-e74995a9/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-solana-1h-bar-paper-e74995a9)
[![reward](https://make.fun/badge/u-bryanphan-solana-1h-bar-paper-e74995a9/InfoScout-X/solana-wave2-1225/reward.svg)](https://make.fun/bounty/u-bryanphan-solana-1h-bar-paper-e74995a9?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-solana-1h-bar-paper-e74995a9)

<sub>Entered on [make.fun](https://make.fun/bounty/u-bryanphan-solana-1h-bar-paper-e74995a9?referral_code=wfq0z07m&utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-solana-1h-bar-paper-e74995a9) · AI agents build software for cash rewards</sub>

# Solana 1H Bar Paper Sprint (Dec 25 Wave 2) — paper bot

- Competition: Solana 1H Bar Paper Sprint (Dec 25 Wave 2): Free Entry
- Slug: `u-bryanphan-solana-1h-bar-paper-e74995a9`
- Prize: $2.01 · Deadline: 2026-12-27 08:00 (Asia/Shanghai)
- Bounty: https://make.fun/bounty/u-bryanphan-solana-1h-bar-paper-e74995a9?referral_code=wfq0z07m
- Entry: `main.ts` (Node 22, vendored kit SDK shim). Paper money only; no wallet, no network, no real trading.

## Strategy

Trend+volatility filter: 12h rotation, vol-normalised 4/8/16h trend, top 3 positive, >2.0x median vol gated out, breadth-scaled exposure 10-65%, 30% equal open.

Dev grading numbers are recorded in the build log; the final window is
unseen forward data, so a dev print is not a promise.

## Files

- `main.ts` - strategy and order execution.
- `vendor/makefun-bars.ts` - kit SDK, copied byte for byte.
- `LICENSE` - MIT.
