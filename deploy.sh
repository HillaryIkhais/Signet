#!/bin/bash
# SIGNET Deployment Script — HSK Chain Testnet
# Fixed: EIP-7702 initialization targets principal's EOA, not implementation contract

set -e

# ============================================================
# CONFIGURATION
# ============================================================
export DEPLOYER_PRIVATE_KEY="${DEPLOYER_PRIVATE_KEY:?Set DEPLOYER_PRIVATE_KEY}"
export PRINCIPAL_PRIVATE_KEY="${PRINCIPAL_PRIVATE_KEY:?Set PRINCIPAL_PRIVATE_KEY}"
export AGENT_A_PRIVATE_KEY="${AGENT_A_PRIVATE_KEY:?Set AGENT_A_PRIVATE_KEY}"
export AGENT_B_PRIVATE_KEY="${AGENT_B_PRIVATE_KEY:?Set AGENT_B_PRIVATE_KEY}"

export RPC_URL="${RPC_URL:-https://testnet.hsk.xyz}"
export CHAIN_ID="${CHAIN_ID:-133}"
export TESTNET_USDC="${TESTNET_USDC:?Set TESTNET_USDC from HSP chain registry}"
export RECIPIENT="${RECIPIENT:?Set RECIPIENT address}"
export EXPIRY=$(($(date +%s) + 604800))

# ============================================================
# STEP 1: Deploy Treasury
# ============================================================
echo "=== Step 1: Deploy Treasury ==="
TREASURY_OUTPUT=$(forge create src/Treasury.sol:Treasury \
  --rpc-url "$RPC_URL" \
  --private-key "$DEPLOYER_PRIVATE_KEY" \
  --broadcast 2>&1)
echo "$TREASURY_OUTPUT"
TREASURY_ADDRESS=$(echo "$TREASURY_OUTPUT" | grep -oE '0x[a-fA-F0-9]{40}' | head -1)
echo "TREASURY_ADDRESS=$TREASURY_ADDRESS"
export TREASURY_ADDRESS

# ============================================================
# STEP 2: Deploy DelegatedAccount IMPLEMENTATION
# ============================================================
echo "=== Step 2: Deploy DelegatedAccount Implementation ==="
DELEGATED_OUTPUT=$(forge create src/DelegatedAccount.sol:DelegatedAccount \
  --rpc-url "$RPC_URL" \
  --private-key "$DEPLOYER_PRIVATE_KEY" \
  --broadcast 2>&1)
echo "$DELEGATED_OUTPUT"
DELEGATED_IMPL_ADDRESS=$(echo "$DELEGATED_OUTPUT" | grep -oE '0x[a-fA-F0-9]{40}' | head -1)
echo "DELEGATED_IMPL_ADDRESS=$DELEGATED_IMPL_ADDRESS"
export DELEGATED_IMPL_ADDRESS

# ============================================================
# STEP 3: Wire Treasury → DelegatedAccount Implementation
# ============================================================
echo "=== Step 3: Set DelegatedAccount on Treasury ==="
cast send "$TREASURY_ADDRESS" "setDelegatedAccount(address)" "$DELEGATED_IMPL_ADDRESS" \
  --rpc-url "$RPC_URL" --private-key "$DEPLOYER_PRIVATE_KEY"

# ============================================================
# STEP 4: Get Addresses
# ============================================================
export DEPLOYER_ADDRESS=$(cast wallet address --private-key "$DEPLOYER_PRIVATE_KEY")
export PRINCIPAL_ADDRESS=$(cast wallet address --private-key "$PRINCIPAL_PRIVATE_KEY")
export AGENT_A_ADDRESS=$(cast wallet address --private-key "$AGENT_A_PRIVATE_KEY")
export AGENT_B_ADDRESS=$(cast wallet address --private-key "$AGENT_B_PRIVATE_KEY")

echo "Deployer:   $DEPLOYER_ADDRESS"
echo "Principal:  $PRINCIPAL_ADDRESS"
echo "Agent A:    $AGENT_A_ADDRESS"
echo "Agent B:    $AGENT_B_ADDRESS"

