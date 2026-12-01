# Decisions Log — SIGNET

| Date | Decision | Why | Alternative rejected |
|---|---|---|---|
| 2026-11-28 | SIGNET project name, Track 2 | HSP DelegationGrant + EIP-7702 sponsor-native fit; avoids saturated agent-wallet category | PATCHPAY (agent testing marketplace) |
| 2026-11-28 | Next.js 15 + Viem + Foundry stack | Fastest path to polished demo on HSK mainnet; TS matches HSP SDK | Python/Hardhat (slower TS integration) |
| 2026-11-28 | Fixed tranche budget, no auto-reset | Avoids daily-limit boundary problem in existing competitor | UTC daily cap |
| 2026-11-28 | No OpenZeppelin dependency | GitHub blocked; self-contained IERC20 interface | OpenZeppelin contracts |
| 2026-11-28 | No forge-std in tests | GitHub blocked; plain Solidity try/catch | forge-std Test.sol |
| 2026-11-28 | SIGNET name (replacing FLEETLOCK) | More distinctive, implies delegated authority seal | FLEETLOCK (too generic) |
| 2026-11-28 | Remote presentation | Can't travel to Seoul; demo recorded Dec 5 | In-person (Demo Day priority) |
