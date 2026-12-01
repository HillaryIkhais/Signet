#!/usr/bin/env python3
"""SIGNET v2 — Real motion graphics demo video.
PIL-based frame generation, piped to ffmpeg.
Tells Maya's story: surprise $2,300 bill → SIGNET shared budget → no more overspend.
"""
import os
import sys
import math
import subprocess
from PIL import Image, ImageDraw, ImageFont

W, H = 1920, 1080
FPS = 30
DURATION = 110
TOTAL = DURATION * FPS  # 3300 frames

OUT_MP4 = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'out', 'signet-demo-v2.mp4')
os.makedirs(os.path.dirname(OUT_MP4), exist_ok=True)

# Palette
INK = (15, 23, 42)        # Slate 900
ACCENT = (59, 130, 246)   # Blue 500
ACCENT_DARK = (30, 58, 138)  # Blue 900
GREEN = (34, 197, 94)     # Green 500
RED = (239, 68, 68)       # Red 500
AMBER = (245, 158, 11)    # Amber 500
BG = (248, 250, 252)      # Slate 50
CARD = (255, 255, 255)    # White
BORDER = (226, 232, 240)  # Slate 200
MUTED = (100, 116, 139)   # Slate 500
LIGHT_BLUE = (219, 234, 254)  # Blue 100
LIGHT_RED = (254, 226, 226)   # Red 100
LIGHT_GREEN = (220, 252, 231) # Green 100

_FONT_BOLD = '/System/Library/Fonts/Supplemental/Verdana Bold.ttf'
_FONT_REG = '/System/Library/Fonts/Helvetica.ttc'
_FONT_MONO = '/System/Library/Fonts/Menlo.ttc'

def font(path, size):
    try:
        return ImageFont.truetype(path, size)
    except Exception:
        return ImageFont.load_default()

def f_bold(size): return font(_FONT_BOLD, size)
def f_reg(size): return font(_FONT_REG, size)
def f_mono(size): return font(_FONT_MONO, size)

def spring(tau, f=3.5, z=0.80):
    if tau <= 0:
        return 0.0
    w = 2 * math.pi * f
    x = w * tau
    if z >= 1.0:
        return 1.0 - math.exp(-x) * (1.0 + x)
    wd = w * math.sqrt(1.0 - z * z)
    return 1.0 - math.exp(-z * w * tau) * (math.cos(wd * tau) + (z / math.sqrt(1.0 - z * z)) * math.sin(wd * tau))

def ease_io(t):
    return t * t * (3.0 - 2.0 * t)

class Canvas:
    def __init__(self, bg=BG):
        self.img = Image.new('RGB', (W, H), bg)
        self.d = ImageDraw.Draw(self.img)
    def rect(self, x, y, w, h, color, radius=0):
        if radius > 0:
            self.d.rounded_rectangle([x, y, x + w, y + h], radius=radius, fill=color)
        else:
            self.d.rectangle([x, y, x + w, y + h], fill=color)
    def text(self, x, y, s, size, color, align='center', bold=False, reg=False, mono=False):
        fpath = _FONT_BOLD if bold else (_FONT_MONO if mono else _FONT_REG)
        f = font(fpath, size)
        bbox = self.d.textbbox((0, 0), s, font=f)
        tw = bbox[2] - bbox[0]
        th = bbox[3] - bbox[1]
        if align == 'center':
            x = x - tw // 2
        elif align == 'right':
            x = x - tw
        self.d.text((x, y), s, font=f, fill=color)
    def line(self, x1, y1, x2, y2, color, width=2):
        self.d.line([x1, y1, x2, y2], fill=color, width=width)
    def circle(self, cx, cy, r, color, outline=None, ow=0):
        self.d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=color, outline=outline, width=ow)
    def arrow(self, x1, y1, x2, y2, color, width=4, head=16):
        self.line(x1, y1, x2, y2, color, width)
        import math as m
        ang = m.atan2(y2 - y1, x2 - x1)
        hx1 = x2 - head * m.cos(ang - 0.4)
        hy1 = y2 - head * m.sin(ang - 0.4)
        hx2 = x2 - head * m.cos(ang + 0.4)
        hy2 = y2 - head * m.sin(ang + 0.4)
        self.d.polygon([(x2, y2), (hx1, hy1), (hx2, hy2)], fill=color)
    def get(self):
        return self.img

