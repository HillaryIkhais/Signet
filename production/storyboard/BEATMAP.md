# SIGNET — Beat Map

**Duration target:** 108 seconds (90-150s range)
**Format:** 1920x1080, 16:9, 30 fps
**Music:** 115-123 BPM elite/sophisticated (Mixkit), drop on key visual moment
**Style:** One accent colour (blue #2563EB), ink #0B0B0C, warm off-white #F5F5F2, one thing moves at a time, springs damping ≥ 0.72

| Beat | Time | Duration | Content | Motion | Sound |
|------|------|----------|---------|--------|-------|
| B1 | 0-8 | 8s | **Hook**: Split screen. Agent A: "$70 request — approved". Agent B: "$70 request — approved". Treasury: "$100 budget". Both pass. Combined: $140. Red "OVERDRAWN $40" slams in. | One thing moves at a time. Values count up. Red flash on overdrawn. | Soft click per value change. Impact on overdrawn. |
| B2 | 8-18 | 10s | **The problem stated**: Typography. "Two agents. One treasury. No shared authority." Each word lands on its own beat. Then: "Individually valid. Collectively impossible." | Kinetic typography. Words scale in, accent colour on key words. | Subtle typewriter-style clicks. |
| B3 | 18-28 | 10s | **The mechanism**: EIP-7702 icon → "Delegated account at principal's EOA". HSP DelegationGrant arrow → "One grant per agent". Budget bar: $100 shared. | Diagram builds element by element. Spring-preset 170/26. | Soft whoosh per element entry. |
| B4 | 28-55 | 27s | **Live demo** (Reelbird footage): SIGNET UI. Register Agent A ($80), Agent B ($80). Set budget $100. Agent A pays $70 → executes, budget → $30. Agent B pays $70 → BUDGET_EXCEEDED blocked. | Screen recording with smooth cursor zoom on clicks. Callouts highlight tx hash. | UI clicks, soft tick per field fill. Success chime on pay. Block thud on reject. |
| B5 | 55-75 | 20s | **Attack lab** (Judges page): Four buttons. Over Individual Cap → AMOUNT_EXCEEDS_INDIVIDUAL. Concurrent Overspend → BUDGET_EXCEEDED. Replay → NONCE_ALREADY_USED. Wrong Origin → PERMISSION_MISMATCH. | Quick cuts. Each rejection flashes red code. | Click per button. Thud per rejection. |
| B6 | 75-90 | 15s | **Revocation**: Revoke Agent A. Agent A's next attempt → AGENT_REVOKED. Agent B still pays → executes. | Cursor moves to revoke button. Split-second flash. | Click. Revoke chime. Success on B. |
| B7 | 90-108 | 18s | **Verify + Close**: Tx hash on HashKey Scan. "One treasury. Multiple agents. One enforceable spending authority." HSP + EIP-7702 on HSK mainnet. CTA: DoraHacks submission. | Camera pulls back. Final hold with micro-drift (no frozen frame). | Music resolves. Final impact. |

**Music drop:** Beat B4 (28s) — the live demo first payment executes.
**Key visual moment:** Agent B's rejection at ~48s — the shared budget stops money on-chain.

**Layer list:**
- Background: warm off-white #F5F5F2
- Accent: blue #2563EB
- Text: ink #0B0B0C
- Font: Inter (system fallback)
- UI elements: rebuilt SIGNET screenshots
- Animated: budget bar, rejection codes, tx hash callout

**Sound plan:**
- Silence at start (0-1s) for hook impact
- Music enters at 1s, ducked under VO
- UI clicks, soft ticks, success chime, block thud, revoke chime
- Mixkit track: 115-123 BPM

**VO:** Conversational, human. Not corporate. Not AI assistant.

---

## Shot list (from BEATMAP)

| Shot | Start | End | Description |
|------|-------|-----|-------------|
| S1 | 0.0 | 8.0 | Hook: split screen overdrawn |
| S2 | 8.0 | 18.0 | Typography: problem statement |
| S3 | 18.0 | 28.0 | Mechanism diagram |
| S4 | 28.0 | 55.0 | Live demo footage |
| S5 | 55.0 | 75.0 | Attack lab four rejections |
| S6 | 75.0 | 90.0 | Revocation |
| S7 | 90.0 | 108.0 | Verify + close |

**Anti-cheat:** No frozen frames except final hold. Micro-drift on all still end cards.