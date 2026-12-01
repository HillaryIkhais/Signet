# Judge Verification Guide — SIGNET

## 60-Second Verify

1. Open the hosted demo (link in DoraHacks submission)
2. Connect wallet to HSK Chain mainnet (177)
3. Navigate to `/treasury` — set shared budget to $100, register Agent A ($80 allocation) and Agent B ($80 allocation)
4. Navigate to `/judges` — run "Concurrent Overspend" attack: Agent A $70 executes, Agent B $70 blocked with `BUDGET_EXCEEDED`
5. Click the tx hash — view on HashKey Scan, confirm USDC transfer from delegated account
6. Navigate to `/dashboard` — confirm remaining budget is $30

## Key Evidence

| Claim | Where to see it |
|---|---|
| Shared budget blocks concurrent overspend | `/judges` page, `BUDGET_EXCEEDED` rejection |
| Real HSK mainnet tx hash | `/judges` or `/dashboard`, click through to HashKey Scan |
| HSP settlement receipt | Event log in tx receipt, parsed by HSP SDK |
| Revocation works | `/treasury`, revoke Agent A, Agent A can no longer pay |
| No arbitrary-call function | `DelegatedAccount.sol` — only `executePayment` and `isValidSignature` |

## Contract Addresses (set after deployment)

- Treasury: `0x...` (deployed on HSK mainnet)
- DelegatedAccount: `0x...` (at principal's EOA via EIP-7702)
- USDC: `0x054ed45810DbBAb8B27668922D110669c9D88D0a`

## Test Suite

```
forge test
7 passed, 0 failed
```