def card(c, x, y, w, h, color=CARD, radius=16, shadow=True):
    if shadow:
        c.rect(x + 4, y + 4, w, h, (0, 0, 0), radius=radius)  # shadow
        c.rect(x, y, w, h, (200, 210, 220), radius=radius)   # shadow base
    c.rect(x, y, w, h, color, radius=radius)

def avatar(c, cx, cy, r, initials, color=ACCENT):
    c.circle(cx, cy, r, color)
    c.text(cx, cy - r // 3, initials, int(r * 0.6), CARD, bold=True)

def meter(c, x, y, w, h, pct, color=ACCENT, bg=BORDER, radius=8):
    c.rect(x, y, w, h, bg, radius=radius)
    fill_w = int(w * pct)
    if fill_w > 0:
        c.rect(x, y, fill_w, h, color, radius=radius)

def btn(c, x, y, w, h, label, color=ACCENT, radius=8, text_color=CARD, size=20):
    c.rect(x, y, w, h, color, radius=radius)
    c.text(x + w // 2, y + h // 2 - size // 3, label, size, text_color, bold=True)

def scene_bg(c):
    c.rect(0, 0, W, H, BG)

def transition_fade(c, alpha):
    """Overlay a semi-transparent white/black fade."""
    c.rect(0, 0, W, H, (255, 255, 255), radius=0)  # will be alpha-blended by caller

def render_frame(t):
    c = Canvas(BG)

    # === SCENE 1: MAYA INTRO (0-8s) ===
    if 0 <= t < 8:
        scene_bg(c)
        tt = t
        # Maya's avatar
        alpha = spring(max(0, tt - 0.5))
        if alpha > 0.01:
            avatar(c, 960, 320, 90, 'M', ACCENT)
            c.text(960, 430, 'Maya', 48, INK, bold=True)
            c.text(960, 490, 'Engineering Lead, FinTech Startup', 24, MUTED)

        # Problem statement
        if tt > 2:
            c.text(960, 620, 'Her team runs three AI agents.', 36, INK, bold=True)
        if tt > 3:
            c.text(960, 670, 'A code reviewer. A data analyst.', 28, MUTED)
        if tt > 3.5:
            c.text(960, 710, 'A customer support bot.', 28, MUTED)
        if tt > 4:
            c.text(960, 760, 'Each has its own spending limit.', 28, MUTED)

    # === SCENE 2: THE PROBLEM — $2,300 BILL (8-20s) ===
    elif 8 <= t < 20:
        scene_bg(c)
        tt = t - 8
        c.text(960, 180, 'Last month, Maya got a surprise bill.', 40, INK, bold=True)

        # Three agent cards
        agents = [
            ('Code Reviewer', '$400', 400, 800),
            ('Data Analyst', '$600', 800, 800),
            ('Support Bot', '$700', 1200, 800),
        ]
        for name, amount, ax, ay in agents:
            show_tt = tt - (agents.index((name, amount, ax, ay)) * 0.8)
            if show_tt > 0:
                a = spring(min(show_tt, 1.5))
                card(c, ax - 220, int(300 + 200 * (1 - a)), 440, 320)
                c.text(ax, int(380 + 200 * (1 - a)), name, 24, INK, bold=True)
                c.text(ax, int(440 + 200 * (1 - a)), amount, 48, ACCENT, bold=True)
                c.text(ax, int(520 + 200 * (1 - a)), 'Under individual cap', 18, MUTED)
                # Meter
                meter(c, ax - 140, int(580 + 200 * (1 - a)), 280, 24, 0.6, ACCENT)

        # Total slam
        if tt > 3.5:
            total_alpha = spring(min(tt - 3.5, 1.0))
            if total_alpha > 0.01:
                c.rect(560, 680, 800, 120, (254, 226, 226), radius=16)
                c.text(960, 740, 'Total: $2,300', 56, RED, bold=True)
                c.text(960, 800, 'Maya never approved this.', 24, MUTED)

    # === SCENE 3: THE ROOT CAUSE (20-28s) ===
    elif 20 <= t < 28:
        scene_bg(c)
        tt = t - 20
        c.text(960, 220, 'The problem isn\u2019t one transaction.', 36, INK, bold=True)
        if tt > 1:
            c.text(960, 280, 'It\u2019s that individually valid actions', 32, MUTED)
        if tt > 2:
            c.text(960, 340, 'collectively break the budget.', 32, RED, bold=True)

        # Visual: 3 arrows converging to overflow
        if tt > 3:
            c.arrow(400, 500, 700, 700, ACCENT, 3)
            c.arrow(960, 500, 960, 700, ACCENT, 3)
            c.arrow(1520, 500, 1220, 700, ACCENT, 3)
            c.rect(860, 720, 200, 80, LIGHT_RED, radius=12)
            c.text(960, 760, 'OVER BUDGET', 24, RED, bold=True)

    # === SCENE 4: THE SOLUTION — SIGNET (28-38s) ===
    elif 28 <= t < 38:
        scene_bg(c)
        tt = t - 28
        c.text(960, 180, 'SIGNET fixes it at the account.', 40, INK, bold=True)
        if tt > 1:
            c.text(960, 260, 'One EIP-7702 delegated account.', 28, MUTED)
        if tt > 2:
            c.text(960, 310, 'One HSP DelegationGrant per agent.', 28, MUTED)
        if tt > 3:
            c.text(960, 360, 'One shared budget — enforced atomically.', 28, MUTED)

        # Visual: Shield with checkmark
        if tt > 4:
            s_alpha = spring(min(tt - 4, 1.0))
            if s_alpha > 0.01:
                cx, cy = 960, 600
                r = int(100 * s_alpha)
                c.circle(cx, cy, r, ACCENT)
                c.text(cx, cy - 10, '\u2713', int(r * 0.8), CARD, bold=True)
                c.text(960, 740, 'Shared budget. Atomic enforcement.', 28, INK, bold=True)

    # === SCENE 5: LIVE DEMO (38-70s) ===
    elif 38 <= t < 70:
        scene_bg(c)
        tt = t - 38

        # Demo window
        card(c, 200, 120, 1520, 860, CARD, radius=24, shadow=True)
        c.rect(200, 120, 1520, 60, LIGHT_BLUE, radius=0)
        c.text(260, 135, 'SIGNET Treasury', 22, INK, bold=True)

        # Budget header
        c.text(300, 200, 'Shared Budget', 24, MUTED)
        c.text(300, 230, '$1,500.00', 40, INK, bold=True)
        meter(c, 300, 280, 400, 20, 0.53, ACCENT)  # 800/1500

        # Agent cards
        agents_demo = [
            ('Agent A', 'Code Reviewer', '$800 alloc.', '$400', GREEN),
            ('Agent B', 'Data Analyst', '$800 alloc.', '$600', ACCENT),
            ('Agent C', 'Support Bot', '$800 alloc.', '$700', MUTED),
        ]
        for i, (name, role, alloc, spend, color) in enumerate(agents_demo):
            ax = 300 + i * 480
            ay = 360
            card(c, ax, ay, 420, 300, CARD, radius=12)
            c.text(ax + 30, ay + 25, name, 20, MUTED)
            c.text(ax + 30, ay + 55, role, 16, INK, bold=True)
            c.text(ax + 30, ay + 90, alloc, 16, MUTED)
            c.text(ax + 30, ay + 115, f'Spend: {spend}', 16, INK, bold=True)
            meter(c, ax + 30, ay + 155, 360, 16, 0.5, color)

        # Payment attempt
        if tt > 6:
            # Agent A pays $400
            c.text(300, 700, 'Agent A tries to pay $400', 24, INK, bold=True)
            btn(c, 300, 740, 160, 44, 'Execute', GREEN)
            if tt > 7:
                c.text(500, 762, 'Executed \u2713', 20, GREEN, bold=True)
                c.text(300, 800, 'Remaining budget: $1,100', 22, INK, bold=True)
                meter(c, 300, 840, 400, 20, 0.27, ACCENT)

        # Agent B blocked
        if tt > 10:
            c.text(820, 700, 'Agent B tries to pay $600', 24, INK, bold=True)
            btn(c, 820, 740, 160, 44, 'Execute', RED)
            if tt > 11:
                c.text(1020, 762, 'BUDGET_EXCEEDED', 20, RED, bold=True)
                c.text(820, 800, 'Only $1,100 remaining', 22, MUTED)
                c.text(820, 840, 'Transaction blocked on-chain.', 18, MUTED)

        # Tx hash
        if tt > 13:
            c.rect(300, 880, 1120, 60, LIGHT_GREEN, radius=8)
            c.text(860, 905, 'Tx: 0x7f3a…9c21 on HSK mainnet — HSP settlement verified', 18, INK)

    # === SCENE 6: ATTACK LAB (70-82s) ===
    elif 70 <= t < 82:
        scene_bg(c)
        tt = t - 70
        c.text(960, 140, 'Attack Lab — Four Rejections', 36, INK, bold=True)

        attacks = [
            ('Over Cap', 'AMOUNT_EXCEEDS_INDIVIDUAL', RED, 240, 280),
            ('Replay', 'NONCE_ALREADY_USED', RED, 980, 280),
            ('Wrong Origin', 'PERMISSION_MISMATCH', RED, 240, 520),
            ('Double Spend', 'BUDGET_EXCEEDED', RED, 980, 520),
        ]
        for name, code, color, ax, ay in attacks:
            show_tt = tt - (attacks.index((name, code, color, ax, ay)) * 0.6)
            if show_tt > 0:
                card(c, ax, ay, 660, 160, CARD, radius=12)
                c.text(ax + 30, ay + 25, name, 24, INK, bold=True)
                if show_tt > 1.2:
                    c.rect(ax + 30, ay + 80, 600, 60, LIGHT_RED, radius=8)
                    c.text(ax + 60, ay + 105, f'\u2717 {code}', 24, RED, bold=True)
                    c.text(ax + 60, ay + 135, 'Blocked on-chain', 16, MUTED)

    # === SCENE 7: REVOCATION (82-92s) ===
    elif 82 <= t < 92:
        scene_bg(c)
        tt = t - 82
        c.text(960, 180, 'Maya revokes Agent A.', 36, INK, bold=True)
        if tt > 1:
            c.text(960, 260, 'Agent A: REVOKED', 32, RED, bold=True)
        if tt > 2:
            c.text(960, 330, 'Agent B and C: still working.', 32, GREEN, bold=True)
        if tt > 3:
            c.text(960, 410, 'One agent gone. Treasury still protected.', 24, INK)

        # Visual: Agent A greyed out, others active
        if tt > 1:
            card(c, 500, 500, 400, 240, (230, 230, 235), radius=12)
            c.text(700, 540, 'Agent A', 24, MUTED, bold=True)
            c.text(700, 580, 'REVOKED', 20, RED, bold=True)
            card(c, 300, 780, 400, 240, CARD, radius=12)
            c.text(500, 820, 'Agent B', 24, INK, bold=True)
            c.text(500, 860, 'Active \u2713', 20, GREEN, bold=True)
            card(c, 1120, 780, 400, 240, CARD, radius=12)
            c.text(1320, 820, 'Agent C', 24, INK, bold=True)
            c.text(1320, 860, 'Active \u2713', 20, GREEN, bold=True)

    # === SCENE 8: CLOSE (92-110s) ===
    elif 92 <= t <= 110:
        scene_bg(c)
        tt = t - 92
        c.text(960, 300, 'Every payment settles on HSK mainnet.', 32, INK, bold=True)
        if tt > 1:
            c.text(960, 360, 'Real USDC. Real tx hash. Real HSP receipt.', 24, MUTED)
        if tt > 3:
            c.text(960, 500, 'One treasury.', 60, INK, bold=True)
        if tt > 4:
            c.text(960, 580, 'Multiple agents.', 60, INK, bold=True)
        if tt > 5:
            c.text(960, 660, 'One enforceable spending authority.', 60, ACCENT, bold=True)
        if tt > 7:
            c.text(960, 820, 'SIGNET — Track 2 · HSK Chain Horizon Seoul', 24, MUTED)

    return c.get()

def main():
    cmd = [
        'ffmpeg', '-y',
        '-f', 'rawvideo',
        '-pixel_format', 'rgb24',
        '-video_size', f'{W}x{H}',
        '-framerate', str(FPS),
        '-i', '-',
        '-c:v', 'libx264', '-crf', '16', '-preset', 'slow',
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
    print(f'Done. Video: {OUT_MP4}')

if __name__ == '__main__':
    main()
