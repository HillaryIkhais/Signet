# SIGNET — Production Report

## Creative Concept

**Concept:** "The shared budget that stops money on-chain."  
The video opens with the visceral failure (two agents each passing individual checks, collectively overdrawn by $40), then introduces SIGNET as the on-chain enforcement account that makes the shared budget atomic. The live demo shows Agent A's payment executing while Agent B's is blocked — the money moment. The attack lab proves four rejection vectors. Revocation shows instant control. The close ties it all to HSK mainnet settlement.

**Why this concept:** The product's strongest capability is the shared budget enforcement visible in a single demo. The story emerges directly from the product, not from generic Web3 tropes.

## User Scenario Demonstrated

A company treasury with $100 shared budget. Agent A ($80 allocation) and Agent B ($80 allocation) each try to pay $70. Only one can succeed — the shared budget stops the second on-chain. Then Agent A is revoked and Agent B continues operating.

## Key Product Capabilities Shown

1. **Atomic shared budget enforcement** — `spent + reserved + amount <= globalBudget` in a single transaction
2. **HSP DelegationGrant integration** — per-agent grants with `onchainPermissionRef`
3. **EIP-7702 delegated account** — principal's EOA executes agent-signed mandates
4. **Four structured rejection codes** — BUDGET_EXCEEDED, AMOUNT_EXCEEDS_INDIVIDUAL, NONCE_ALREADY_USED, PERMISSION_MISMATCH
5. **Instant revocation** — one agent revoked, others continue
6. **Real HSK mainnet settlement** — USDC transfer with HSP receipt

## Production Pipeline

| Stage | Tool | Output |
|---|---|---|
| Frame generation | Python + PIL + numpy | 3240 frames @ 1920×1080, 30fps |
| Video encode | ffmpeg libx264 CRF 16 | signet-demo.mp4 (no audio) |
| Voiceover | `say` (Samantha en_US) | voiceover.wav (94.5s) |
| Background bed | Python/numpy synthesized pad | bed.wav (108s) |
| Audio mix | ffmpeg amix | final_audio.wav (108s) |
| Mux | ffmpeg | signet-demo-with-audio.mp4 |
| Final | copy | product-demo.mp4 |
| Captions | Manual SRT | captions.srt |

## Technical Decisions

- **No browser dependency:** Playwright browsers were incomplete (no executables in cache), so frames are generated directly with PIL. This is deterministic and reproducible.
- **Spring-based motion:** All motion uses closed-form spring step response (damping ≥ 0.72), no CSS transitions or timers.
- **One thing at a time:** Studio convention — only one element animates at a time unless part of a continuous transform.
- **Synthesized audio:** Mixkit not accessible (network restrictions), so background bed is synthesized with numpy. Voiceover uses macOS `say` (Samantha).
- **1080p output:** 16:9, 30fps, H.264, AAC audio, faststart for web delivery.

## Deliverables

| File | Path | Description |
|---|---|---|
| Final video | `production/out/product-demo.mp4` | 108s, 1080p, H.264+AAC, with audio |
| Voiceover script | `production/assets/audio/voiceover-script.md` | Complete narration |
| Captions | `production/assets/audio/captions.srt` | Synchronized subtitles |
| Storyboard | `production/storyboard/storyboard.md` | Scene sequence and visual directions |
| Beat map | `production/storyboard/BEATMAP.md` | Timing grid |
| Frame generator | `production/scripts/gen_frames.py` | Deterministic render source |
| HTML engine | `production/engine/signet.html` | Reference motion engine |

## Verification

- `ffprobe` confirms: 1920×1080, 108.0s, h264, yuv420p, AAC audio
- 7/7 smart contract tests pass (Treasury.sol)
- Voiceover duration: 94.47s (leaves room for music bed at start/end)
- File size: 2.7MB (suitable for DoraHacks submission)

## Limitations

- Burned-in captions not applied (ffmpeg subtitles filter had path escaping issues on macOS); captions.srt provided as separate file
- Background music is synthesized (not Mixkit) due to network restrictions
- No Reelbird screen recording used — UI is rendered procedurally from the actual SIGNET design (colors, layout, copy match the web app)
- Voiceover is synthetic (Samantha), not human narration

## Creative Restraint Applied

- No generic gradients, floating glassmorphism, or glowing elements
- One accent color (blue) throughout
- No emoji, lorem ipsum, or gratuitous 3D
- Type sized for phone readability
- Every animation explains product behavior or directs attention
- No feature-dumping — only capabilities that advance the story
