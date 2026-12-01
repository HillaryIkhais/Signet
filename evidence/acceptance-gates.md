# Acceptance Gates — SIGNENT

All gates must pass before submission.

## Gate 1: Contracts compile
- [ ] `forge build` succeeds
- [ ] No compiler errors

## Gate 2: Test suite passes
- [ ] `forge test` — 7 passed, 0 failed
- [ ] Individual cap blocks over-limit spend
- [ ] Concurrent overspend blocked (shared budget)
- [ ] Replay nonce rejected
- [ ] Revocation blocks agent access
- [ ] Expired agent blocked
- [ ] Agent B works after Agent A revoked
- [ ] Delegated account executes payment

## Gate 3: Frontend loads
- [ ] `public/index.html` opens in browser
- [ ] viem loads from CDN
- [ ] Wallet connection works

## Gate 4: HSP integration
- [ ] DelegationGrant creation works
- [ ] Payment Mandate hashing works
- [ ] Settlement receipt parsing works

## Gate 5: Mainnet deployment
- [ ] Treasury deployed on HSK mainnet (177)
- [ ] DelegatedAccount deployed on HSK mainnet
- [ ] USDC deposited to treasury
- [ ] Tx hash visible on HashKey Scan

## Gate 6: Demo recording
- [ ] Video shows Register → Fund → Agent pays → Budget enforces → Revoke → Verify
- [ ] Money moment uncut (tx hash visible)
- [ ] Numbers match README

## Gate 7: Submission
- [ ] DoraHacks form complete
- [ ] Repo linked
- [ ] Video linked
- [ ] Hosted demo linked
