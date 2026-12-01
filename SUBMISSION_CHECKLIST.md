# SIGNET — Submission Checklist

**Deadline:** December 3, 2026, 04:00 UTC (05:00 WAT)  
**Internal cutoff:** December 2, 2026, 20:00 UTC  
**Track:** Track 2 — Agent Payments & A2A Settlement  
**Event:** HSK Chain Horizon — Seoul  
**Prize:** $3,000 USDT first place

---

## Phase 1: Contracts (COMPLETE)

| Item | Status | Location |
|---|---|---|
| Treasury.sol compiled | ✅ | `contracts/src/Treasury.sol` |
| DelegatedAccount.sol compiled | ✅ | `contracts/src/DelegatedAccount.sol` |
| 11 Forge tests passing | ✅ | `contracts/test/ConcurrentSpendTest.sol` |
| Atomic budget enforcement (`spent + reserved + amount <= globalBudget`) | ✅ | `Treasury.sol` line 261 |
| `Transfer.from` = principal (HSP compatible) | ✅ | `Treasury.sol` `reserveAndPay(payer, ...)` |
| EIP-7702 `initialize()` pattern (no constructor args) | ✅ | `DelegatedAccount.sol` |
| ERC-1271 signature validation | ✅ | `DelegatedAccount.sol` `isValidSignature()` |
| No arbitrary-call function | ✅ | `DelegatedAccount.sol` narrow executor |
| `PaymentRejected` events on every rejection | ✅ | `Treasury.sol` |
| Stable error codes | ✅ | `BudgetExceeded`, `NonceAlreadyUsed`, `AgentRevoked`, etc. |

---

## Phase 2: Testnet Deployment (PENDING — needs funded EOA)