# ============================================================
# STEP 5: EIP-7702 Authorization (Principal's EOA → Implementation Code)
# ============================================================
echo "=== Step 5: EIP-7702 Authorization (Principal EOA) ==="
# Principal delegates its EOA to DelegatedAccount IMPLEMENTATION code
cast wallet sign-auth --private-key "$PRINCIPAL_PRIVATE_KEY" \
  "$DELEGATED_IMPL_ADDRESS" > /tmp/signet_auth.json

cast send --rpc-url "$RPC_URL" --private-key "$PRINCIPAL_PRIVATE_KEY" \
  --auth /tmp/signet_auth.json \
  0x

echo "Principal EOA now has DelegatedAccount code at its address"

# ============================================================
# STEP 6: Initialize DelegatedAccount AT PRINCIPAL'S EOA
# ============================================================
echo "=== Step 6: Initialize DelegatedAccount AT PRINCIPAL EOA ==="
# After setCode, the principal's EOA HAS the code. Initialize THERE.
cast send --rpc-url "$RPC_URL" --private-key "$PRINCIPAL_PRIVATE_KEY" \
  "$PRINCIPAL_ADDRESS" \
  "initialize(address,address)" "$TREASURY_ADDRESS" "$PRINCIPAL_ADDRESS"

# Verify initialization at principal's EOA
INITIALIZED=$(cast call "$PRINCIPAL_ADDRESS" "initialized()(bool)" --rpc-url "$RPC_URL")
echo "Initialized at principal: $INITIALIZED"

OWNER=$(cast call "$PRINCIPAL_ADDRESS" "owner()(address)" --rpc-url "$RPC_URL")
echo "Owner at principal: $OWNER"

# ============================================================
# STEP 7: Register Agents (via Treasury)
# ============================================================
echo "=== Step 7: Register Agents ==="
cast send "$TREASURY_ADDRESS" "registerAgent(address,address,address[],uint256,uint256,uint256)" \
  "$AGENT_A_ADDRESS" "$TESTNET_USDC" "[$RECIPIENT]" 70000000 80000000 "$EXPIRY" \
  --rpc-url "$RPC_URL" --private-key "$DEPLOYER_PRIVATE_KEY"

cast send "$TREASURY_ADDRESS" "registerAgent(address,address,address[],uint256,uint256,uint256)" \
  "$AGENT_B_ADDRESS" "$TESTNET_USDC" "[$RECIPIENT]" 70000000 80000000 "$EXPIRY" \
  --rpc-url "$RPC_URL" --private-key "$DEPLOYER_PRIVATE_KEY"

# ============================================================
# STEP 8: Set Global Budget $100
# ============================================================
echo "=== Step 8: Set Global Budget ==="
cast send "$TREASURY_ADDRESS" "setGlobalBudget(uint256)" 100000000 \
  --rpc-url "$RPC_URL" --private-key "$DEPLOYER_PRIVATE_KEY"

# ============================================================
# STEP 9: Fund Principal + Approve Treasury
# ============================================================
echo "=== Step 9: Fund Principal ==="
cast send "$TESTNET_USDC" "approve(address,uint256)" "$TREASURY_ADDRESS" 100000000 \
  --rpc-url "$RPC_URL" --private-key "$PRINCIPAL_PRIVATE_KEY"

# ============================================================
# DONE — Next: Run HSP Integration Test
# ============================================================
echo ""
echo "=== DEPLOYMENT COMPLETE ==="
echo "Treasury:           $TREASURY_ADDRESS"
echo "DelegatedAccount Impl: $DELEGATED_IMPL_ADDRESS"
echo "Principal EOA (code):  $PRINCIPAL_ADDRESS"
echo "Agent A:            $AGENT_A_ADDRESS"
echo "Agent B:            $AGENT_B_ADDRESS"
echo "Testnet USDC:       $TESTNET_USDC"
echo ""
echo "Next: Run HSP Integration Test"
echo "  cd scripts && node hsp-integration-test.js"