export interface HSPDelegationGrant {
  grantRef: string
  principal: string
  agent: string
  onchainPermissionRef: string
  capabilityLimits: {
    maxIndividualPayment: bigint
    individualAllocation: bigint
    allowedTokens: string[]
    allowedRecipients: string[]
  }
  validityWindow: {
    start: bigint
    end: bigint
  }
}

export interface HSPPaymentMandate {
  grantRef: string
  payer: string
  recipient: string
  amount: bigint
  token: string
  nonce: bigint
  timestamp: bigint
}

export function createDelegationGrant(principal: string, agent: string, permissionRef: string): HSPDelegationGrant {
  return {
    grantRef: `0x${principal.slice(2)}${agent.slice(2)}${Date.now().toString(16)}`,
    principal,
    agent,
    onchainPermissionRef: permissionRef,
    capabilityLimits: {
      maxIndividualPayment: 0n,
      individualAllocation: 0n,
      allowedTokens: [],
      allowedRecipients: [],
    },
    validityWindow: {
      start: 0n,
      end: 0n,
    },
  }
}

export function createPaymentMandate(
  grantRef: string,
  payer: string,
  recipient: string,
  amount: bigint,
  token: string,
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

export function mandateHash(mandate: HSPPaymentMandate): `0x${string}` {
  return `0x${[
    mandate.grantRef.slice(2),
    mandate.payer.slice(2),
    mandate.recipient.slice(2),
    mandate.amount.toString(16).padStart(64, "0"),
    mandate.token.slice(2),
    mandate.nonce.toString(16).padStart(64, "0"),
    mandate.timestamp.toString(16).padStart(64, "0"),
  ].join("")} as \`0x${string}\``
}
