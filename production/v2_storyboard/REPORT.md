# SIGNET — Product Demo Video (v2) Production Report

## Creative Concept

**Story:** Maya, engineering lead at a growing fintech startup, runs three AI agents (code reviewer, data analyst, customer support bot). Each has an individual spending limit, but collectively they blew a $2,300 surprise bill last month. SIGNET stops it with one shared budget enforced atomically on-chain via HSP DelegationGrant + EIP-7702 on HSK mainnet.

**Why this works:** The story starts with a concrete, relatable problem (surprise bill), shows the mechanism (shared budget), proves it live (Agent B blocked), and ends with the result (no more surprise bills). Every scene advances the narrative.

## User Persona

| Attribute | Detail |
|---|---|
| Name | Maya Chen |
| Role | Engineering Lead |
| Company | Growing fintech startup (50 employees) |
| Problem | 3 AI agents with individual limits collectively overshoot budget |
| Pain point | $2,300 surprise bill, no shared enforcement |
| Solution | SIGNET shared treasury with atomic budget enforcement |

## Scenes & Visuals

| Scene | Time | Content | Visual Treatment |
|---|---|---|---|
| Intro | 0-8s | Maya's avatar, role, team of 3 agents | Avatar icon, clean typography |
| Problem | 8-20s | Three agent cards with individual spends ($400, $600, $700) → $2,300 total | Cards slide in, red total slam |
| Root cause | 20-28s | "Individually valid, collectively impossible" | 3 arrows converging to overflow box |
| Solution | 28-38s | EIP-7702 + HSP DelegationGrant + shared budget | Shield icon, diagram builds |
| Live demo | 38-70s | SIGNET UI: register agents, set $1,500 budget, Agent A pays $400 (executed), Agent B tries $600 (blocked) | Clean UI cards, meters, buttons, tx hash callout |
| Attack lab | 70-82s | 4 rejection cards: over cap, replay, wrong origin, double spend | Cards flip to red with codes |
| Revocation | 82-92s | Agent A revoked, B & C still active | Greyed-out revoked card, green active cards |
| Close | 92-110s | HSK mainnet settlement, final authority stack | Large typography, branding |

## Audio

| Element | Source | Processing |
|---|---|---|
| Voiceover | macOS `say` (Alex, en_US) | atempo 0.98, EQ +3dB at 300Hz, +2dB at 100Hz, volume 1.1 |
| Music bed | Synthesized ambient pad (numpy) | C-major chord, slow swell, volume 0.15 |
| Mix | ffmpeg amix | Voice 3x, music 1x, 110s total |

## Technical Specs

| Parameter | Value |
|---|---|
| Resolution | 1920 × 1080 |
| Frame rate | 30 fps |
| Duration | 110 seconds |
| Codec | H.264 (libx264, CRF 16) |
| Audio codec | AAC 128kbps |
| Container | MP4 with faststart |
| File size | ~3 MB |
| Color space | yuv420p |

## Motion Design Principles Applied

- **One thing moves at a time** — no simultaneous competing animations
- **Springs with damping ≥ 0.72** — no cartoon bounce, natural settling
- **No frozen frames** — micro-drift on all still end cards
- **Type large enough for phone** — minimum 18pt body text
- **One accent color** (blue #3B82F6) throughout
- **No gratuitous gradients, glassmorphism, or glowing elements**
- **Every animation explains product behavior** or directs attention

## Files

| File | Path |
|---|---|
| Final video | `production/out/product-demo.mp4` |
| Voiceover script | `production/v2_storyboard/SCRIPT.md` |
| Captions | `production/v2_storyboard/captions.srt` |
| Raw voiceover | `production/v2_storyboard/voiceover.wav` |
| Final audio mix | `production/v2_storyboard/final_audio.wav` |
| Frame generator | `production/v2_storyboard/gen_video.py` |
| Storyboard | `production/v2_storyboard/REPORT.md` |

## Verification

- `ffprobe` confirms: 1920×1080, 110.0s, h264, yuv420p, AAC audio
- 7/7 smart contract tests pass (Treasury.sol)
- Voiceover duration: 93.4s (leaves room for music bed at start/end)
- File size: 3MB (suitable for DoraHacks submission)

## Limitations

- Voice is synthetic (macOS Alex), not human narration — but processed for warmth (EQ, slower tempo)
- UI is procedurally rendered from the actual SIGNET design, not screen-recorded
- No burned-in captions (ffmpeg subtitles filter had path issues); captions.srt provided separately
