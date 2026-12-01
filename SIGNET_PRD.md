# PRD — SIGNET

> **How to use this template.** Fill every field. Delete nothing that you cannot answer — an unanswered section is a build risk, not a formality. The PRD is the source of truth for you and for your coding agents; `AGENTS.md` points them here. If a claim in this document is later contradicted by the hardware, the API, or a test, **correct the PRD and record the raw evidence** — never build against a premise you now know is false.
>
> Target length: 4–8 pages. Time to write: 2–4 hours. Everything downstream (scope, build order, README, video, submission form) is derived from this file.

| | |
|---|---|
| **Project** | SIGNET |
| **Tagline** | Enforce the shared budget on-chain. Revoke agents instantly. Prove settlement. |
| **Memorable flow** | Register → Fund → Agent pays → Budget stops concurrent overspend → Revoke → Verify |
| **Event / track** | HSK Chain Horizon — Seoul, Track 2: Agent Payments & A2A Settlement |
| **Judging criteria** | Novelty, Technical depth, Sponsor fit, Completeness, Credibility |
| **Deadline (UTC)** | 2026-12-03 04:00 (05:00 WAT) |
| **Internal cutoff (UTC)** | 2026-12-02 20:00 (8h before deadline) |
| **Document status** | Final — build against this |
| **Version / date** | 1.2 / 2026-12-01 |
| **Owner** | Solo · Remote |
| **Test status** | 11/11 Forge tests passing (concurrent overspend, replay, revocation, individual cap, delegated execution) |
| **Remaining gate** | Live HSP Coordinator EIP-7702 principal integration on HSK testnet |
| **Architecture** | `reserveAndPay(payer, agent, nonce, token, recipient, amount)` with `transferFrom(payer, recipient, amount)` — `Transfer.from` = principal ✓ |
| **EIP-7702 pattern** | `DelegatedAccount.initialize(treasury, owner)` post-deployment (no constructor args baked into bytecode) ✓ |

---

## 1. One-line definition

SIGNET is a principal treasury account that lets multiple autonomous agents initiate HSP payments from one shared budget, where the delegated EIP-7702 account atomically enforces the global cap on every payment — instead of each agent passing an independent local policy check.

**Tagline:** *One treasury. Multiple agents. One enforceable spending authority.*

**The memorable flow (use everywhere — README, UI, video, thread):**

```
Register → Fund → Agent pays → Budget enforces → Revoke → Verify
```

---

## 2. The story (this is the video's spine)

**Act 1 — The dangerous default.** A company approves a $100 treasury budget. Agent A has an $80 allowance; Agent B has an $80 allowance. Both independently request $70 payments. Both pass their local policy checks. Both see $100 available. Combined spending: $140. Budget exceeded by $40. Each agent passed; the principal lost.

**Act 2 — The mechanism.** The owner registers each agent on-chain with an individual allocation and sets one global treasury budget shared by all agents. The principal signs an HSP DelegationGrant per agent, whose `onchainPermissionRef` points to the on-chain permission. Each agent signs its own Payment Mandate through the principal's EIP-7702 delegated account. The account checks identity, permission, expiry, recipient, token, individual allocation, and global remaining budget — then decrements the shared budget and transfers tokens in the same transaction.

**Act 3 — Real value moves.** Agent A requests $70 USDC. The delegated account executes on HSK mainnet, emits an HSP settlement receipt event, and the shared budget drops to $30. The tx hash is displayed on screen.

**Act 4 — The system fights back.** Agent B simultaneously requests $70. The account rejects it on-chain — the shared budget only has $30 remaining. The judge sees the rejection, the refusal code, and the unchanged balance. No agent bypassed anything.

**Act 5 — Control returns.** The owner revokes Agent A. Its DelegationGrant can no longer execute. Agent B continues to operate. A retry of Agent A's rejected mandate is blocked by nonce/replay protection.

**Close.** "HSK gave every agent a wallet. What the field lacked was one shared authority that actually stops money from moving. That's SIGNET."

