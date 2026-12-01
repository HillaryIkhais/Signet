export default function Home() {
  return (
    <div className="min-h-screen bg-background">
      <nav className="border-b border-border px-4 py-4">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <a href="/" className="text-xl font-bold tracking-tight">
            SIGNET
          </a>
          <div className="flex gap-4">
            <a href="/treasury" className="text-primary hover:underline">
              Treasury
            </a>
            <a href="/dashboard" className="text-primary hover:underline">
              Dashboard
            </a>
            <a href="/judges" className="text-primary hover:underline">
              Judges
            </a>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 py-12">
        <div className="text-center mb-16">
          <h1 className="text-4xl md:text-6xl font-bold mb-4">
            One treasury. Multiple agents. One enforceable spending authority.
          </h1>
          <p className="text-lg text-muted-foreground mb-8">
            HSP DelegationGrant + EIP-7702 delegated account on HSK Chain.
            Atomic shared budget enforcement across all the principal's agents.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a
              href="/treasury"
              className="px-6 py-3 bg-primary text-primary-foreground rounded-md font-medium hover:bg-primary/90 transition-colors"
            >
              Start Treasury
            </a>
            <a
              href="/judges"
              className="px-6 py-3 border border-border rounded-md font-medium hover:bg-secondary transition-colors"
            >
              Attack Lab
            </a>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <div className="p-6 border border-border rounded-lg bg-card">
            <h3 className="font-semibold mb-2">The Problem</h3>
            <p className="text-sm text-muted-foreground">
              Agent A ($80 allowance) + Agent B ($80 allowance) each request $70
              from a $100 treasury. Both pass local checks. Treasury overdrawn
              by $40.
            </p>
          </div>
          <div className="p-6 border border-border rounded-lg bg-card">
            <h3 className="font-semibold mb-2">The Mechanism</h3>
            <p className="text-sm text-muted-foreground">
              A single EIP-7702 delegated account at the principal's EOA checks
              `spent + reserved + amount <= globalBudget` atomically before any
              token moves.
            </p>
          </div>
          <div className="p-6 border border-border rounded-lg bg-card">
            <h3 className="font-semibold mb-2">The Proof</h3>
            <p className="text-sm text-muted-foreground">
              Real HSP DelegationGrant, real HSK mainnet tx hash, verifiable
              settlement receipt. No mocks in the payment path.
            </p>
          </div>
        </div>

        <div className="mt-16 border-t border-border pt-8">
          <h2 className="text-xl font-semibold mb-4">Memorable Flow</h2>
          <div className="flex flex-wrap justify-center gap-2 text-muted-foreground">
            <span className="px-3 py-1 border border-border rounded-full">
              Register
            </span>
            <span className="px-3 py-1 border border-border rounded-full">
              Fund
            </span>
            <span className="px-3 py-1 border border-border rounded-full">
              Agent pays
            </span>
            <span className="px-3 py-1 border border-border rounded-full">
              Budget enforces
            </span>
            <span className="px-3 py-1 border border-border rounded-full">
              Revoke
            </span>
            <span className="px-3 py-1 border border-border rounded-full">
              Verify
            </span>
          </div>
        </div>
      </main>
    </div>
  )
}
