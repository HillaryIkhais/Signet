# ROADMAP — SIGNET

Everything parked here is explicitly NOT in the P0 build. It is captured so the idea survives the hackathon without contaminating the sprint.

## P1 — winning additions (only after P0 is deployed AND recorded)

| Item | Description | Why parked |
|---|---|---|
| TypeScript SDK package | Publishable `@signet/sdk` with register, grant, sign, pay functions | P0 needs a working contract + demo first; SDK is a distribution layer |
| Capability discovery endpoint | `/api/agent/[address]/limits` so agents query remaining allocation before acting | Nice-to-have; the contract already enforces limits |
| Receipts UI | Verifiable HSP settlement receipt display per mandate | P0 shows tx hash; receipt verification is a depth add |
| Second agent in demo video | Show Agent B continuing after Agent A revoked | P0 demo can show revocation with one agent; second agent is polish |
| Extended test suite | Property-based tests, fuzzing, load simulation | 12 core tests are the gate; more is optional |

## Never tonight

| Item | Description | Reason |
|---|---|---|
| Multi-asset support | Tokens beyond USDC | P0 uses USDC only; adding assets expands the attack surface |
| Mobile app | iOS/Android client | Remote demo is web-based; mobile is scope creep |
| Auto-resetting daily caps | UTC-based recurring budget renewal | Deliberately avoided; fixed tranche budget is cleaner and avoids boundary bugs |
| Escrow / dispute resolution | Hold funds until delivery confirmed | HSP is settlement, not escrow; this is PATCHPAY's territory, not ours |
| On-chain governance / DAO | Voting on budget changes | Owner controls treasury; governance is unnecessary complexity |
| Batch reservation | Multiple payments in one tx | Single-payment atomicity is the demonstrable invariant |
| L2 settlement | Settle on L2, anchor to HSK | HSK mainnet deployment is required to claim prizes; L2 adds unneeded complexity |
| Re-delegation | Agents granting sub-permissions to other agents | Authority narrows only; children cannot widen |

## How to promote from ROADMAP.md to P0

1. P0 is fully recorded (video cut, tests green, hosted demo live).
2. Submission form is complete.
3. Internal cutoff has not passed.
4. All of the above true → pick one P1 item, add it to the PRD as a written correction, implement, test, record.

If any of 1–4 is false, nothing from ROADMAP.md enters the build.