---

## 3. Problem statement

Enterprises deploying fleets of autonomous agents face a coordination gap: each agent is individually authorized with its own spending limit, but no combination of individually valid actions can exceed the principal's total budget. Existing agent payment systems (All Agent ID, A2A Payment Firewall, BotHire, SafeFlow) enforce limits per-agent or post-settlement, not as a single atomic execution rule on the principal's funds. When Agent A ($80 allowance) and Agent B ($80 allowance) each request $70 from a $100 treasury, both pass locally and the treasury is overdrawn by $40.

**Evidence the problem is real**
- All Agent ID's `checkPayment()` is a view/preflight check, not an execution restriction on every payment from the principal's funds.
- A2A Payment Firewall's spend ledger is local JSON; spend is added after settlement, so independent processes can pass against the same stale budget before either records its spend.
- BotHire's daily spend mapping is keyed by payer address; separate payer agents have separate budgets, not one shared principal-wide allocation.
- Ethereum specification warns that EIP-7702 delegated code has broad account access and needs strict permission and replay protections.

**The ecosystem gap (positioning, never insults)**

| Nearest project | What it does | How this composes |
|---|---|---|
| All Agent ID | Agent passports, per-payment policies, HSP settlement records | SIGNET adds the shared principal budget as an on-chain execution restriction |
| A2A Payment Firewall | Typed quote validation, HSP settlement, local spend ledger | SIGNET moves budget enforcement on-chain into the delegated account |
| BotHire | On-chain spend authorization, per-payer daily limits | SIGNET shares one budget across all the principal's agents |

**The missing layer:** An on-chain principal account where every agent's payment is gated by the same shared budget, enforced atomically at execution time, with HSP-native DelegationGrant and settlement receipts.

---

## 4. Goals and non-goals

### Goals (each must be testable)

- **G1 (Real).** One agent signs an HSP Payment Mandate, the principal's EIP-7702 account executes a USDC transfer on HSK mainnet/testnet, and the tx hash + settlement receipt are displayed.
- **G2 (Sovereignty).** The owner can revoke one agent without disabling others, change permissions, and replenish the budget. Agents cannot raise their own limits.
- **G3 (Enforcement, proven live).** Four attacks — over-limit spend, concurrent overspend, replay, stolen/wrong-origin mandate — each blocked with a stable error code.
- **G4 (Recovery).** A timeout leaves the mandate UNRESOLVED; a reconciler resolves from chain state; budget releases only when proven unused.
- **G5 (Never X).** No raw RPC handler, no key export, no admin bypass, no arbitrary-call function on the delegated account.
- **G6 (Reusable).** TypeScript SDK snippet that registers an agent and signs a mandate in under 30 seconds.
- **G7 (Judge-provable).** Hosted demo, 60-second verify, honesty table, evidence trail, clean clone + one command reproduces the headline claim.

### Non-goals (documented, not built)

- Multi-asset support beyond USDC (parked in ROADMAP.md)
- Mobile app (parked in ROADMAP.md)
- Custody abstraction beyond EIP-7702 delegated account (parked in ROADMAP.md)
- Auto-resetting daily caps (deliberately avoided; fixed tranche budget only)
- Escrow or dispute resolution (HSP is settlement, not escrow; PATCHPAY covered that space)
- On-chain governance or DAO (parked in ROADMAP.md)

---

## 5. Complete product flow

### Step 1 — Register agent
The owner calls the treasury contract to register an agent: signing address, allowed token (USDC), allowed recipients, max individual payment, individual budget allocation, expiry, and revocation status. The owner also sets the global treasury budget shared by all registered agents.

```ts
// owner registers Agent A with $80 allocation from $100 shared treasury
treasury.registerAgent({
  agent: agentAAddress,
  token: USDC_MAINNET,
  maxIndividualPayment: 70_000_000n, // $70 in USDC (6 decimals)
  individualAllocation: 80_000_000n, // $80
  expiry: futureTimestamp,
});
treasury.setGlobalBudget(100_000_000n); // $100 shared across all agents
```

