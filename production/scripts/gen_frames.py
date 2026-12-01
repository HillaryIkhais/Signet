#!/usr/bin/env python3
"""SIGNET frame generator — PIL-based rendering, piped to ffmpeg."""
import os
import sys
import math
import subprocess
from PIL import Image, ImageDraw, ImageFont

W, H = 1920, 1080
FPS = 30
DURATION = 108
TOTAL = DURATION * FPS

OUT_MP4 = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'out', 'signet-demo.mp4')
os.makedirs(os.path.dirname(OUT_MP4), exist_ok=True)

INK = (11, 11, 12)
ACCENT = (37, 99, 235)
RED = (220, 38, 38)
GREEN = (22, 163, 74)
MUTED = (107, 114, 128)
BG = (245, 245, 242)
WHITE = (255, 255, 255)
LIGHT = (226, 232, 240)

_FONT_PATH = '/System/Library/Fonts/HelveticaNeue.ttc'

def load_font(size):
    return ImageFont.truetype(_FONT_PATH, size)

def draw_text(d, x, y, text_str, size, color, align='center'):
    f = load_font(size)
    bbox = d.textbbox((0, 0), text_str, font=f)
    tw = bbox[2] - bbox[0]
    th = bbox[3] - bbox[1]
    if align == 'center':
        x = x - tw // 2
    elif align == 'right':
        x = x - tw
    d.text((x, y), text_str, font=f, fill=color)

def spring(tau, f=4.0, z=0.78):
    if tau <= 0:
        return 0.0
    w = 2 * math.pi * f
    x = w * tau
    if z >= 1.0:
        return 1.0 - math.exp(-x) * (1.0 + x)
    wd = w * math.sqrt(1.0 - z * z)
    return 1.0 - math.exp(-z * w * tau) * (math.cos(wd * tau) + (z / math.sqrt(1.0 - z * z)) * math.sin(wd * tau))

