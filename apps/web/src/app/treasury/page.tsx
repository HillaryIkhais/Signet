"use strict"

import { useState, useEffect } from "react"
import { useAccount, useContractWrite, useContractRead, useChainId } from "wagmi"
import { TREASURY_ABI, TREASURY_ADDRESS, USDC_MAINNET, HSK_MAINNET, HSK_TESTNET } from "@/lib/contracts"

export default function TreasuryPage() {
  const { address: userAddress } = useAccount()
  const chainId = useChainId()
  const isHSK = chainId === HSK_MAINNET.id || chainId === HSK_TESTNET.id

  const [globalBudget, setGlobalBudget] = useState<string>("0")
  const [remainingBudget, setRemainingBudget] = useState<string>("0")
  const [agentAddress, setAgentAddress] = useState("")
  const [agentAllocation, setAgentAllocation] = useState("")
  const [maxPayment, setMaxPayment] = useState("")
  const [expiry, setExpiry] = useState("")
  const [recipient, setRecipient] = useState("")
  const [paymentAmount, setPaymentAmount] = useState("")
  const [nonce, setNonce] = useState("1")
  const [message, setMessage] = useState("")
  const [messageType, setMessageType] = useState<"success" | "error" | "info">("info")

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

  const {
    data: registerData,
    isPending: registerPending,
    error: registerError,
    reset: resetRegister,
    writeRegister: registerAgent,
  } = useContractWrite({
    address: TREASURY_ADDRESS,
    abi: TREASURY_ABI,
    functionName: "registerAgent",
  })

  const {
    data: budgetSetData,
    isPending: budgetSetPending,
    writeRegister: setGlobalBudgetFn,
  } = useContractWrite({
    address: TREASURY_ADDRESS,
    abi: TREASURY_ABI,
    functionName: "setGlobalBudget",
  })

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

  const handleRegister = () => {
    if (!userAddress) {
      setMessage("Connect wallet first")
      setMessageType("error")
      return
    }
    registerAgent({
      args: [
        agentAddress as `0x${string}`,
        USDC_MAINNET as `0x${string}`,
        [recipient as `0x${string}`],
        BigInt(Math.floor(parseFloat(maxPayment) * 1e6)),
        BigInt(Math.floor(parseFloat(agentAllocation) * 1e6)),
        BigInt(Math.floor(new Date(expiry).getTime() / 1000)),
      ],
    })
    resetRegister()
  }

  const handleSetBudget = () => {
    setGlobalBudgetFn({
      args: [BigInt(Math.floor(parseFloat(globalBudget) * 1e6))],
    })
  }

  const handlePay = () => {
    payAgent({
      args: [
        agentAddress as `0x${string}`,
        BigInt(parseInt(nonce)),
        USDC_MAINNET as `0x${string}`,
        recipient as `0x${string}`,
        BigInt(Math.floor(parseFloat(paymentAmount) * 1e6)),
      ],
    })
  }

  if (!isHSK) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12">
        <div className="p-6 border border-yellow-200 bg-yellow-50 rounded-lg">
          <h2 className="font-semibold text-yellow-900 mb-2">Wrong Network</h2>
          <p className="text-yellow-800">
            Please switch to HSK Chain mainnet (177) or testnet (133) to use the treasury.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-12">
      <h1 className="text-2xl font-bold mb-6">Treasury Control</h1>

      <div className="grid md:grid-cols-2 gap-6 mb-8">
        <div className="p-6 border border-border rounded-lg bg-card">
          <h2 className="font-semibold mb-4">Set Shared Budget</h2>
          <div className="flex gap-2">
            <input
              type="number"
              step="0.01"
              value={globalBudget}
              onChange={(e) => setGlobalBudget(e.target.value)}
              placeholder="$100.00"
              className="flex-1 border border-input rounded-md px-3 py-2"
            />
            <button
              onClick={handleSetBudget}
              disabled={budgetSetPending}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50"
            >
              {budgetSetPending ? "Setting..." : "Set Budget"}
            </button>
          </div>
        </div>

        <div className="p-6 border border-border rounded-lg bg-card">
          <h2 className="font-semibold mb-4">Remaining Budget</h2>
          <div className="text-2xl font-mono font-bold">
            ${(parseFloat(remainingBudget) / 1e6).toFixed(2)}
          </div>
          <p className="text-sm text-muted-foreground mt-2">
            Atomic enforcement: spent + reserved + amount &lt;= globalBudget
          </p>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6 mb-8">
        <div className="p-6 border border-border rounded-lg bg-card">
          <h2 className="font-semibold mb-4">Register Agent</h2>
          <div className="space-y-3">
            <input
              type="text"
              placeholder="Agent address"
              value={agentAddress}
              onChange={(e) => setAgentAddress(e.target.value)}
              className="border border-input rounded-md px-3 py-2"
            />
            <input
              type="text"
              placeholder="Allowed recipient"
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              className="border border-input rounded-md px-3 py-2"
            />
            <input
              type="number"
              step="0.01"
              placeholder="Max individual payment ($)"
              value={maxPayment}
              onChange={(e) => setMaxPayment(e.target.value)}
              className="border border-input rounded-md px-3 py-2"
            />
            <input
              type="number"
              step="0.01"
              placeholder="Individual allocation ($)"
              value={agentAllocation}
              onChange={(e) => setAgentAllocation(e.target.value)}
              className="border border-input rounded-md px-3 py-2"
            />
            <input
              type="datetime-local"
              value={expiry}
              onChange={(e) => setExpiry(e.target.value)}
              className="border border-input rounded-md px-3 py-2"
            />
            <button
              onClick={handleRegister}
              disabled={registerPending}
              className="w-full py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50"
            >
              {registerPending ? "Registering..." : "Register Agent"}
            </button>
          </div>
        </div>

        <div className="p-6 border border-border rounded-lg bg-card">
          <h2 className="font-semibold mb-4">Agent Payment</h2>
          <div className="space-y-3">
            <input
              type="text"
              placeholder="Agent address"
              value={agentAddress}
              onChange={(e) => setAgentAddress(e.target.value)}
              className="border border-input rounded-md px-3 py-2"
            />
            <input
              type="text"
              placeholder="Recipient"
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              className="border border-input rounded-md px-3 py-2"
            />
            <input
              type="number"
              step="0.01"
              placeholder="Amount ($)"
              value={paymentAmount}
              onChange={(e) => setPaymentAmount(e.target.value)}
              className="border border-input rounded-md px-3 py-2"
            />
            <input
              type="number"
              placeholder="Nonce"
              value={nonce}
              onChange={(e) => setNonce(e.target.value)}
              className="border border-input rounded-md px-3 py-2"
            />
            <button
              onClick={handlePay}
              disabled={payPending}
              className="w-full py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50"
            >
              {payPending ? "Executing..." : "Execute Payment"}
            </button>
          </div>
        </div>
      </div>

      {registerPending && <p className="text-sm text-muted-foreground">Registering agent...</p>}
      {budgetSetPending && <p className="text-sm text-muted-foreground">Setting budget...</p>}
      {payPending && <p className="text-sm text-muted-foreground">Executing payment...</p>}

      {registerError && (
        <div className="p-4 border border-destructive bg-destructive/10 rounded-lg text-destructive text-sm">
          {registerError.message}
        </div>
      )}
      {payError && (
        <div className="p-4 border border-destructive bg-destructive/10 rounded-lg text-destructive text-sm">
          {payError.message}
        </div>
      )}

      {message && (
        <div className={`p-4 rounded-lg mt-4 ${
          messageType === "success"
            ? "bg-green-50 border border-green-200 text-green-900"
            : messageType === "error"
              ? "bg-red-50 border border-red-200 text-red-900"
              : "bg-blue-50 border border-blue-200 text-blue-900"
        }`}>
          {message}
        </div>
      )}
    </div>
  )
}
