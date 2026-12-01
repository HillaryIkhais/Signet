#!/bin/bash
# SIGNET Deployment Script — HSK Chain Testnet → Mainnet
# Run this with your own funded EOA. Never share your private key.

set -e

# ============================================================
# CONFIGURATION — EDIT THESE
# ============================================================
# Your funded EOA private keys (never commit these)
export DEPLOYER_PRIVATE_KEY="${DEPLOYER_PRIVATE_KEY:?Set DEPLOYER_PRIVATE_KEY}"
export PRINCIPAL_PRIVATE_KEY="${PRINCIPAL_PRIVATE_KEY:?Set PRINCIPAL_PRIVATE_KEY}"
export AGENT_A_PRIVATE_KEY="${AGENT_A_PRIVATE_KEY:?Set AGENT_A_PRIVATE_KEY}"
export AGENT_B_PRIVATE_KEY="${AGENT_B_PRIVATE_KEY:?Set AGENT_B_PRIVATE_KEY}"

# HSK Network
export RPC_URL="${RPC_URL:-https://testnet.hsk.xyz}"  # Use mainnet.hsk.xyz for mainnet
export CHAIN_ID="${CHAIN_ID:-133}"  # 177 for mainnet

# Testnet USDC — get from HSP chain registry: resolveChain("hashkey-testnet")
# Do NOT use mainnet USDC address on testnet
export TESTNET_USDC="${TESTNET_USDC:?Set TESTNET_USDC from HSP chain registry}"

# Recipient for payments
export RECIPIENT="${RECIPIENT:?Set recipient address}"

# Expiry: 7 days from now
export EXPIRY=$(($(date +%s) + 604800))

# ============================================================
# STEP 1: Deploy Treasury
# ============================================================
echo "=== Step 1: Deploy Treasury ==="
TREASURY_OUTPUT=$(forge create src/Treasury.sol:Treasury \
  --rpc-url $RPC_URL \
  --private-key $DEPLOYER_PRIVATE_KEY \
  --broadcast 2>&1)
echo "$TREASURY_OUTPUT"
TREASURY_ADDRESS=$(echo "$TREASURY_OUTPUT" | grep -oE '0x[a-fA-F0-9]{40}' | head -1)
echo "TREASURY_ADDRESS=$TREASURY_ADDRESS"

# ============================================================
# STEP 2: Deploy DelegatedAccount
# ============================================================
echo "=== Step 2: Deploy DelegatedAccount ==="
DELEGATED_OUTPUT=$(forge create src/DelegatedAccount.sol:DelegatedAccount \
  --rpc-url $RPC_URL \
  --private-key $DEPLOYER_PRIVATE_KEY \
  --broadcast 2>&1)
echo "$DELEGATED_OUTPUT"
DELEGATED_ACCOUNT_ADDRESS=$(echo "$DELEGATED_OUTPUT" | grep -oE '0x[a-fA-F0-9]{40}' | head -1)
echo "DELEGATED_ACCOUNT_ADDRESS=$DELEGATED_ACCOUNT_ADDRESS"

# ============================================================
# STEP 3: Wire Treasury → DelegatedAccount
# ============================================================
echo "=== Step 3: Set DelegatedAccount on Treasury ==="
cast send $TREASURY_ADDRESS "setDelegatedAccount(address)" $DELEGATED_ACCOUNT_ADDRESS \
  --rpc-url $RPC_URL --private-key $DEPLOYER_PRIVATE_KEY

# ============================================================
# STEP 4: Get Addresses
# ============================================================
export DEPLOYER_ADDRESS=$(cast wallet address --private-key $DEPLOYER_PRIVATE_KEY)
export PRINCIPAL_ADDRESS=$(cast wallet address --private-key $PRINCIPAL_PRIVATE_KEY)
export AGENT_A_ADDRESS=$(cast wallet address --private-key $AGENT_A_PRIVATE_KEY)
export AGENT_B_ADDRESS=$(cast wallet address --private-key $AGENT_B_PRIVATE_KEY)

echo "Deployer: $DEPLOYER_ADDRESS"
echo "Principal: $PRINCIPAL_ADDRESS"
echo "Agent A: $AGENT_A_ADDRESS"
echo "Agent B: $AGENT_B_ADDRESS"

# ============================================================
# STEP 5: EIP-7702 Authorization
# ============================================================
echo "=== Step 5: EIP-7702 setCode authorization ==="
# Principal delegates its EOA to DelegatedAccount code
cast wallet sign-auth --private-key $PRINCIPAL_PRIVATE_KEY \
  $DELEGATED_ACCOUNT_ADDRESS > /tmp/signet_auth.json

cast send --rpc-url $RPC_URL --private-key $PRINCIPAL_PRIVATE_KEY \
  --auth /tmp/signet_auth.json \
  0x

echo "Principal EOA now has DelegatedAccount code"

# ============================================================
# STEP 6: Initialize DelegatedAccount at Principal
# ============================================================
echo "=== Step 6: Initialize DelegatedAccount ==="
cast send --rpc-url $RPC_URL --private-key $PRINCIPAL_PRIVATE_KEY \
  $DELEGATED_ACCOUNT_ADDRESS \
  "initialize(address,address)" $TREASURY_ADDRESS $PRINCIPAL_ADDRESS

# Verify initialization
cast call $DELEGATED_ACCOUNT_ADDRESS "initialized()(bool)" \
  --rpc-url $RPC_URL

# ============================================================
# STEP 7: Register Agents
# ============================================================
echo "=== Step 7: Register Agents ==="

# Agent A: $70 max payment, $80 allocation
cast send $TREASURY_ADDRESS "registerAgent(address,address,address[],uint256,uint256,uint256)" \
  $AGENT_A_ADDRESS $TESTNET_USDC "[$RECIPIENT]" 70000000 80000000 $EXPIRY \
  --rpc-url $RPC_URL --private-key $DEPLOYER_PRIVATE_KEY

# Agent B: same
cast send $TREASURY_ADDRESS "registerAgent(address,address,address[],uint256,uint256,uint256)" \
  $AGENT_B_ADDRESS $TESTNET_USDC "[$RECIPIENT]" 70000000 80000000 $EXPIRY \
  --rpc-url $RPC_URL --private-key $DEPLOYER_PRIVATE_KEY

# ============================================================
# STEP 8: Set Global Budget $100
# ============================================================
echo "=== Step 8: Set Global Budget ==="
cast send $TREASURY_ADDRESS "setGlobalBudget(uint256)" 100000000 \
  --rpc-url $RPC_URL --private-key $DEPLOYER_PRIVATE_KEY

# ============================================================
# STEP 9: Fund Principal + Approve Treasury
# ============================================================
echo "=== Step 9: Fund Principal ==="
# Principal needs testnet USDC — get from HSP faucet first
# Then approve Treasury to spend it
cast send $TESTNET_USDC "approve(address,uint256)" $TREASURY_ADDRESS 100000000 \
  --rpc-url $RPC_URL --private-key $PRINCIPAL_PRIVATE_KEY

echo ""
echo "=== DEPLOYMENT COMPLETE ==="
echo "Treasury: $TREASURY_ADDRESS"
echo "DelegatedAccount: $DELEGATED_ACCOUNT_ADDRESS"
echo "Principal: $PRINCIPAL_ADDRESS"
echo "Agent A: $AGENT_A_ADDRESS"
echo "Agent B: $AGENT_B_ADDRESS"
echo "Testnet USDC: $TESTNET_USDC"
echo ""
echo "Next: Run the concurrent spend test (Agent A pays $70, Agent B blocked)"
echo "See SUBMISSION_CHECKLIST.md for the test sequence"
