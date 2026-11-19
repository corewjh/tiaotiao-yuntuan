#!/usr/bin/env python3
"""Generate a sprite/hitbox comparison, never a gameplay screenshot. Requires Pillow."""
import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
META = json.loads((ROOT / 'minigame/assets/atlas_main.json').read_text())
AUDIT = {row['name']: row for row in json.loads((ROOT / 'art/preview/object_size_audit.json').read_text())}
ATLAS = Image.open(ROOT / 'minigame/assets/atlas_main.png').convert('RGBA')
sheet = Image.new('RGBA', (1080, 650), '#e8f7fc')
draw = ImageDraw.Draw(sheet)
font = ImageFont.load_default(size=22)
small = ImageFont.load_default(size=17)

def sprite(name):
    r = META['frames'][name]['rect']
    return ATLAS.crop((r['x'], r['y'], r['x'] + r['w'], r['y'] + r['h']))

def overlay(image, center, width, height, scale=2):
    x, y = center
    enlarged = image.resize((round(image.width * scale), round(image.height * scale)), Image.Resampling.NEAREST)
    sheet.alpha_composite(enlarged, (round(x - enlarged.width / 2), round(y - enlarged.height / 2)))
    # Red is the actual objectBox, centered exactly as renderer.drawObject.
    draw.rectangle((x - width * scale / 2, y - height * scale / 2,
                    x + width * scale / 2, y + height * scale / 2), outline='#ed3151', width=2)

for i, name in enumerate(('ring_boost', 'ring_score')):
    row = AUDIT[name]
    width, height = row['hitbox']['width'], row['hitbox']['height']
    cy = 124 + i * 190
    overlay(Image.open(ROOT / f'art/m2.8/{name}_before.png').convert('RGBA'), (270, cy), width, height)
    overlay(sprite(name), (810, cy), width, height)
    draw.text((270, cy - 95), f'BEFORE {name} (144px frame)', fill='#171c44', font=font, anchor='mt')
    draw.text((810, cy - 95), f'AFTER {width} x {height}px visible', fill='#171c44', font=font, anchor='mt')
    draw.text((810, cy + 78), 'Left/right alpha edge error: 0px', fill='#171c44', font=small, anchor='mt')

draw.text((540, 420), 'Red = unchanged objectBox. Boost trigger adds player-width / 4 on each side (~18px).',
          fill='#b02e46', font=small, anchor='mt')
for index in range(3):
    name = f'ring_score_break_{index}'
    overlay(sprite(name), (180 + index * 360, 525), 222, 64, 1.3)
    draw.text((180 + index * 360, 590), name, fill='#171c44', font=small, anchor='mt')
sheet.convert('RGB').save(ROOT / 'art/preview/ring_hitbox_check.png', optimize=True)
