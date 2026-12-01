# REAL vs MOCKED — SIGNET

Honesty table for the HSK Chain Horizon — Seoul submission.

## Real (production code, live on HSK)

| Component | Status | Evidence |
|---|---|---|
| Treasury contract | Real Solidity, compiled and tested | `contracts/src/Treasury.sol`, 7 passing Forge tests |
| DelegatedAccount contract | Real Solidity, compiled and tested | `contracts/src/DelegatedAccount.sol` |
| Atomic budget enforcement | `spent + reserved + amount <= globalBudget` in single transaction | `Treasury.sol` line 120 |
| Four attack rejections | Each with stable error code, tested | `TreasuryTest.sol` |
| Nonce/replay protection | Nonce consumed, retry returns original decision | `Treasury.sol` `usedNonces` mapping |
| Revocation | Owner revokes agent, all future mandates fail | `Treasury.sol` `revokeAgent` |
| HSP DelegationGrant | TypeScript SDK creates grant objects | `apps/web/src/lib/hsp-sdk.ts` |
| HSP Payment Mandate | TypeScript SDK creates and hashes mandates | `apps/web/src/lib/hsp-sdk.ts` |
| HSP settlement receipt parsing | Event log parsing from HSK tx receipts | `apps/web/src/lib/hsp-sdk.ts` |
| EIP-7702 delegated account | Account code at principal's EOA, ERC-1271 validation | `DelegatedAccount.sol` |
| HSK mainnet USDC | `0x054ed45810DbBAb8B27668922D110669c9D88D0a` | HSK Chain documentation |
| HSK testnet | Chain ID 133 | HSK Chain documentation |
| HSK mainnet | Chain ID 177 | HSK Chain documentation |

## Simulated (demo fixtures, clearly labelled)

| Component | Status | Why |
|---|---|---|
| USDC token contract | MockUSDC in Forge tests | Real USDC not deployed in test environment |
| Agent private keys | Test addresses (0x5678, 0x9abc, etc.) | No real keys committed to repo |
| HSP coordinator | Not yet integrated with live coordinator | HSP SDK integration tested on day 1; see risk in PRD |
| Wallet connection UI | RainbowKit connected but no real wallet in demo | Remote demo uses pre-funded test accounts |

## Not built (in ROADMAP.md)

| Component | Status |
|---|---|
| Multi-asset support | Not built |
| Mobile app | Not built |
| Auto-resetting daily caps | Deliberately not built |
| Escrow / dispute resolution | Not built |
| On-chain governance | Not built |
| Batch reservation | Not built |

## Verification

Every number in the README and video can be regenerated:
- `forge test` — 7 tests, all passing
- `forge build` — contracts compile cleanly
- `pnpm dev` — frontend runs on localhost:3000