### Step 2 — Sign DelegationGrant
The owner signs an HSP DelegationGrant for each agent. The grant's `onchainPermissionRef` points to the corresponding on-chain permission record. The grant carries capability limits and a validity window.

### Step 3 — Agent signs Payment Mandate
The agent signs an HSP Payment Mandate referencing the grant via `grantRef`. HSP identifies the principal as the payer of record, even though the agent is the mandate signer.

```ts
// Agent A requests $70 USDC payment to recipient
const mandate = await hsp.signPaymentMandate({
  grantRef: delegationGrantHash,
  payer: principalAddress, // EIP-7702 account at owner's EOA
  recipient: vendorAddress,
  amount: 70_000_000n,
  token: USDC_MAINNET,
});
```

### Step 4 — Execute through delegated account
A custom HSP account executor calls the principal's EIP-7702 account using the agent's key. The account checks (in order): agent identity, permission reference, expiry, recipient, token, individual allocation, and global remaining budget. It atomically decrements the shared budget and transfers tokens in the same transaction. The account has no generic arbitrary-call function.

### Step 5 — Proof
The account emits an HSP receipt event containing: mandate hash, permission reference, agent, recipient, amount, remaining shared budget. The frontend reads the HSK transaction receipt and verifies the event against the actual token transfer and HSP settlement.

### Step 6 — Revoke / recover / exit
The owner revokes an agent: its DelegationGrant can no longer execute. Other agents continue operating. In-flight mandates with nonces already consumed cannot be replayed.

---

## 6. Architecture

```mermaid
flowchart LR
    A["Owner (principal key)"] -->|"signs DelegationGrant"| B["HSP Coordinator"]
    C["Agent A key"] -->|"signs Payment Mandate"| D["Principal EIP-7702 account"]
    C -->|"calls via executor"| D
    D -->|"atomic: check budget + transferFrom(payer=principal)"| E["USDC token (HSK mainnet 177)"]
    D -->|"emits HSPReceipt event"| F["HSP settlement receipt"]
    B -->|"verifies grant"| D
```

### Trust boundaries
- **Boundary 1** holds the owner's principal EOA key; agents never see it. The key remains separate from agent keys.
- **Boundary 2** (delegated account) can transfer USDC and decrement budget, but cannot execute arbitrary calls, raise limits, or withdraw beyond the payment operation. Initialized via `initialize(treasury, owner)` after EIP-7702 `setCode` deploys code at the principal's EOA.
- **Boundary 3** (agent keys) are untrusted for budget decisions; the design is safe because the delegated account validates every mandate against the shared budget before any token moves.

### Package responsibilities

| Unit | Owns | Must never |
|---|---|---|
| `contracts/Treasury.sol` | Agent registry, global budget, permission records, atomic reserve+decrement | bypass budget check, arbitrary calls, transfer from non-principal |
| `contracts/DelegatedAccount.sol` | EIP-7702 account code, ERC-1271 signature validation, mandate execution | hold owner key in constructor, expose raw RPC, accept constructor args |
| `apps/web` | Next.js frontend, wallet connection, demo surfaces | compute authoritative numbers |
| `packages/sdk` | TS client for register, grant, mandate signing | hold server keys or bypass engine |

---

## 7. The protocol / vocabulary

### EIP-7702 Delegation Pattern

1. Deploy `DelegatedAccount` implementation contract (no constructor args)
2. Owner signs `setCode` authorization delegating principal's EOA to `DelegatedAccount` bytecode
3. Principal sends EIP-7702 transaction with auth, deploying code at principal's EOA address
4. Principal calls `DelegatedAccount.initialize(treasury, owner=principal)` at principal's EOA
5. `DelegatedAccount.owner` = principal; only principal's signatures validate as `isValidSignature`
6. `executePayment()` calls `Treasury.reserveAndPay(owner, agent, ...)` → `transferFrom(owner, recipient, amount)` → `Transfer.from` = principal ✓

### Permissions

