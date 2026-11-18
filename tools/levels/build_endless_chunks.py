#!/usr/bin/env python3
"""Generate the endless chunk library from the original Hark recipes."""
import json
from pathlib import Path

from design_boss_levels import START_Y, WORLDS, check, design_climb

# GAME_RULES §13 [本作] TODO(verify).
SEED_BASE = 20261118
SEED_VARIANTS = (
    (3, 4, 5, 6, 7, 8), (0, 1, 2, 3, 4, 5),
    (0, 2, 4, 5, 7, 9), (0, 1, 4, 5, 6, 7),
    (0, 1, 2, 3, 5, 6), (0, 1, 3, 4, 5, 7),
    (0, 1, 2, 4, 5, 9), (3, 4, 6, 10, 11, 13),
)
RUN_HEIGHT = 1000
TARGET_HEIGHT = 200
MIN_HEIGHT, MAX_HEIGHT = 150, 260
SEAM_RISE = 68
ORB_OFFSET = 24
TIERS = (1, 1, 2, 2, 3, 3, 4, 5)


def cut_bands(rows, path):
    """Choose empty boundaries that leave reachable path endpoints on both sides."""
    bottom, top = START_Y, min(r[1] for r in rows) - 1
    occupied = {r[1] for r in rows}
    path_ys = [p[1] for p in path]
    cuts = [(bottom, 0)]
    for lower, upper in zip(path_ys, path_ys[1:]):
        # Keep ring jumps together. Other gaps may be split if both endpoints
        # can be reached from a bridge at the chosen seam.
        if lower - upper > 110:
            continue
        center = (lower + upper) / 2
        for y in range(lower - 1, upper, -1):
            if y not in occupied and max(lower - y, y - upper) <= SEAM_RISE:
                cuts.append((y, abs(y - center)))
    cuts.append((top, 0))

    # Work upward from the spawning edge. Try all legal bands and prefer sizes
    # near 200, leaving cuts near the center of their path gap when possible.
    best = {bottom: (0, None)}
    for i, (end, edge_cost) in enumerate(cuts[1:], 1):
        for start, _ in reversed(cuts[:i]):
            height = start - end
            if height > MAX_HEIGHT:
                break
            if height < MIN_HEIGHT or start not in best:
                continue
            in_band = [y for y in path_ys if end < y < start]
            if not in_band or in_band[0] < end + ORB_OFFSET:
                continue
            off_target = abs(height - TARGET_HEIGHT)
            penalty = 2 if height < TARGET_HEIGHT else 1
            cost = best[start][0] + off_target ** 2 * penalty + edge_cost
            if end not in best or cost < best[end][0]:
                best[end] = (cost, start)
    if top not in best:
        raise ValueError('no reachable division into 150–260 unit bands')
    bands = []
    end = top
    while end != bottom:
        start = best[end][1]
        bands.append((start, end))
        end = start
    return bands[::-1]


def build():
    chunks = []
    for world in WORLDS:
        for run in SEED_VARIANTS[world - 1]:
            seed = SEED_BASE + world * 100 + run
            rows, path = design_climb(world, seed, RUN_HEIGHT)
            errs = check(world, rows, path)
            if errs:
                raise ValueError(f'world {world}, seed {seed}: {errs}')
            try:
                bands = cut_bands(rows, path)
            except ValueError as error:
                raise ValueError(f'world {world}, seed {seed}: {error}') from error
            for bottom, top in bands:
                section = [r for r in rows if top < r[1] < bottom]
                route = [p for p in path if top < p[1] < bottom]
                errs = check(world, section, route)
                if errs:
                    raise ValueError(f'world {world}, seed {seed}, boundary {top}: {errs}')
                chunks.append(dict(
                    world=world, tier=TIERS[world - 1], height=bottom - top,
                    entryX=route[0][0], exitX=route[-1][0],
                    path=[[x, y - top] for x, y, _ in route],
                    rows=[[x, y - top, kind, param]
                          for x, y, kind, param in sorted(section, key=lambda r: -r[1])],
                ))
    return chunks


if __name__ == '__main__':
    output = Path(__file__).resolve().parents[2] / 'data' / 'endless_chunks.json'
    chunks = build()
    output.write_text(json.dumps(dict(version=1, chunks=chunks), separators=(',', ':')) + '\n')
    print(f'{len(chunks)} chunks, {output.stat().st_size} bytes')
