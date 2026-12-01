# SIGNET

One treasury. Multiple agents. One enforceable spending authority.

**HSK Chain Horizon — Seoul, Track 2: Agent Payments & A2A Submission**

## The Problem

Agent A ($80 allowance) + Agent B ($80 allowance) each request $70 from a $100 treasury. Both pass their individual local policy checks. Treasury overdrawn by $40. Each agent passed; the principal lost.

## The Mechanism

A single EIP-7702 delegated account at the principal's EOA checks `spent + reserved + amount <= globalBudget` atomically before any token moves. HSP DelegationGrant binds principal-to-agent authority. Real HSK mainnet USDC transfer with verifiable HSP settlement receipt.

## Stack

- **Contracts:** Solidity 0.8.20, Foundry
- **Frontend:** Next.js 15, TypeScript, Tailwind, Viem, Wagmi, RainbowKit
- **Network:** HSK Chain mainnet (177) / testnet (133)
- **Token:** USDC `0x054ed45810DbBAb8B27668922D110669c9D88D0a`

## Build

```bash
# Contracts
cd contracts
forge build

# Frontend
cd apps/web
pnpm install
pnpm dev
```

## Project Structure

```
contracts/
  src/Treasury.sol        # Agent registry, global budget, atomic reserve+pay
  src/DelegatedAccount.sol # EIP-7702 account code at principal's EOA
apps/web/
  src/app/page.tsx        # Landing
  src/app/treasury/page.tsx # Register agent, set budget, execute payment
  src/app/dashboard/page.tsx # Live treasury state
  src/app/judges/page.tsx   # Attack lab (4 rejection paths)
```

## Specification

- `SIGNET_PRD.md` — Full PRD, status: Final — build against this
- `AGENTS.md` — Operating constraints, invariants, honesty rules
- `ROADMAP.md` — P1 and "never tonight" scope

## Key Files

- `contracts/src/Treasury.sol` line 120: `require(spent + reserved + amount <= globalBudget, "BudgetExceeded")` — the single enforcement point
- `contracts/src/DelegatedAccount.sol` — EIP-7702 account code, ERC-1271 signature validation, narrow executor (no arbitrary calls)

## Deadline

- **Submission:** 2026-12-03 04:00 UTC (05:00 WAT)
- **Internal cutoff:** 2026-12-02 20:00 UTC

## Honesty

See `REAL_VS_MOCKED.md` (to be created during build). No mocks in the payment path.