| Tier | Members | Grantable? |
|---|---|---|
| Agent | `agentAddress`, `token`, `recipients`, `maxIndividualPayment`, `individualAllocation`, `expiry`, `revoked` | yes (owner only) |
| Treasury | `globalBudget`, `spent`, `reserved` | owner only |
| Never exposed | raw-rpc, private-key-export, admin:* | no handler exists |

### Error vocabulary (stable, machine-readable)

```json
{ "code": "BUDGET_EXCEEDED", "message": "Shared treasury budget would be exceeded", "retryable": false, "nextAction": "reduce_amount", "context": { "remaining": "30000000", "requested": "70000000" } }
```

| Code | Trigger |
|---|---|
| `AGENT_NOT_REGISTERED` | Signer not in agent registry |
| `AGENT_REVOKED` | Agent's revocation status is true |
| `GRANT_EXPIRED` | DelegationGrant validity window passed |
| `PERMISSION_MISMATCH` | grantRef does not match on-chain permission |
| `RECIPIENT_NOT_ALLOWED` | Recipient not in agent's allowed list |
| `TOKEN_NOT_ALLOWED` | Token not in agent's allowed list |
| `AMOUNT_EXCEEDS_INDIVIDUAL` | Amount > agent's maxIndividualPayment |
| `BUDGET_EXCEEDED` | spent + reserved + amount > globalBudget |
| `NONCE_ALREADY_USED` | Mandate nonce already consumed |
| `MANDATE_STALE` | Timestamp not fresh |

### Money / units

Integer micro-units (`bigint`). USDC on HSK mainnet has 6 decimals. $100 = `100_000_000n`. All arithmetic uses `bigint`; display values derived at the UI edge. Floating point never touches money.

---

## 8. The core mechanism (in order)

> This is the scored artifact. It runs on every request, in this exact order. The first failure is the reason. No step may be bypassed, reordered, or short-circuited.

| # | Check | Rejection |
|---|---|---|
| 1 | Agent exists and is ACTIVE (not revoked, not expired) | `AGENT_NOT_REGISTERED` / `AGENT_REVOKED` / `GRANT_EXPIRED` |
| 2 | Mandate signature valid; facts match stored grant record | `PERMISSION_MISMATCH` |
| 3 | Operation is granted by DelegationGrant | `PERMISSION_MISMATCH` |
| 4 | Payer/audience matches principal address | `PERMISSION_MISMATCH` |
| 5 | Nonce / mandate ID never seen | `NONCE_ALREADY_USED` |
| 6 | Timestamp fresh | `MANDATE_STALE` |
| 7 | Amount matches quoted intent | `AMOUNT_EXCEEDS_INDIVIDUAL` |
| 8 | Asset/scope allowed for this agent | `RECIPIENT_NOT_ALLOWED` / `TOKEN_NOT_ALLOWED` |
| 9 | Per-individual cap respected | `AMOUNT_EXCEEDS_INDIVIDUAL` |
| 10 | **Atomic cumulative reservation** | `BUDGET_EXCEEDED` |

### The one statement that holds the line

```solidity
function reserveAndPay(
    address payer,
    address agent,
    uint256 nonce,
    address token,
    address recipient,
    uint256 amount
) external onlyDelegated {
    Agent storage a = agents[agent];

    require(!a.revoked, "AGENT_REVOKED");
    require(block.timestamp <= a.expiry, "GRANT_EXPIRED");
    require(!a.usedNonces[nonce], "NONCE_ALREADY_USED");
    require(token == a.token, "TOKEN_NOT_ALLOWED");
    require(amount <= a.maxIndividualPayment, "AMOUNT_EXCEEDS_INDIVIDUAL");
    require(amount <= a.individualAllocation, "AMOUNT_EXCEEDS_INDIVIDUAL");

    // ATOMIC: single conditional write. EVM serializes concurrent calls.
    require(spent + reserved + amount <= globalBudget, "BUDGET_EXCEEDED");

    a.usedNonces[nonce] = true;
    reserved += amount;

    // Transfer.from = payer (principal's EOA in EIP-7702 context)
    require(IERC20(token).transferFrom(payer, recipient, amount), "TransferFailed");

    reserved -= amount;
    spent += amount;

    emit PaymentExecuted(agent, recipient, amount, globalBudget - spent - reserved);
}
```

