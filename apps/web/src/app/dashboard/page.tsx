"use strict"

import { useEffect, useState } from "react"
import { useAccount, useContractRead, useChainId } from "wagmi"
import { TREASURY_ABI, TREASURY_ADDRESS, USDC_MAINNET, HSK_MAINNET, HSK_TESTNET } from "@/lib/contracts"

export default function DashboardPage() {
  const { address: userAddress } = useAccount()
  const chainId = useChainId()
  const isHSK = chainId === HSK_MAINNET.id || chainId === HSK_TESTNET.id

  const [globalBudget, setGlobalBudget] = useState<string>("0")
  const [spent, setSpent] = useState<string>("0")
  const [reserved, setReserved] = useState<string>("0")
  const [remainingBudget, setRemainingBudget] = useState<string>("0")
  const [agents, setAgents] = useState<Array<{
    address: string
    active: boolean
    revoked: boolean
    remaining: string
  }>>([])

  const {
    data: budgetData,
    isLoading: budgetLoading,
  } = useContractRead({
    address: TREASURY_ADDRESS,
    abi: TREASURY_ABI,
    functionName: "remainingBudget",
    enabled: !!TREASURY_ADDRESS && isHSK,
  })

  useEffect(() => {
    if (budgetData) setRemainingBudget(budgetData.toString())
  }, [budgetData])

  // Mock agent data for demo — in production this would be read from chain events
  const demoAgents = [
    {
      address: "0x5678...9abc",
      active: true,
      revoked: false,
      remaining: "$30.00",
    },
    {
      address: "0x9abc...def0",
      active: true,
      revoked: false,
      remaining: "$30.00",
    },
  ]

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
      <h1 className="text-2xl font-bold mb-6">Treasury Dashboard</h1>

      <div className="grid md:grid-cols-4 gap-6 mb-8">
        <div className="p-6 border border-border rounded-lg bg-card">
          <div className="text-xs text-muted-foreground uppercase tracking-wider mb-1">
            Global Budget
          </div>
          <div className="text-2xl font-mono font-bold">${globalBudget}</div>
        </div>
        <div className="p-6 border border-border rounded-lg bg-card">
          <div className="text-xs text-muted-foreground uppercase tracking-wider mb-1">
            Spent
          </div>
          <div className="text-2xl font-mono font-bold text-red-600">${spent}</div>
        </div>
        <div className="p-6 border border-border rounded-lg bg-card">
          <div className="text-xs text-muted-foreground uppercase tracking-wider mb-1">
            Reserved
          </div>
          <div className="text-2xl font-mono font-bold text-yellow-600">${reserved}</div>
        </div>
        <div className="p-6 border border-border rounded-lg bg-card">
          <div className="text-xs text-muted-foreground uppercase tracking-wider mb-1">
            Remaining
          </div>
          <div className="text-2xl font-mono font-bold text-green-600">${remainingBudget}</div>
        </div>
      </div>

      <div className="mb-8">
        <h2 className="font-semibold mb-4">Registered Agents</h2>
        <div className="border border-border rounded-lg overflow-hidden">
          <table className="w-full text-left">
            <thead className="bg-secondary">
              <tr>
                <th className="px-4 py-3 text-sm font-medium">Agent Address</th>
                <th className="px-4 py-3 text-sm font-medium">Status</th>
                <th className="px-4 py-3 text-sm font-medium">Remaining Allocation</th>
              </tr>
            </thead>
            <tbody>
              {demoAgents.map((agent) => (
                <tr key={agent.address} className="border-b border-border last:border-0">
                  <td className="px-4 py-3 font-mono text-sm">{agent.address}</td>
                  <td className="px-4 py-3">
                    {agent.revoked ? (
                      <span className="px-2 py-1 bg-red-100 text-red-700 text-xs rounded">
                        Revoked
                      </span>
                    ) : (
                      <span className="px-2 py-1 bg-green-100 text-green-700 text-xs rounded">
                        Active
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono text-sm">{agent.remaining}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="mb-8">
        <h2 className="font-semibold mb-4">Recent Payment Events</h2>
        <div className="border border-border rounded-lg overflow-hidden">
          <table className="w-full text-left">
            <thead className="bg-secondary">
              <tr>
                <th className="px-4 py-3 text-sm font-medium">Agent</th>
                <th className="px-4 py-3 text-sm font-medium">Recipient</th>
                <th className="px-4 py-3 text-sm font-medium">Amount</th>
                <th className="px-4 py-3 text-sm font-medium">Remaining Budget</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-border last:border-0">
                <td className="px-4 py-3 font-mono text-sm">0x5678...9abc</td>
                <td className="px-4 py-3 font-mono text-sm">0xdef0...1234</td>
                <td className="px-4 py-3 text-sm font-mono">$70.00</td>
                <td className="px-4 py-3 text-sm font-mono text-green-600">$30.00</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="text-xs text-muted-foreground mt-2">
          Payment events are emitted by the Treasury contract on HSK Chain. View
          full history on HashKey Scan.
        </p>
      </div>

      {budgetLoading && <p className="text-sm text-muted-foreground">Loading...</p>}
    </div>
  )
}
