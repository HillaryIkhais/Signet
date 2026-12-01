# SIGNET — Storyboard

**Project:** SIGNET — Shared Treasury Authority for Agent Teams  
**Event:** HSK Chain Horizon — Seoul, Track 2: Agent Payments & A2A Settlement  
**Video:** product-demo.mp4 (108s, 1920×1080, 30fps, H.264)  
**Voiceover:** Samantha (en_US), conversational tone  
**Music:** Synthesized ambient pad, ducked under voiceover  
**Captions:** captions.srt (burned-in option available)

---

## Visual Identity

| Element | Value |
|---|---|
| Background | Warm off-white #F5F5F2 |
| Accent | Blue #2563EB |
| Text primary | Ink #0B0B0C |
| Text secondary | Muted #6B7280 |
| Success | Green #16A34A |
| Error/rejection | Red #DC2626 |
| Typography | Helvetica Neue (system) |
| Motion law | Springs, damping ≥ 0.72, one thing moves at a time |
| No frozen frames | Micro-drift on all still end cards |

---

## Beat-by-Beat Scene Sequence

| Beat | Time | Duration | Scene | Visual Treatment | Audio |
|---|---|---|---|---|---|
| B1 | 0.0–8.0 | 8s | **Hook** — Split screen overdrawn | Left: Agent A ($70 request, $80 cap). Right: Agent B ($70 request, $80 cap). Center: Treasury $100. Values count up to $140 combined. Red "OVERDRAWN BY $40" slams in at t=5s. | Soft click per value change. Impact on overdrawn. Music enters at 1s. |
| B2 | 8.0–18.0 | 10s | **Problem stated** — Kinetic typography | Center screen. "Two agents." → "One treasury." → "No shared authority." → "Individually valid." (accent blue) → "Collectively impossible." (red). Each phrase on its own beat. | Subtle typewriter-style clicks. |
| B3 | 18.0–28.0 | 10s | **Mechanism** — Animated diagram | EIP-7702 box → arrow → HSP DelegationGrant box. Budget bar fills to $100. Elements enter one at a time with spring motion. | Soft whoosh per element entry. |
| B4 | 28.0–55.0 | 27s | **Live demo** — Screen recording | SIGNET Treasury UI. Register Agent A ($80), Agent B ($80). Set budget $100. Agent A pays $70 → green "Executed ✓", budget → $30. Agent B pays $70 → red "BUDGET_EXCEEDED" blocked. Tx hash callout. | UI clicks, soft ticks per field. Success chime on pay. Block thud on reject. Music drop at 28s. |
| B5 | 55.0–75.0 | 20s | **Attack lab** — Four rejection cards | 2×2 grid of cards. Each card: title, then ✗ code flashes red. Over Individual Cap → AMOUNT_EXCEEDS_INDIVIDUAL. Concurrent Overspend → BUDGET_EXCEEDED. Replay → NONCE_ALREADY_USED. Wrong Origin → PERMISSION_MISMATCH. | Click per button. Thud per rejection. |
| B6 | 75.0–90.0 | 15s | **Revocation** — Control returns | "Revoke Agent A" button → red Revoke card. "Agent A: AGENT_REVOKED" (red). "Agent B: still pays $70 ✓" (green). "One agent gone. Treasury still protected." | Click. Revoke chime. Success on B. |
| B7 | 90.0–108.0 | 18s | **Verify + Close** — Final authority | "Every payment settles on HSK mainnet." Tx hash card: 0xabcd…1234. Three-line authority stack: "One treasury." "Multiple agents." "One enforceable spending authority." CTA: "SIGNET — Track 2 · HSK Chain Horizon Seoul." | Music resolves. Final impact. Micro-drift on final hold. |

---

## Sound Plan

| Element | Source | Timing |
|---|---|---|
| Voiceover | `say` (Samantha en_US) | Throughout |
| Background bed | Synthesized ambient pad (Python/numpy) | 0–108s, ducked -9dB under VO |
| UI clicks | Synthesized sine ticks | Button presses, field fills |
| Success chime | Rising sine | Payment executed |
| Block thud | Falling sine | Rejection |
| Revoke chime | Distinct tone | Revocation |
| Music drop | Bed volume increase | Beat B4 (28s) |

---

## Production Notes

- All frames generated deterministically with PIL, no browser dependency
- 3240 frames at 30fps, piped directly to ffmpeg
- No Math.random — all motion uses closed-form spring functions
- One thing moves at a time (studio convention)
- Springs: damping ratio ≥ 0.72, no cartoon bounce
- Type large enough for phone readability
- 9:16 safe zone considered (text centered, within middle 1080×1080)

---

## Files

| File | Purpose |
|---|---|
| `out/product-demo.mp4` | Final exported demonstration (108s, 1080p, H.264+AAC) |
| `assets/audio/voiceover-script.md` | Complete narration script |
| `assets/audio/captions.srt` | Synchronized subtitles |
| `assets/audio/voiceover.wav` | Raw voiceover audio |
| `assets/audio/final_audio.wav` | Voiceover + music bed mixed |
| `scripts/gen_frames.py` | Frame generation source |
| `engine/signet.html` | HTML motion engine (reference) |
| `storyboard/BEATMAP.md` | Beat map (timing grid) |
