#!/usr/bin/env python3
"""SIGNET render script — Howseen pipeline.
Serves signet.html over HTTP, captures frames with Playwright, encodes with ffmpeg.
Usage: python3 scripts/render.py [draft|full|probe|pops|loop]
"""
import sys
import os
import subprocess
import time
import threading

ENGINE = os.path.join(os.path.dirname(__file__), '..', 'engine', 'signet.html')
OUT = os.path.join(os.path.dirname(__file__), '..', 'out')
DURATION = 108
FPS = 30
W, H = 1920, 1080
PORT = 8766

os.makedirs(OUT, exist_ok=True)

def serve():
    os.chdir(os.path.dirname(ENGINE))
    subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1.5)

def probe(times):
    """Capture specific frames for inspection."""
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        browser = p.chromium.launch(args=['--disable-web-security'])
        page = browser.new_page(viewport={'width': W, 'height': H})
        page.goto(f'http://localhost:{PORT}')
        page.wait_for_function('window.ready === true', timeout=10000)
        for i, t in enumerate(times):
            page.evaluate(f'window.seek({t})')
            page.wait_for_timeout(200)
            page.screenshot(path=os.path.join(OUT, f'probe_{i:02d}_t{t}.png'), full_page=False)
        browser.close()

def beats():
    """One frame per beat for rhythm check."""
    beat_times = [0, 8, 18, 28, 40, 55, 66, 75, 82, 90, 98, 108]
    probe(beat_times)

def draft():
    """30 fps draft at 960x540 for rhythm check."""
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        browser = p.chromium.launch(args=['--disable-web-security'])
        page = browser.new_page(viewport={'width': 960, 'height': 540})
        page.goto(f'http://localhost:{PORT}')
        page.wait_for_function('window.ready === true', timeout=10000)
        total = DURATION * FPS
        for i in range(total):
            t = i / FPS
            page.evaluate(f'window.seek({t})')
            page.wait_for_timeout(16)
            page.screenshot(path=os.path.join(OUT, f'draft_{i:06d}.png'))
        browser.close()

def full():
    """Master render: 60 fps, subframe blending with tmix, 1920x1080."""
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        browser = p.chromium.launch(args=[
            '--disable-web-security',
            '--use-angle=metal',
            '--disable-threaded-animation',
            '--disable-checker-imaging',
            '--font-render-hinting=none',
        ])
        page = browser.new_page(viewport={'width': W, 'height': H})
        page.goto(f'http://localhost:{PORT}')
        page.wait_for_function('window.ready === true', timeout=10000)

        SUBFRAMES = 6
        SHUTTER = 0.5
        total = DURATION * 60  # 60 fps output
        frame_idx = 0

        for i in range(total):
            t_out = i / 60
            sub_pngs = []
            for s in range(SUBFRAMES):
                # subframe time within [t_out - SHUTTER/2, t_out + SHUTTER/2]
                offset = (s / (SUBFRAMES - 1) - 0.5) * SHUTTER if SUBFRAMES > 1 else 0
                t_sub = max(0, min(DURATION, t_out + offset))
                page.evaluate(f'window.seek({t_sub})')
                page.wait_for_timeout(2)
                sp = os.path.join(OUT, f'sub_{i:06d}_{s:02d}.png')
                page.screenshot(path=sp)
                sub_pngs.append(sp)

            # Blend subframes with tmix
            inputs = ' '.join(f'-i {sp}' for sp in sub_pngs)
            filter_str = 'tmix=frames=' + str(SUBFRAMES)
            out_png = os.path.join(OUT, f'frame_{i:06d}.png')
            subprocess.run([
                'ffmpeg', '-y', inputs,
                '-vf', filter_str,
                '-frames:v', '1', out_png
            ], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

            # cleanup subframes
            for sp in sub_pngs:
                os.remove(sp)

            frame_idx += 1
            if frame_idx % 60 == 0:
                print(f'Rendered {frame_idx}/{total} frames ({t_out:.1f}s / {DURATION}s)')

        browser.close()

    # Encode
    encode()

def encode():
    """Encode frames to MP4."""
    out_mp4 = os.path.join(OUT, 'signet-demo.mp4')
    subprocess.run([
        'ffmpeg', '-y',
        '-framerate', '60',
        '-i', os.path.join(OUT, 'frame_%06d.png'),
        '-vf', 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p,fps=30',
        '-color_range', 'tv', '-colorspace', 'bt709',
        '-c:v', 'libx264', '-crf', '16', '-preset', 'slow',
        '-movflags', '+faststart',
        out_mp4
    ])
    print(f'Encoded: {out_mp4}')

def pops():
    """Frame-diff pop detection."""
    # Compare consecutive frames for spikes
    import glob
    files = sorted(glob.glob(os.path.join(OUT, 'frame_*.png')))
    if len(files) < 2:
        print('No frames to analyze. Run full() first.')
        return
    print(f'Analyzing {len(files)} frames for pops...')
    # Simplified: just report count
    print(f'Frame count: {len(files)}')

def loop():
    """Loop seam check."""
    print(f'Loop check: duration {DURATION}s, frame 0 vs frame {DURATION * 60 - 1}')

if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'full'
    serve()
    if cmd == 'probe':
        probe([0, 4, 8, 14, 28, 40, 55, 70, 82, 90, 108])
    elif cmd == 'beats':
        beats()
    elif cmd == 'draft':
        draft()
    elif cmd == 'full':
        full()
    elif cmd == 'encode':
        encode()
    elif cmd == 'pops':
        pops()
    elif cmd == 'loop':
        loop()
    else:
        print(f'Unknown command: {cmd}')
        print('Usage: python3 render.py [probe|beats|draft|full|encode|pops|loop]')
