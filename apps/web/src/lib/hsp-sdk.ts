import { hashMessage, hexToBytes, toHex } from "viem"

/**
 * SIGNET HSP SDK — integrates with HashKey Settlement Protocol
 * 
 * HSP DelegationGrant flow:
 * 1. Principal signs DelegationGrant authorizing agent to sign payment mandates
 * 2. Agent signs Payment Mandate referencing grantRef
 * 3. Delegated EIP-7702 account executes mandate via reserveAndPay
 * 4. HSP coordinator verifies grant and emits settlement receipt
 */

export interface HSPDelegationGrant {
  grantRef: `0x${string}`
  principal: `0x${string}`
  agent: `0x${string}`
  onchainPermissionRef: `0x${string}`
  capabilityLimits: {
    maxIndividualPayment: bigint
    individualAllocation: bigint
    allowedTokens: `0x${string}`[]
    allowedRecipients: `0x${string}`[]
  }
  validityWindow: {
    start: bigint
    end: bigint
  }
}

export interface HSPPaymentMandate {
  grantRef: `0x${string}`
  payer: `0x${string}`
  recipient: `0x${string}`
  amount: bigint
  token: `0x${string}`
  nonce: bigint
  timestamp: bigint
}

export interface HSPSettlementReceipt {
  mandateHash: `0x${string}`
  permissionRef: `0x${string}`
  agent: `0x${string}`
  recipient: `0x${string}`
  amount: bigint
  remainingBudget: bigint
  txHash: `0x${string}`
}

/**
 * Create a DelegationGrant for an agent.
 * The principal signs this off-chain; the grantRef is stored on-chain.
 */
export function createDelegationGrant(
  principal: `0x${string}`,
  agent: `0x${string}`,
  permissionRef: `0x${string}`,
  maxIndividualPayment: bigint,
  individualAllocation: bigint,
  allowedTokens: `0x${string}`[],
  allowedRecipients: `0x${string}`[],
  startTime: bigint,
  endTime: bigint
): HSPDelegationGrant {
  const grantRef = toHex(
    hexToBytes(
      principal.slice(2) +
        agent.slice(2) +
        permissionRef.slice(2) +
        startTime.toString(16).padStart(16, "0") +
        endTime.toString(16).padStart(16, "0")
    )
  )

  return {
    grantRef,
    principal,
    agent,
    onchainPermissionRef: permissionRef,
    capabilityLimits: {
      maxIndividualPayment,
      individualAllocation,
      allowedTokens,
      allowedRecipients,
    },
    validityWindow: { start: startTime, end: endTime },
  }
}

/**
 * Create a Payment Mandate for an agent to sign.
 * The agent signs this; the signed mandate is executed by the delegated account.
 */
export function createPaymentMandate(
  grantRef: `0x${string}`,
  payer: `0x${string}`,
  recipient: `0x${string}`,
  amount: bigint,
  token: `0x${string}`,
  nonce: bigint
): HSPPaymentMandate {
  return {
    grantRef,
    payer,
    recipient,
    amount,
    token,
    nonce,
    timestamp: BigInt(Math.floor(Date.now() / 1000)),
  }
}

/**
 * Hash a Payment Mandate for signing and on-chain verification.
 */
export function hashPaymentMandate(mandate: HSPPaymentMandate): `0x${string}` {
  const encoded = [
    mandate.grantRef.slice(2),
    mandate.payer.slice(2),
    mandate.recipient.slice(2),
    mandate.amount.toString(16).padStart(64, "0"),
    mandate.token.slice(2),
    mandate.nonce.toString(16).padStart(64, "0"),
    mandate.timestamp.toString(16).padStart(64, "0"),
  ].join("")
  return toHex(hexToBytes(encoded)) as `0x${string}`
}

/**
 * Parse an HSP settlement receipt event from transaction logs.
 * Called by the frontend after a payment executes.
 */
export function parseSettlementReceipt(
  txHash: `0x${string}`,
  logs: Array<{ topics: string[]; data: string }>
): HSPSettlementReceipt | null {
  // HSPReceipt event signature: HSPReceipt(bytes32 mandateHash, address agent, address recipient, uint256 amount, uint256 remainingBudget)
  const eventSignature = "0x" + hashMessage("HSPReceipt(bytes32,address,address,uint256,uint256)").slice(0, 10)

  for (const log of logs) {
    if (log.topics[0] !== eventSignature) continue

    return {
      mandateHash: log.topics[1] as `0x${string}`,
      permissionRef: log.topics[2] as `0x${string}`,
      agent: log.topics[3] as `0x${string}`,
      recipient: "0x" + log.data.slice(0, 64) as `0x${string}`,
      amount: BigInt("0x" + log.data.slice(64, 128)),
      remainingBudget: BigInt("0x" + log.data.slice(128, 192)),
      txHash,
    }
  }

  return null
}

/**
 * Verify that an HSP settlement receipt matches the expected mandate.
 * Returns true if the receipt is valid for the given mandate.
 */
export function verifySettlementReceipt(
  receipt: HSPSettlementReceipt,
  mandate: HSPPaymentMandate,
  expectedAgent: `0x${string}`
): boolean {
  if (receipt.mandateHash !== hashPaymentMandate(mandate)) return false
  if (receipt.agent !== expectedAgent) return false
  if (receipt.amount !== mandate.amount) return false
  return true
}
