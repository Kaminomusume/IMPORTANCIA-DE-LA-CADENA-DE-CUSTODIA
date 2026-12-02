#!/usr/bin/env python3
import json
import math
import os
import subprocess
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
SOURCE = Path(__file__).resolve().parent
DATA = json.loads((SOURCE / 'series.json').read_text(encoding='utf-8'))
OUT = ROOT / 'videos'
OUT.mkdir(exist_ok=True)
W, H, FPS = DATA['width'], DATA['height'], DATA['fps']
P = DATA['palette']

FONT_DIR = Path('/usr/share/fonts/truetype/dejavu')
FONT_BOLD = FONT_DIR / 'DejaVuSans-Bold.ttf'
FONT_REG = FONT_DIR / 'DejaVuSans.ttf'
FONT_MONO = FONT_DIR / 'DejaVuSansMono.ttf'
FONT_MONO_BOLD = FONT_DIR / 'DejaVuSansMono-Bold.ttf'

def font(path, size):
    return ImageFont.truetype(str(path), size)

def rgb(hex_color):
    return tuple(int(hex_color[i:i+2], 16) for i in (1, 3, 5))

def blend(color, opacity):
    base = rgb(color)
    return (*base, int(max(0, min(1, opacity)) * 255))

def rounded(draw, box, radius, fill, outline=None, width=1):
    draw.rounded_rectangle(box, radius=radius, fill=fill, outline=outline, width=width)

def wrap(text, fnt, max_width, draw):
    words = text.split()
    lines, line = [], ''
    for word in words:
        test = word if not line else line + ' ' + word
        if draw.textbbox((0, 0), test, font=fnt)[2] <= max_width:
            line = test
        else:
            if line:
                lines.append(line)
            line = word
    if line:
        lines.append(line)
    return lines

def draw_center(draw, text, y, fnt, fill, max_width=W):
    box = draw.textbbox((0, 0), text, font=fnt)
    x = (max_width - (box[2] - box[0])) // 2
    draw.text((x, y), text, font=fnt, fill=fill)

def draw_grid(draw):
    for x in range(0, W, 80):
        draw.line((x, 0, x, H), fill=blend(P['cyan'], .055), width=1)
    for y in range(0, H, 80):
        draw.line((0, y, W, y), fill=blend(P['cyan'], .055), width=1)
    draw.line((0, 115, W, 115), fill=blend(P['cyan'], .18), width=1)
    draw.line((0, H-80, W, H-80), fill=blend(P['cyan'], .16), width=1)

def draw_header(draw, ep, idx):
    draw.text((48, 35), 'EVIDENCIA', font=font(FONT_MONO_BOLD, 17), fill=rgb(P['paper']))
    draw.text((175, 36), 'PA / COLÓN', font=font(FONT_MONO, 13), fill=rgb(P['cyan']))
    draw.text((W-270, 37), ep['short'] + '  /  ' + ep['title'], font=font(FONT_MONO, 12), fill=rgb(P['muted']))
    draw.line((48, 80, 198, 80), fill=rgb(P[ep['accent']]), width=3)
    draw.text((48, H-52), 'CRIMINALÍSTICA DIGITAL  //  MATERIAL EDUCATIVO', font=font(FONT_MONO, 10), fill=rgb(P['muted']))
    draw.text((W-185, H-52), f'{idx+1:02d} / 05', font=font(FONT_MONO, 10), fill=rgb(P['cyan']))

def draw_crosshair(draw, x, y, color):
    c = rgb(color)
    draw.line((x-18, y, x+18, y), fill=c, width=1)
    draw.line((x, y-18, x, y+18), fill=c, width=1)
    draw.ellipse((x-3, y-3, x+3, y+3), outline=c, width=1)

def draw_phone(draw, x, y, scale=1.0, active=True):
    w, h = int(168*scale), int(300*scale)
    rounded(draw, (x, y, x+w, y+h), int(24*scale), fill=rgb('#0b121a'), outline=rgb('#7b9599'), width=max(2, int(4*scale)))
    rounded(draw, (x+9*scale, y+18*scale, x+w-9*scale, y+h-12*scale), int(17*scale), fill=rgb('#102f3b'), outline=blend(P['cyan'], .38), width=2)
    draw.rounded_rectangle((x+w*.37, y+8*scale, x+w*.63, y+16*scale), radius=4, fill=rgb('#6c8184'))
    draw.text((x+19*scale, y+30*scale), '▮▮▮ 5G', font=font(FONT_MONO, max(8,int(10*scale))), fill=rgb(P['paper']))
    draw.text((x+w*.33, y+52*scale), '10:42', font=font(FONT_BOLD, max(12,int(22*scale))), fill=rgb(P['cyan']))
    draw_center(draw, 'PRESERVAR', y+h*.54, font(FONT_MONO_BOLD, max(8,int(10*scale))), rgb(P['cyan']), x+w)
    draw_center(draw, 'SIN EXPLORAR', y+h*.62, font(FONT_MONO_BOLD, max(8,int(10*scale))), rgb(P['cyan']), x+w)
    if active:
        draw.ellipse((x+w*.44, y+h*.33, x+w*.56, y+h*.43), outline=rgb(P['cyan']), width=max(1,int(2*scale)))
        draw.line((x+w*.5, y+h*.43, x+w*.5, y+h*.49), fill=rgb(P['cyan']), width=max(1,int(2*scale)))