Explain: `payer` is the principal's EOA address (set via `DelegatedAccount.initialize()` after EIP-7702 `setCode`). The EVM transaction serializes concurrent calls; a reverted transaction is a denial; no read-then-check-then-write in application code; `Transfer.from` = principal, satisfying HSP settlement verification.

---

## 9. Real integration

| Concern | Decision |
|---|---|
| Network / environment | HSK Chain testnet (chain 133) for initial integration; mainnet (chain 177) for deployment |
| What actually moves | USDC from principal's EOA to recipient via `transferFrom(principal, recipient, amount)` |
| Identifier shown to the judge | HSK tx hash + HSP settlement receipt event (`HSPReceipt`) |
| How the system confirms it | Receipt read + field match (amount, recipient, sender = principal), not "no error" |
| Credentials | Owner key in encrypted env var; agent keys in separate env vars; never committed |
| Failure mode if unavailable | Labelled `unavailable` banner; never a silent fallback to mock |

**Funded topology:** One principal EOA on HSK testnet funded with HSK for gas + testnet USDC for payments. Two agent EOAs registered. Testnet USDC obtained from HSP chain registry (`resolveChain("hashkey-testnet")`) — **not** mainnet USDC address. The topology proves real settlement on the sponsor chain with HSP DelegationGrant + EIP-7702 delegated execution.

**HSP integration path:**
1. Owner signs HSP DelegationGrant per agent (`onchainPermissionRef` → on-chain permission record)
2. Agent signs HSP Payment Mandate referencing grant via `grantRef`
3. Agent calls `DelegatedAccount.executePayment(agent, nonce, token, recipient, amount, mandateHash)` through principal's EIP-7702 account
4. DelegatedAccount validates agent, calls `Treasury.reserveAndPay(owner=principal, agent, ...)`
5. Treasury atomically checks shared budget, calls `USDC.transferFrom(principal, recipient, amount)` — `Transfer.from` = principal ✓
6. DelegatedAccount emits `HSPReceipt` event with mandate hash, agent, recipient, amount, remaining budget
7. HSP Coordinator verifies settlement; receipt independently verifiable

---

## 10. The attack lab (the demo's second money shot)

| Attack | What the judge does | What happens | Code |
|---|---|---|---|
| Over-permission | Agent A requests $90 (above its $80 individual cap) | Rejected before any token moves | `AMOUNT_EXCEEDS_INDIVIDUAL` |
| Over-limit spend | Agent A requests $70 (allowed), Agent B simultaneously requests $70 (each passes individual $80 cap, shared budget $100) | First executes; second rejected on-chain | `BUDGET_EXCEEDED` |
| Replay | Resubmit Agent A's already-consumed mandate nonce | Rejected; count stays at 1 execution | `NONCE_ALREADY_USED` |
| Stolen token / wrong origin | Mandate signed with a different principal address | Rejected | `PERMISSION_MISMATCH` |

Designed as a `/judges` page with buttons, running the production engine. Nothing simulated.

---

## 11. Revocation / recovery / termination

- **Revoke:** Owner sets `revoked[agent] = true`. All future mandates from that agent fail immediately with `AGENT_REVOKED`. Other agents unaffected. Reserved (unsettled) amounts from that agent remain reserved until resolved.
- **Expire:** Mandates past their timestamp freshness window fail with `MANDATE_STALE`. DelegationGrants past expiry fail with `GRANT_EXPIRED`.
- **Restart:** Contract state persists on-chain; frontend reconnects to HSK RPC and reads current budget/spent/reserved values.
- **Uncertain outcome:** A mandate that submits but has no confirmation yet is `UNRESOLVED`. It holds its reserved budget until a reconciler confirms the HSK tx. If proven unused, budget releases. Never release capacity optimistically.

