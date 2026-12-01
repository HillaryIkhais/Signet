# SIGNET Deployment Guide (Corrected)

## Architecture Summary

| Component | Purpose |
|---|---|
| `Treasury.sol` | Agent registry, global shared budget, atomic `spent + reserved + amount <= globalBudget` enforcement |
| `DelegatedAccount.sol` | EIP-7702 account code at principal's EOA, ERC-1271 signature validation, narrow payment executor |
| `reserveAndPay(payer, agent, ...)` | Transfers from `payer` (principal) to `recipient` — `Transfer.from` = principal ✓ |
| `initialize(treasury, owner)` | Post-deployment binding for EIP-7702 `setCode` (no constructor args) ✓ |

## HSK Network Config

| Network | RPC | Chain ID |
|---|---|---|
| Testnet | `https://testnet.hsk.xyz` | 133 |
| Mainnet | `https://mainnet.hsk.xyz` | 177 |

**Testnet USDC:** Get from HSP chain registry (`resolveChain("hashkey-testnet")`) — **do not use mainnet address** on testnet.

## Prerequisites

You need three funded EOAs on HSK testnet:

| Role | Purpose | Funds needed |
|---|---|---|
| Deployer | Deploys contracts, owner of Treasury | HSK for gas |
| Principal | EOA that gets DelegatedAccount code via EIP-7702 | HSK for gas + USDC for payments |
| Agent A / Agent B | Sign payment mandates | HSK for gas |

## Step 1: Deploy Contracts on Testnet

```bash
cd /Users/ikhaisoshuare/Downloads/HSK\ CHAIN/contracts

export RPC="https://testnet.hsk.xyz"
export DEPLOY_KEY="0xYOUR_DEPLOYER_PRIVATE_KEY"

# 1. Deploy Treasury
forge create src/Treasury.sol:Treasury \
  --rpc-url $RPC --private-key $DEPLOY_KEY --broadcast
# → Save as TREASURY_ADDRESS

# 2. Deploy DelegatedAccount (no constructor args)
forge create src/DelegatedAccount.sol:DelegatedAccount \
  --rpc-url $RPC --private-key $DEPLOY_KEY --broadcast
# → Save as DELEGATED_ACCOUNT_ADDRESS
```

## Step 2: Wire Treasury → DelegatedAccount

```bash
cast send $TREASURY_ADDRESS "setDelegatedAccount(address)" $DELEGATED_ACCOUNT_ADDRESS \
  --rpc-url $RPC --private-key $DEPLOY_KEY
```

## Step 3: EIP-7702 Authorization (Deploy Code at Principal's EOA)

```bash
export PRINCIPAL_KEY="0xYOUR_PRINCIPAL_PRIVATE_KEY"
export PRINCIPAL_ADDR=$(cast wallet address --private-key $PRINCIPAL_KEY)

# Sign authorization: principal delegates to DelegatedAccount code
cast wallet sign-auth --private-key $PRINCIPAL_KEY \
  $DELEGATED_ACCOUNT_ADDRESS > auth.json

# Attach auth and send empty tx from principal's EOA
cast send --rpc-url $RPC --private-key $PRINCIPAL_KEY \
  --auth auth.json \
  0x

# Verify: eth.getCode(PRINCIPAL_ADDR) should return DelegatedAccount bytecode
```

## Step 4: Initialize DelegatedAccount at Principal

```bash
cast send --rpc-url $RPC --private-key $PRINCIPAL_KEY \
  $DELEGATED_ACCOUNT_ADDRESS \
  "initialize(address,address)" $TREASURY_ADDRESS $PRINCIPAL_ADDR
```

## Step 5: Register Agents + Set Budget