def draw_waves(draw, x, y, count=5, color=None, stopped=False):
    color = color or P['cyan']
    for i in range(count):
        r = 22 + i*23
        alpha = .1 + .08*(count-i) if not stopped else .16
        draw.arc((x-r, y-r, x+r, y+r), start=-55, end=55, fill=blend(color, alpha), width=2)
    if stopped:
        draw.line((x-70, y+70, x+70, y-70), fill=rgb(P['red']), width=4)

def draw_faraday(draw, x, y, w=310, h=250, closed=False):
    rounded(draw, (x, y, x+w, y+h), 22, fill=blend(P['cyan'], .06), outline=rgb(P['cyan']), width=3)
    for yy in range(y+18, y+h-4, 19):
        draw.line((x+15, yy, x+w-15, yy), fill=blend(P['cyan'], .18), width=1)
    draw.line((x+20, y+45, x+w-20, y+45), fill=rgb(P['cyan']), width=4)
    draw_phone(draw, x+w*.37, y+56, .55)
    if closed:
        draw.line((x+18, y+12, x+w-18, y+12), fill=rgb(P['red']), width=4)
        draw.rectangle((x+w-65, y+1, x+w-25, y+22), fill=rgb(P['red']))
        draw.text((x+w-59, y+4), 'OK', font=font(FONT_MONO_BOLD, 10), fill=rgb(P['ink']))

def draw_rain_scene(draw, x, y):
    for i in range(18):
        xx = x + (i*61) % 500
        yy = y + (i*37) % 260
        draw.line((xx, yy, xx-18, yy+38), fill=blend(P['cyan'], .25), width=2)
    draw_phone(draw, x+190, y+75, .7)
    draw.rectangle((x+110, y+315, x+400, y+345), fill=blend(P['cyan'], .1), outline=rgb(P['cyan']), width=2)
    draw.text((x+128, y+322), 'CONTENEDOR RÍGIDO / SECO', font=font(FONT_MONO, 11), fill=rgb(P['cyan']))

def draw_chain(draw, x, y, active_idx=1):
    labels = ['ESCENA', 'TRASLADO', 'BODEGA', 'LAB']
    xs = [x+i*120 for i in range(4)]
    for i in range(3):
        draw.line((xs[i]+24, y+25, xs[i+1]-24, y+25), fill=rgb(P['cyan']), width=2)
        draw.polygon([(xs[i+1]-27,y+25),(xs[i+1]-39,y+18),(xs[i+1]-39,y+32)], fill=rgb(P['cyan']))
    for i, xx in enumerate(xs):
        fill = rgb(P['cyan']) if i == active_idx else rgb(P['ink2'])
        outline = rgb(P['cyan']) if i == active_idx else rgb(P['muted'])
        draw.ellipse((xx-24, y+1, xx+24, y+49), fill=fill, outline=outline, width=2)
        tw = draw.textbbox((0,0), labels[i], font=font(FONT_MONO, 10))[2]
        draw.text((xx-tw/2, y+65), labels[i], font=font(FONT_MONO, 10), fill=rgb(P['paper'] if i == active_idx else P['muted']))