| Item | Command | Status |
|---|---|---|
| Deploy Treasury on HSK testnet (133) | `forge create src/Treasury.sol:Treasury --rpc-url https://testnet.hsk.xyz --private-key $KEY --broadcast` | ⬜ |
| Deploy DelegatedAccount on testnet | `forge create src/DelegatedAccount.sol:DelegatedAccount --rpc-url https://testnet.hsk.xyz --private-key $KEY --broadcast` | ⬜ |
| Wire Treasury → DelegatedAccount | `cast send $TREASURY "setDelegatedAccount(address)" $DELEGATED` | ⬜ |
| EIP-7702 authorization (setCode at principal's EOA) | `cast wallet sign-auth --private-key $PRINCIPAL_KEY $DELEGATED` | ⬜ |
| Initialize DelegatedAccount at principal | `cast send $DELEGATED "initialize(address,address)" $TREASURY $PRINCIPAL` | ⬜ |
| Register Agent A + Agent B | `cast send $TREASURY "registerAgent(...)"` | ⬜ |
| Set global budget $100 | `cast send $TREASURY "setGlobalBudget(uint256)" 100000000` | ⬜ |
| Fund principal with testnet USDC | HSP faucet + `approve()` | ⬜ |
| Agent A pays $70 (succeeds) | HSP SDK + `executePayment()` | ⬜ |
| Agent B pays $70 (reverts BudgetExceeded) | HSP SDK + `executePayment()` | ⬜ |
| Verify HSP settlement receipt | `HSPReceipt` event matches mandate hash | ⬜ |
| Revoke Agent A | `cast send $TREASURY "revokeAgent(address)"` | ⬜ |
| Agent B still works after A revoked | `executePayment()` | ⬜ |

**See `DEPLOY.md` for complete command reference.**

---

## Phase 3: Mainnet Deployment (REQUIRED for prize)

| Item | Command | Status |
|---|---|---|
| Deploy Treasury on HSK mainnet (177) | `forge create src/Treasury.sol:Treasury --rpc-url https://mainnet.hsk.xyz --private-key $KEY --broadcast` | ⬜ |
| Deploy DelegatedAccount on mainnet | `forge create src/DelegatedAccount.sol:DelegatedAccount --rpc-url https://mainnet.hsk.xyz --private-key $KEY --broadcast` | ⬜ |
| EIP-7702 authorization on mainnet | Same as testnet, with mainnet RPC | ⬜ |
| Initialize DelegatedAccount | Same as testnet, with mainnet RPC | ⬜ |
| Register agents on mainnet | Same as testnet | ⬜ |
| Set global budget on mainnet | Same as testnet | ⬜ |
| Deposit real USDC to Treasury | `cast send $USDC "approve(address,uint256)" $TREASURY $AMOUNT` | ⬜ |
| Execute real USDC payment | HSP SDK + `executePayment()` | ⬜ |
| Verify on HSK block explorer | tx hash visible on hskscan.xyz | ⬜ |

**Mainnet deployment is required to claim the $3,000 first prize.** Do not deposit large amounts until testnet validation passes.

---

## Phase 4: Frontend (COMPLETE — needs deployed addresses)

| Item | Status | Location |
|---|---|---|
| Next.js 15 + TypeScript + Tailwind | ✅ | `apps/web/` |
| Treasury page (register agent, set budget, pay) | ✅ | `apps/web/src/app/treasury/page.tsx` |
| Dashboard page (live state) | ✅ | `apps/web/src/app/dashboard/page.tsx` |
| Judges page (attack lab, 4 rejections) | ✅ | `apps/web/src/app/judges/page.tsx` |
| Landing page | ✅ | `apps/web/src/app/page.tsx` |
| HSP SDK (grant, mandate, receipt parsing) | ✅ | `apps/web/src/lib/hsp-sdk.ts` |
| Contract ABIs + HSK config | ✅ | `apps/web/src/lib/contracts.ts` |
| Wagmi config (HSK mainnet + testnet) | ✅ | `apps/web/src/lib/wagmi.ts` |

**To connect frontend to deployed contracts:** Update `apps/web/src/lib/contracts.ts` with `TREASURY_ADDRESS` and `DELEGATED_ACCOUNT_ADDRESS` after deployment.

---

## Phase 5: Demo Video (COMPLETE)

| Item | Status | Location |
|---|---|---|
| 110s product demo video | ✅ | `production/out/product-demo.mp4` |
| Voiceover (Samantha, processed) | ✅ | `production/assets/audio/final_audio.wav` |
| Captions (SRT) | ✅ | `production/assets/audio/captions.srt` |
| Voiceover script | ✅ | `production/v2_storyboard/SCRIPT.md` |
| Storyboard | ✅ | `production/v2_storyboard/storyboard.md` |
| Beat map | ✅ | `production/storyboard/BEATMAP.md` |
| Production report | ✅ | `production/REPORT.md` |

**Video tells Maya's story:** $2,300 surprise bill → SIGNET shared budget → Agent B blocked on-chain → revoke Agent A → HSK mainnet settlement.

---

## Phase 6: Documentation (COMPLETE)

| Item | Status | Location |
|---|---|---|
| PRD (24 sections, v1.2) | ✅ | `SIGNET_PRD.md` |
| AGENTS.md (operating constraints) | ✅ | `AGENTS.md` |
| ROADMAP.md (scope control) | ✅ | `ROADMAP.md` |
| DEPLOY.md (deployment guide) | ✅ | `DEPLOY.md` |
| README.md (project overview) | ✅ | `README.md` |
| DECISIONS.md (decision log) | ✅ | `DECISIONS.md` |
| JUDGES.md (judge verification guide) | ✅ | `JUDGES.md` |
| REAL_VS_MOCKED.md (honesty table) | ✅ | `docs/REAL_VS_MOCKED.md` |
| Evidence claims | ✅ | `evidence/claims.json` |
| Acceptance gates | ✅ | `evidence/acceptance-gates.md` |

---

## Phase 7: DoraHacks Submission

| Field | Content |
|---|---|
| Project name | SIGNET |
| Track | Track 2: Agent Payments & A2A Settlement |
| Description | One treasury. Multiple agents. One enforceable spending authority. HSP DelegationGrant + EIP-7702 shared budget enforcement on HSK Chain. |
| Repo URL | GitHub repo URL |
| Demo URL | Hosted Next.js app URL |
| Video URL | `production/out/product-demo.mp4` (or hosted link) |
| Contract addresses | TBA after mainnet deployment |
| Tx hashes | TBA after testnet/mainnet payments |

---

## Critical Path (Do In Order)

1. **Today (Dec 1):** Create 3 funded EOAs on HSK testnet. Deploy contracts. Run EIP-7702 authorization. Register agents. Set budget. Execute Agent A $70 payment. Execute Agent B $70 → expect `BudgetExceeded`. Verify HSP receipt.
2. **Tomorrow (Dec 2):** Deploy to HSK mainnet. Connect frontend. Record final demo video if needed. Complete DoraHacks submission form.
3. **Dec 3, 04:00 UTC:** Submission deadline. Everything must be complete.

---

## Go/No-Go Gate

**Do not proceed to mainnet until:**
- [ ] Testnet deployment succeeds
- [ ] Agent A $70 payment executes on testnet
- [ ] Agent B $70 payment reverts `BudgetExceeded` on testnet
- [ ] HSP settlement receipt is independently verifiable on testnet
- [ ] Remaining budget = exactly $30 after both attempts

If any of these fail, fix the contract/integration before mainnet. A failed mainnet deployment wastes time and disqualifies the submission.