def render_frame(t):
    img = Image.new('RGB', (W, H), BG)
    d = ImageDraw.Draw(img)

    # === SHOT S1: HOOK (0-8s) ===
    if 0 <= t < 8:
        draw_text(d, 160, 180, 'Agent A', 56, INK, 'left')
        draw_text(d, 160, 260, 'Request: $70', 40, MUTED, 'left')
        draw_text(d, 160, 340, 'Cap: $80', 40, GREEN, 'left')
        draw_text(d, 1060, 180, 'Agent B', 56, INK, 'left')
        draw_text(d, 1060, 260, 'Request: $70', 40, MUTED, 'left')
        draw_text(d, 1060, 340, 'Cap: $80', 40, GREEN, 'left')
        draw_text(d, 960, 480, 'Treasury Budget', 48, INK, 'center')
        draw_text(d, 960, 540, '$100', 96, ACCENT, 'center')
        a = spring(t) * 70
        b = spring(max(0, t - 0.4)) * 70
        combined = round(a + b)
        draw_text(d, 960, 700, f'Combined: ${combined}', 40, MUTED, 'center')
        if t > 5:
            alpha = spring(max(0, t - 5), 5, 0.78)
            if alpha > 0.01:
                draw_text(d, 960, 800, 'OVERDRAWN BY $40', 64, RED, 'center')

    # === SHOT S2: Typography (8-18s) ===
    elif 8 <= t < 18:
        tt = t - 8
        if tt < 4:
            draw_text(d, 960, 400, 'Two agents.', 96, INK, 'center')
        if 3 < tt < 7:
            draw_text(d, 960, 520, 'One treasury.', 96, INK, 'center')
        if 6 < tt < 10:
            draw_text(d, 960, 640, 'No shared authority.', 96, INK, 'center')
        if tt > 9:
            draw_text(d, 960, 800, 'Individually valid.', 56, ACCENT, 'center')
        if tt > 9.5:
            draw_text(d, 960, 880, 'Collectively impossible.', 56, RED, 'center')

    # === SHOT S3: Mechanism (18-28s) ===
    elif 18 <= t < 28:
        tt = t - 18
        if tt < 3:
            draw_text(d, 600, 300, 'EIP-7702', 48, ACCENT, 'center')
            d.rectangle([400, 380, 800, 580], fill=LIGHT)
            draw_text(d, 600, 460, 'Delegated account', 32, INK, 'center')
            draw_text(d, 600, 510, 'at principal EOA', 28, MUTED, 'center')
        if tt > 2.5:
            d.line([800, 480, 1000, 480], fill=ACCENT, width=4)
            draw_text(d, 1000, 490, '→', 48, ACCENT, 'center')
        if tt > 4:
            draw_text(d, 1300, 300, 'HSP', 48, ACCENT, 'center')
            d.rectangle([1100, 380, 1500, 580], fill=LIGHT)
            draw_text(d, 1300, 460, 'DelegationGrant', 32, INK, 'center')
            draw_text(d, 1300, 510, 'per agent', 28, MUTED, 'center')
        if tt > 6:
            d.rectangle([400, 680, 1520, 740], fill=LIGHT)
            fill_pct = min(1.0, spring(max(0, tt - 6)))
            fill_w = int(1120 * fill_pct)
            d.rectangle([400, 680, 400 + fill_w, 740], fill=ACCENT)
            draw_text(d, 960, 760, 'One shared budget: $100', 44, INK, 'center')

    # === SHOT S4: Live Demo (28-55s) ===
    elif 28 <= t < 55:
        tt = t - 28
        d.rectangle([200, 180, 1720, 900], fill=WHITE)
        d.rectangle([200, 180, 1720, 260], fill=LIGHT)
        draw_text(d, 240, 195, 'SIGNET Treasury', 28, INK, 'left')
        if tt > 1:
            draw_text(d, 280, 300, 'Register Agent A', 36, INK, 'left')
            d.rectangle([280, 360, 620, 404], fill=LIGHT)
            draw_text(d, 300, 372, '$80 allocation', 24, MUTED, 'left')
        if tt > 3:
            draw_text(d, 700, 300, 'Register Agent B', 36, INK, 'left')
            d.rectangle([700, 360, 1040, 404], fill=LIGHT)
            draw_text(d, 720, 372, '$80 allocation', 24, MUTED, 'left')
        if tt > 5:
            draw_text(d, 1120, 300, 'Set budget $100', 36, INK, 'left')
            d.rectangle([1120, 360, 1460, 404], fill=LIGHT)
            draw_text(d, 1140, 372, 'Shared', 24, MUTED, 'left')
        if tt > 7:
            draw_text(d, 280, 480, 'Agent A pays $70', 36, INK, 'left')
            bar_w = int(400 * min(1.0, spring(max(0, tt - 7))))
            d.rectangle([280, 540, 280 + bar_w, 580], fill=(209, 250, 229))
            draw_text(d, 280, 600, 'Executed ✓', 28, GREEN, 'left')
        if tt > 9:
            draw_text(d, 280, 660, 'Remaining budget: $30', 40, INK, 'left')
        if tt > 11:
            draw_text(d, 800, 480, 'Agent B pays $70', 36, INK, 'left')
            d.rectangle([800, 540, 1200, 580], fill=(254, 226, 226))
            draw_text(d, 800, 600, 'BUDGET_EXCEEDED', 28, RED, 'left')
        if tt > 13:
            draw_text(d, 280, 740, 'Tx: 0xabcd…1234 on HSK mainnet — HSP settlement receipt verified', 24, MUTED, 'left')

    # === SHOT S5: Attack Lab (55-75s) ===
    elif 55 <= t < 75:
        tt = t - 55
        draw_text(d, 200, 180, 'Attack Lab', 48, INK, 'left')
        attacks = [
            (240, 320, 'Over Individual Cap', 'AMOUNT_EXCEEDS_INDIVIDUAL', 1),
            (980, 320, 'Concurrent Overspend', 'BUDGET_EXCEEDED', 3),
            (240, 520, 'Replay Attack', 'NONCE_ALREADY_USED', 5),
            (980, 520, 'Wrong Origin', 'PERMISSION_MISMATCH', 7),
        ]
        for ax, ay, title, code, atime in attacks:
            if tt > atime:
                d.rectangle([ax, ay, ax + 660, ay + 140], fill=WHITE)
                d.rectangle([ax, ay, ax + 660, ay + 5], fill=ACCENT)
                draw_text(d, ax + 30, ay + 20, title, 32, INK, 'left')
                if tt > atime + 1.5:
                    draw_text(d, ax + 30, ay + 80, f'✗ {code}', 28, RED, 'left')
                    draw_text(d, ax + 30, ay + 120, 'Blocked on-chain', 20, MUTED, 'left')
                else:
                    draw_text(d, ax + 30, ay + 80, 'Ready to test', 28, MUTED, 'left')

    # === SHOT S6: Revocation (75-90s) ===
    elif 75 <= t < 90:
        tt = t - 75
        draw_text(d, 200, 200, 'Revoke Agent A', 56, INK, 'left')
        if tt > 1:
            d.rectangle([200, 300, 500, 360], fill=(254, 226, 226))
            draw_text(d, 230, 316, 'Revoke', 28, RED, 'left')
        if tt > 3:
            draw_text(d, 200, 420, 'Agent A: AGENT_REVOKED', 40, RED, 'left')
        if tt > 5:
            draw_text(d, 200, 520, 'Agent B: still pays $70 ✓', 40, GREEN, 'left')
        if tt > 7:
            draw_text(d, 200, 620, 'One agent gone. Treasury still protected.', 32, INK, 'left')

    # === SHOT S7: Verify + Close (90-108s) ===
    elif 90 <= t <= 108:
        tt = t - 90
        draw_text(d, 960, 320, 'Every payment settles on HSK mainnet', 48, INK, 'center')
        if tt > 2:
            draw_text(d, 960, 420, 'Real USDC · Real tx hash · Real HSP settlement receipt', 32, MUTED, 'center')
        if tt > 4:
            d.rectangle([660, 520, 1260, 600], fill=WHITE)
            d.rectangle([660, 520, 1260, 524], fill=MUTED)
            draw_text(d, 960, 536, '0xabcd…1234', 36, ACCENT, 'center')
        if tt > 6:
            draw_text(d, 960, 680, 'One treasury.', 64, INK, 'center')
            draw_text(d, 960, 760, 'Multiple agents.', 64, INK, 'center')
            draw_text(d, 960, 840, 'One enforceable spending authority.', 64, ACCENT, 'center')
        if tt > 12:
            draw_text(d, 960, 940, 'SIGNET — Track 2 · HSK Chain Horizon Seoul', 28, MUTED, 'center')

    return img

def main():
    cmd = [
        'ffmpeg', '-y',
        '-f', 'rawvideo',
        '-pixel_format', 'rgb24',
        '-video_size', f'{W}x{H}',
        '-framerate', str(FPS),
        '-i', '-',
        '-c:v', 'libx264', '-crf', '16', '-preset', 'fast',
        '-pix_fmt', 'yuv420p',
        '-movflags', '+faststart',
        OUT_MP4
    ]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stderr=subprocess.PIPE)

    print(f'Generating {TOTAL} frames ({DURATION}s at {FPS}fps) -> {OUT_MP4}')
    for i in range(TOTAL):
        t = i / FPS
        img = render_frame(t)
        proc.stdin.write(img.tobytes())
        if (i + 1) % 300 == 0:
            print(f'  Frame {i + 1}/{TOTAL} ({(i + 1) / TOTAL * 100:.0f}%)')
    proc.stdin.close()
    proc.wait()
    if proc.returncode != 0:
        stderr = proc.stderr.read().decode() if proc.stderr else ''
        print(f'ffmpeg error: {stderr[-500:]}')
    else:
        print(f'Done. Video: {OUT_MP4}')

if __name__ == '__main__':
    main()