```bash
export AGENT_A="0x..."
export AGENT_B="0x..."
export RECIPIENT="0x..."
export TESTNET_USDC="0x..."  # from HSP chain registry, NOT mainnet address
export EXPIRY=$(($(date +%s) + 604800))  # 7 days from now

# Register Agent A ($70 max payment, $80 allocation)
cast send $TREASURY_ADDRESS "registerAgent(address,address,address[],uint256,uint256,uint256)" \
  $AGENT_A $TESTNET_USDC "[$RECIPIENT]" 70000000 80000000 $EXPIRY \
  --rpc-url $RPC --private-key $DEPLOY_KEY

# Register Agent B (same)
cast send $TREASURY_ADDRESS "registerAgent(address,address,address[],uint256,uint256,uint256)" \
  $AGENT_B $TESTNET_USDC "[$RECIPIENT]" 70000000 80000000 $EXPIRY \
  --rpc-url $RPC --private-key $DEPLOY_KEY

# Set shared budget $100 (100_000_000 USDC with 6 decimals)
cast send $TREASURY_ADDRESS "setGlobalBudget(uint256)" 100000000 \
  --rpc-url $RPC --private-key $DEPLOY_KEY
```

## Step 6: Fund Principal with Testnet USDC

```bash
# Principal approves Treasury to spend their USDC
cast send $TESTNET_USDC "approve(address,uint256)" $TREASURY_ADDRESS 100000000 \
  --rpc-url $RPC --private-key $PRINCIPAL_KEY
```

## Step 7: The Critical Test (P0 Go/No-Go)

Using HSP SDK, Agent A signs a Payment Mandate and executes through principal's EIP-7702 account:

```typescript
// Agent A pays $70 → should succeed
await executePayment(agentA, 1n, USDC, recipient, 70_000_000n, mandateHashA);

// Agent B pays $70 → should revert BudgetExceeded
try {
  await executePayment(agentB, 1n, USDC, recipient, 70_000_000n, mandateHashB);
  throw new Error("Agent B should have been blocked!");
} catch (e) {
  // Expected: BudgetExceeded
}

// Verify remaining budget = $30
const remaining = await treasury.remainingBudget(); // 30_000_000
```

**Expected results:**
| Action | Result | Budget After |
|---|---|---|
| Agent A pays $70 | ✅ Executed | $30 |
| Agent B pays $70 | ❌ `BudgetExceeded` | $30 (unchanged) |

## Step 8: Revocation Test

```bash
# Revoke Agent A
cast send $TREASURY_ADDRESS "revokeAgent(address)" $AGENT_A \
  --rpc-url $RPC --private-key $DEPLOY_KEY

# Agent A can no longer pay → AGENT_REVOKED
# Agent B still works
```

## Step 9: Mainnet Deployment (Dec 1–2)

Same steps on `https://mainnet.hsk.xyz` (chain 177) with:
- Real USDC: `0x054ed45810DbBAb8B27668922D110669c9D88D0a`
- Real HSK for gas
- Real USDC for payments

**Required to claim the $3,000 first prize.** Do not deposit large amounts until testnet validation passes.

---

## Verification Commands

```bash
# Check remaining budget
cast call $TREASURY_ADDRESS "remainingBudget()(uint256)" \
  --rpc-url $RPC

# Check agent status
cast call $TREASURY_ADDRESS "getAgent(address)" $AGENT_A \
  --rpc-url $RPC

# Verify DelegatedAccount code at principal
cast code $PRINCIPAL_ADDR --rpc-url $RPC

# View payment events
cast logs --from-block 0 --address $TREASURY_ADDRESS \
  --rpc-url $RPC
```

---

## Files Updated

| File | Change |
|---|---|
| `contracts/src/Treasury.sol` | `reserveAndPay(payer, agent, ...)`, `transferFrom(payer, ...)`, `AgentRevokedError` |
| `contracts/src/DelegatedAccount.sol` | No constructor args, `initialize()`, `owner` = principal payer |
| `contracts/test/ConcurrentSpendTest.sol` | 11 tests, all passing |
| `DEPLOY.md` | Corrected deployment guide |

## Remaining Before Mainnet

1. ✅ Contracts compile + 11/11 tests pass
2. ⬜ Testnet deployment + EIP-7702 authorization
3. ⬜ Testnet HSP settlement receipt verification
4. ⬜ Mainnet deployment
5. ⬜ Frontend + demo video

**The testnet HSP integration is your go/no-go gate.** Do not proceed to mainnet until step 7 produces a real HSP settlement receipt on testnet.
