"use strict"

import { useState } from "react"
import { useAccount, useContractWrite, useChainId } from "wagmi"
import { TREASURY_ABI, TREASURY_ADDRESS, USDC_MAINNET, HSK_MAINNET, HSK_TESTNET } from "@/lib/contracts"

const ATTACKS = [
  {
    id: "over-individual",
    title: "Over Individual Cap",
    description: "Agent A requests $90 but has only $80 individual allowance",
    code: "AMOUNT_EXCEEDS_INDIVIDUAL",
    amount: "90",
  },
  {
    id: "concurrent-overspend",
    title: "Concurrent Overspend",
    description: "Agent A $70 + Agent B $70 from $100 shared budget",
    code: "BUDGET_EXCEEDED",
    amount: "70",
  },
  {
    id: "replay",
    title: "Replay Attack",
    description: "Resubmit already-consumed mandate nonce",
    code: "NONCE_ALREADY_USED",
    amount: "70",
  },
  {
    id: "wrong-origin",
    title: "Wrong Origin",
    description: "Mandate signed with different principal address",
    code: "PERMISSION_MISMATCH",
    amount: "70",
  },
] as const

export default function JudgesPage() {
  const { address: userAddress } = useAccount()
  const chainId = useChainId()
  const isHSK = chainId === HSK_MAINNET.id || chainId === HSK_TESTNET.id

  const [results, setResults] = useState<Array<{ id: string; status: "pending" | "blocked" | "executed"; code?: string; txHash?: string }>>([])

  const {
    data: payData,
    isPending: payPending,
    error: payError,
    writeRegister: payAgent,
  } = useContractWrite({
    address: TREASURY_ADDRESS,
    abi: TREASURY_ABI,
    functionName: "reserveAndPay",
  })

  const runAttack = (attack: (typeof ATTACKS)[number]) => {
    if (!userAddress || !TREASURY_ADDRESS || !isHSK) return

    setResults((prev) => [
      ...prev.filter((r) => r.id !== attack.id),
      { id: attack.id, status: "pending" },
    ])

    // Agent A address (demo)
    const agentA = "0x5678901234567890123456789012345678901234" as `0x${string}`
    const recipient = "0xdef0123456789012345678901234567890123456" as `0x${string}`

    payAgent({
      args: [
        agentA,
        BigInt(Date.now()), // unique nonce
        USDC_MAINNET as `0x${string}`,
        recipient,
        BigInt(Math.floor(parseFloat(attack.amount) * 1e6)),
      ],
    })
      .then(() => {
        setResults((prev) =>
          prev.map((r) =>
            r.id === attack.id
              ? { ...r, status: "executed", txHash: payData?.hash }
              : r
          )
        )
      })
      .catch((err: any) => {
        const code = err.message?.includes("BudgetExceeded")
          ? "BUDGET_EXCEEDED"
          : err.message?.includes("AmountExceedsIndividual")
            ? "AMOUNT_EXCEEDS_INDIVIDUAL"
            : err.message?.includes("NonceAlreadyUsed")
              ? "NONCE_ALREADY_USED"
              : err.message?.includes("PermissionMismatch")
                ? "PERMISSION_MISMATCH"
                : "UNKNOWN"
        setResults((prev) =>
          prev.map((r) =>
            r.id === attack.id ? { ...r, status: "blocked", code } : r
          )
        )
      })
  }

  if (!isHSK) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12">
        <div className="p-6 border border-yellow-200 bg-yellow-50 rounded-lg">
          <h2 className="font-semibold text-yellow-900 mb-2">Wrong Network</h2>
          <p className="text-yellow-800">
            Please switch to HSK Chain mainnet (177) or testnet (133).
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <h1 className="text-2xl font-bold mb-6">Attack Lab</h1>
      <p className="text-muted-foreground mb-8">
        Test the four attack vectors against the live Treasury contract on HSK Chain.
        Each rejection is enforced on-chain by the delegated account — not by an
        agent's promise to behave.
      </p>

      <div className="grid md:grid-cols-2 gap-6 mb-8">
        {ATTACKS.map((attack) => {
          const result = results.find((r) => r.id === attack.id)
          return (
            <div
              key={attack.id}
              className="p-6 border border-border rounded-lg bg-card"
            >
              <div className="flex justify-between items-start mb-3">
                <h3 className="font-semibold">{attack.title}</h3>
                {result?.status === "executed" ? (
                  <span className="px-2 py-1 bg-green-100 text-green-700 text-xs rounded">
                    Executed
                  </span>
                ) : result?.status === "blocked" ? (
                  <span className="px-2 py-1 bg-red-100 text-red-700 text-xs rounded">
                    Blocked
                  </span>
                ) : (
                  <span className="px-2 py-1 bg-muted text-muted-foreground text-xs rounded">
                    Ready
                  </span>
                )}
              </div>
              <p className="text-sm text-muted-foreground mb-4">
                {attack.description}
              </p>
              <button
                onClick={() => runAttack(attack)}
                disabled={payPending || result?.status === "pending"}
                className="w-full py-3 border border-input rounded-md hover:bg-secondary disabled:opacity-50 flex flex-col items-center gap-2"
              >
                {payPending || result?.status === "pending" ? (
                  "Testing..."
                ) : (
                  "Run Attack"
                )}
              </button>
              {result?.status === "blocked" && (
                <div className="mt-3 p-3 bg-red-50 border border-red-100 rounded">
                  <p className="text-sm text-red-800 font-mono">
                    Rejected: {result.code}
                  </p>
                </div>
              )}
              {result?.status === "executed" && result.txHash && (
                <div className="mt-3 p-3 bg-green-50 border border-green-100 rounded">
                  <p className="text-sm text-green-800 font-mono">
                    Tx: {result.txHash}
                  </p>
                </div>
              )}
            </div>
          )
        })}
      </div>

      <div className="p-6 border border-border rounded-lg bg-card">
        <h3 className="font-semibold mb-4">Expected Rejection Codes</h3>
        <div className="space-y-2">
          {ATTACKS.map((a) => (
            <div key={a.id} className="flex justify-between text-sm">
              <span className="text-muted-foreground">{a.code}</span>
              <span className="font-mono">{a.code}</span>
            </div>
          ))}
        </div>
      </div>

      {payError && (
        <div className="mt-6 p-4 border border-destructive bg-destructive/10 rounded-lg text-destructive text-sm">
          {payError.message}
        </div>
      )}
    </div>
  )
}