def draw_illustration(draw, ep_idx, step_idx):
    x, y = 90, 205
    if ep_idx == 0:
        draw_crosshair(draw, 210, 240, P['red'])
        draw_phone(draw, 190, 280, .72)
        if step_idx >= 2:
            draw_faraday(draw, 95, 250, 335, 265, closed=step_idx >= 3)
        else:
            draw.text((105, 590), 'ED-CO-001', font=font(FONT_MONO_BOLD, 14), fill=rgb(P['red']))
    elif ep_idx == 1:
        draw_waves(draw, 300, 370, 5, P['cyan'], stopped=step_idx >= 3)
        draw_faraday(draw, 135, 255, 335, 260, closed=step_idx >= 2)
    elif ep_idx == 2:
        draw_rain_scene(draw, 70, 220)
        draw.text((92, 190), 'COLÓN / PA', font=font(FONT_MONO_BOLD, 13), fill=rgb(P['amber']))
        if step_idx >= 2:
            draw.rounded_rectangle((180, 390, 420, 505), radius=12, outline=rgb(P['amber']), width=2)
            draw.text((206, 430), 'SÍLICE', font=font(FONT_MONO_BOLD, 16), fill=rgb(P['amber']))
    else:
        draw_chain(draw, 105, 350, min(3, step_idx))
        draw.rectangle((112, 230, 500, 290), outline=rgb(P['violet']), width=2)
        draw.text((135, 250), 'ED-CO-001  /  REGISTRO CONTINUO', font=font(FONT_MONO_BOLD, 12), fill=rgb(P['violet']))

def make_frame(ep, ep_idx, step_idx, progress, alpha=1.0):
    image = Image.new('RGB', (W, H), rgb(P['ink']))
    draw = ImageDraw.Draw(image)
    draw.rectangle((0, 0, W, H), fill=rgb(P['ink']))
    draw.rectangle((0, 0, W, H), fill=rgb(P['ink2']))
    draw_grid(draw)
    draw_header(draw, ep, step_idx)
    accent = ep['accent']
    draw_illustration(draw, ep_idx, step_idx)
    # divider and right-hand copy
    draw.line((595, 170, 595, H-115), fill=blend(P[accent], .5), width=1)
    draw.text((655, 190), f'{step_idx+1:02d} / {len(ep["steps"]):02d}', font=font(FONT_MONO_BOLD, 17), fill=rgb(P[accent]))
    title, body = ep['steps'][step_idx]
    title_font = font(FONT_BOLD, 37 if len(title) < 30 else 31)
    draw.text((655, 250), title, font=title_font, fill=rgb(P['paper']))
    lines = wrap(body, font(FONT_REG, 20), 480, draw)
    yy = 335
    for line in lines:
        draw.text((655, yy), line, font=font(FONT_REG, 20), fill=rgb(P['muted']))
        yy += 31
    # status label
    draw.rounded_rectangle((655, 500, 1080, 545), radius=2, fill=blend(P[accent], .12), outline=blend(P[accent], .55), width=1)
    draw.text((673, 514), 'PRESERVACIÓN / CAMPO', font=font(FONT_MONO_BOLD, 11), fill=rgb(P[accent]))
    # progress
    draw.rectangle((48, H-92, W-48, H-89), fill=blend(P['muted'], .25))
    draw.rectangle((48, H-92, int(48+(W-96)*progress), H-89), fill=rgb(P[accent]))
    # crosshair / serial detail
    draw.text((W-430, H-52), 'ISO/IEC 27037  ·  REGISTRO TÉCNICO', font=font(FONT_MONO, 10), fill=rgb(P['muted']))
    # gentle vignette-like top accent
    draw.line((655, 157, 1065, 157), fill=blend(P[accent], .6), width=2)
    if alpha < 1:
        overlay = Image.new('RGB', (W, H), rgb(P['ink']))
        image = Image.blend(overlay, image, alpha)
    return image

def render_episode(ep, ep_idx):
    path = OUT / f"{ep['id']}.mp4"
    cmd = ['ffmpeg', '-y', '-f', 'rawvideo', '-vcodec', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(path)]
    process = subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    total = int(ep['duration'] * FPS)
    scene_len = total / len(ep['steps'])
    try:
        for frame_idx in range(total):
            raw_scene = min(len(ep['steps'])-1, int(frame_idx / scene_len))
            local = frame_idx - raw_scene * scene_len
            scene_progress = (raw_scene + min(1, local / scene_len)) / len(ep['steps'])
            fade = min(1, local / (FPS*.55), (scene_len-local) / (FPS*.55))
            image = make_frame(ep, ep_idx, raw_scene, scene_progress, max(.18, fade))
            process.stdin.write(image.tobytes())
    finally:
        process.stdin.close()
        process.wait()
    return path

if __name__ == '__main__':
    manifest = []
    for idx, episode in enumerate(DATA['episodes']):
        out = render_episode(episode, idx)
        manifest.append({'id': episode['id'], 'path': str(out), 'width': W, 'height': H, 'fps': FPS, 'duration_seconds': episode['duration'], 'audio': False})
        print(f'RENDERED {out}')
    (OUT / 'manifest.json').write_text(json.dumps(manifest, indent=2, ensure_ascii=False), encoding='utf-8')
    print('DONE')