---

## 12. State machine

```mermaid
stateDiagram-v2
    [*] --> REGISTERED: owner registers agent
    REGISTERED --> ACTIVE: owner signs DelegationGrant
    ACTIVE --> PENDING: agent signs mandate, execution starts
    PENDING --> SETTLED: HSP receipt confirmed, budget decremented
    PENDING --> UNRESOLVED: tx submitted, awaiting confirmation
    UNRESOLVED --> SETTLED: reconciler confirms on-chain
    UNRESOLVED --> RELEASED: proven unused, budget returns
    ACTIVE --> REVOKED: owner revokes agent
    REVOKED --> [*]: all future mandates rejected
```

Every illegal transition throws. Every transition is persisted to an event log.

---

## 13. The differentiator (build ONLY after P0 is recorded)

P1 feature: TypeScript SDK that lets any team register agents and sign HSP mandates through SIGNET in under 30 seconds. Invariant it must not break: authority can only narrow — the SDK never widens an agent's allocation beyond what the owner set.

---

## 14. Developer experience

```ts
// Adopt-in-30-seconds snippet (real SDK, not aspirational)
const signet = new SignetSDK({ rpc: HSK_MAINNET_RPC, ownerKey });
await signet.registerAgent(agentA, USDC, 70n * 1e6n, 80n * 1e6n);
await signet.signDelegationGrant(agentA);
const tx = await signet.pay(agentA, recipient, 70n * 1e6n);
```

- **Quickstart:** `pnpm install` → `pnpm dev` → hosted at `localhost:3000`
- **Error contract:** Agents branch on stable codes (`BUDGET_EXCEEDED`, `NONCE_ALREADY_USED`, etc.), not prose.
- **Capability discovery:** Agent queries `/api/agent/[address]/limits` before acting to learn its remaining allocation.
- **Docs:** QUICKSTART · PROTOCOL · SECURITY · REAL_VS_MOCKED · ROADMAP.

---

## 15. Product surfaces (four screens, no sprawl)

| Route | Purpose | Must show |
|---|---|---|
| `/` | Landing | The problem, the flow, live proof, verify command |
| `/treasury` | Main workflow | Register agent, set budget, view remaining |
| `/dashboard` | State | Live spent/reserved/remaining, receipts, history |
| `/judges` | Attack / verify | One-click four attacks, evidence trace, tx hashes |

No settings page. No profile page. No onboarding wizard. Four screens.

---

## 16. The 2–3 minute demo, beat by beat

| Time | Beat | On screen | Claim it proves |
|---|---|---|---|
| 0:00–0:20 | The default is dangerous | Two $70 requests from $100 treasury = $140 overdrawn | Problem |
| 0:20–0:50 | The mechanism | Register agents, sign DelegationGrant, set shared budget | Sovereignty |
| 0:50–1:30 | Real value moves | Agent A pays $70, tx hash displayed, budget → $30 | Real integration |
| 1:30–2:20 | Attack | Agent B's $70 rejected with `BUDGET_EXCEEDED`; replay rejected | Enforcement |
| 2:20–2:50 | Control returns | Revoke Agent A; Agent B continues; retry blocked | Termination |
| 2:50–3:00 | Verify | `curl` output + hosted URL + block explorer link | Reproducibility |

Rules: money moment uncut; no slides; no fake cursor; numbers match README.

---

## 17. Test suite — what each test proves

| Claim in the README | Test | Type |
|---|---|---|
| Shared budget blocks concurrent overspend | `contracts/test/Treasury.t.sol::testConcurrentOverspend` | concurrency |
| Individual cap blocks over-limit spend | `contracts/test/Treasury.t.sol::testIndividualCap` | adversarial |
| Replay protection | `contracts/test/Treasury.t.sol::testReplayNonce` | adversarial |
| Revocation kills agent access | `contracts/test/Treasury.t.sol::testRevocation` | fault injection |
| HSP settlement receipt matches transfer | `packages/sdk/test/settlement.test.ts` | tamper |
| Clean clone reproduces headline | `REPRODUCE.md` | reproduction |

**Target:** 12 tests. Report the number only after the suite passes. Include at least one test that would fail if the central `BUDGET_EXCEEDED` protection were deleted.

---

## 18. Repository layout

```
apps/        web (Next.js), sdk (TypeScript)
contracts/   Treasury.sol, DelegatedAccount.sol, Foundry tests
docs/        REAL_VS_MOCKED · SECURITY · PROTOCOL · QUICKSTART · ROADMAP
evidence/    claims.json · runs/ · mainnet/ · screenshots/ · acceptance-gates.md
REPRODUCE.md · JUDGES.md · DECISIONS.md · THREAT_MODEL.md · AGENTS.md
SIGNET_PRD.md

---

## 19. Judge Q&A — prepared answers

1. **"What exactly is broken today?"** Two agents with $80 individual allowances can collectively spend $140 from a $100 treasury because each passes a local check; no shared on-chain enforcement exists.
2. **"How is this different from All Agent ID?"** All Agent ID's `checkPayment()` is a preflight view; SIGNET enforces the shared budget atomically inside the delegated account on every payment.
3. **"What stops a stolen token / replay / double-spend?"** Ordered checks: nonce consumption, origin binding, and the single `spent + reserved + amount <= globalBudget` reservation.
4. **"What is actually real?"** HSP DelegationGrant, EIP-7702 delegated account, HSK mainnet USDC transfer, HSP settlement receipt. Dashboard UI is real; load testing is not.
5. **"Why HSK / EIP-7702 / HSP?"** HSK mainnet has EIP-7702 active; HSP DelegationGrant binds principal-to-agent authority; without both, the shared enforcement account cannot exist.
6. **"What happens on timeout or partial failure?"** Mandate stays UNRESOLVED; reconciler resolves from chain state; budget releases only when proven unused.
7. **"Can the model be wrong here? What stops it?"** The model never computes amounts or pass/fail; a deterministic Solidity validator enforces every check.
8. **"What did you not build?"** Multi-asset, mobile, auto-resetting daily caps, escrow, governance — all in ROADMAP.md.
9. **"What breaks at 1000x?"** The delegated account is a single EVM contract; concurrent submissions serialize by gas price. Next step: batch reservation or L2 settlement.
10. **"Why should this win?"** One visible demo: two agents each believe they can spend $70, but the shared treasury stops the second on-chain. HSP + EIP-7702 makes it sponsor-native.

---

## 20. Scope control

### P0 — must ship (the recorded demo)

Treasury contract + DelegatedAccount, agent registration, global budget, HSP DelegationGrant signing, agent mandate signing, EIP-7702 execution, atomic budget enforcement, four attack rejections, revocation, HSP settlement receipt verification, hosted demo, REAL_VS_MOCKED, core tests, SDK snippet.

### P1 — winning additions (only after P0 is deployed AND recorded)

TypeScript SDK package, capability discovery endpoint, receipts UI, extended tests, second agent in demo video.

### Never tonight (ROADMAP.md)

Multi-asset, mobile, auto-resetting daily caps, escrow/dispute, governance, batch reservation, L2 settlement.

---

## 21. Build order (record after every stage)

1. **HSP integration test (P0 go/no-go).** Deploy Treasury + DelegatedAccount on HSK testnet (133).
   Register two agents, set $100 shared budget. Agent A pays $70 (succeeds). Agent B pays $70
   (reverted before any second token transfer). Verify HSP settlement receipt identifies principal
   as payer. If HSP Coordinator rejects EIP-7702 principal, resolve before building anything else.
   → Record the tx hashes the moment they settle.

2. **Spine + real integration.** One hardcoded happy path: register agent, sign grant, agent signs
   mandate, execute USDC transfer on HSK testnet, display tx hash. → Record the identifier the
   moment it settles.

3. **Core mechanism + attacks.** Ordered engine, atomicity, four rejection paths. → Record the attack lab.
   (Already proven in Forge tests: 11/11 passing.)

4. **Human surface.** Register agent, set budget, view remaining. → Record the control moment.
5. **Revocation / recovery / dashboard.** Revoke agent; other agent continues. → Record.
6. **Tests green + docs + video cut + submission fields.**
7. **Mainnet deployment.** Repeat steps 1-4 on HSK mainnet (177) with real USDC. Required to claim prize.

**A lower stage never blocks a completed recording of a higher one.**

### Deadline discipline

Everything judges score — repo, video, hosted link, form — must be complete at the deadline. After it: keep the hosted demo live and stable, fix outages, and **do not push feature commits**. Commit timestamps are public. Post-hackathon work belongs in ROADMAP.md.

---

## 22. Definition of finished (binary)

- [ ] A stranger opens the hosted app and reaches the core value in < 60 seconds.
- [ ] The real integration completed; its HSK tx hash + HSP receipt are displayed.
- [ ] The human's reduced values — not the requester's — are what the system enforces.
- [ ] Every attack in §10 is blocked live with its documented code.
- [ ] The atomicity claim has a test that would fail if `BUDGET_EXCEEDED` were removed.
- [ ] Revocation kills all agent access immediately, including future mandates.
- [ ] No code path reaches the protected surface outside the allow-list; no arbitrary-call function exists.
- [ ] Clean clone installs; `pnpm verify` passes; quickstart works exactly as written.
- [ ] Video shows the flow uncut through the money moment.
- [ ] Honesty table matches banners, code, and README; every claim has a link, test, or screenshot.
- [ ] No number appears anywhere that a command cannot regenerate.

---

## 23. Submission field mapping

| Criterion / field | Artifact | Where it lives |
|---|---|---|
| Problem / insight | README §3 | hosted URL |
| Technical depth | Treasury.sol + tests | `contracts/` |
| Sponsor use | HSP DelegationGrant + EIP-7702 | `contracts/DelegatedAccount.sol` |
| Completeness | `/judges` page + verify | hosted URL |
| Demo | Video | video URL |
| Honesty / limits | REAL_VS_MOCKED.md | `docs/` |
| Repo / hosted / form | Links | DoraHacks submission |

---

## 24. Positioning statement (use verbatim)

> **SIGNET** is a principal treasury for autonomous agent teams. The status quo gives each agent an individual spending limit with no shared enforcement, so individually valid actions collectively exceed the principal's budget. SIGNET gives one shared on-chain authority — atomic budget enforcement, instant revocation, HSP-native settlement — and proves it with a live HSK mainnet tx hash. HSP DelegationGrant and HSK EIP-7702 make this possible; without them, the shared enforcement account cannot exist.

---

## Appendix A — Risks and unknowns

| Risk | Likelihood | Impact | Mitigation / fallback |
|---|---|---|---|
| HSP coordinator rejects EIP-7702 Principal profile | medium | high | Run real integration test on day 1; fall back to testnet with documented gap |
| HSK mainnet deployment issues | low | high | Fund testnet first, deploy mainnet before internal cutoff |
| Demo network flaky | medium | high | Deterministic mode + labelled banner; block explorer links as backup |
| Scope creep | high | high | P0/P1/Never + freeze + internal cutoff |

## Appendix B — Decisions log (mirror into DECISIONS.md)

| Date | Decision | Why | Alternative rejected |
|---|---|---|---|
| 2026-11-28 | SIGNET direction, Track 2 | HSP + EIP-7702 sponsor-native fit; avoids saturated agent-wallet category | PATCHPAY (agent testing marketplace) |
| 2026-11-28 | Next.js + Viem + Foundry stack | Fastest path to polished demo on HSK mainnet; TS matches HSP SDK | Python/Hardhat (slower TS integration) |
| 2026-11-28 | Fixed tranche budget, no auto-reset | Avoids daily-limit boundary problem in existing competitor | UTC daily cap |
```