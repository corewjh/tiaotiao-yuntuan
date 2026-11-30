#!/usr/bin/env python3
"""生成 data/levels24.json（24 关）。

用法：python3 tools/levels/build_levels.py [原版 enemy_N.bin 所在目录]
默认在 reference/ 下递归找 enemy_0.bin。

结构（需求方 2026-11-16 定）：8 世界 × 3 关
  第 1 关 攀爬：原版偶数关 2(w-1)，再叠加 M2.8e extra_stars 星星调整
  第 2 关 攀爬：原版奇数关 2w-1 去掉 y < 112 的 Boss 战场；保留 -3 存档、-4 自动上升、勋章路、-5 终点行；
              补一面终点旗（类型 17，照偶数关放在 x=62）
  第 3 关 Boss：Hark 设计的前段（tools/levels/design_boss_levels.py 生成，y > 112）
              + 原版奇数关 2w-1 的 -5 终点行与 Boss 战场（y <= 112）原样
原版关卡二进制格式：int 数量 + 每条 >hhBh（x, y, type, param）
"""
import argparse, json, pathlib, struct, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
WORLDS = [
    # id, 名字, 背景, 敌人类型, Boss id
    (1, '花海', 'morning', 10, 'dandelion'),
    (2, '夜林', 'night',    11, 'lantern_owl'),
    (3, '荷塘', 'day',     12, 'lotus_bell'),
    (4, '海滩', 'dusk',    13, 'conch'),
    (5, '云端', 'cloudtop', 14, 'gloom_cloud'),
    (6, '天空海', 'skysea', 15, 'bubble_whale'),
    (7, '沙漠', 'desert',  16, 'hourglass_camel'),
    (8, '雷峰', 'storm',   11, 'storm_king'),
]
BOSS_CLASS = {'dandelion': 's', 'lantern_owl': 'r', 'lotus_bell': 'p', 'conch': 'o',
              'gloom_cloud': 'm', 'bubble_whale': 'w', 'hourglass_camel': 'v', 'storm_king': 'u'}


def find_bins(arg):
    if arg:
        return pathlib.Path(arg)
    hits = list((ROOT / 'reference').rglob('enemy_0.bin'))
    if not hits:
        return None
    return hits[0].parent


def load(d, n):
    b = (d / f'enemy_{n}.bin').read_bytes()
    c = struct.unpack('>i', b[:4])[0]
    return [list(struct.unpack('>hhBh', b[4 + i * 7: 11 + i * 7])) for i in range(c)]


# [本作] TODO(verify): Playtest fixes (2026-11-30) —
# 1) Add 24-unit horizontal patrol to originally static World 7 (7-1/7-2) type-16 enemies.
# 2) Add 17 stepping-stone clouds for the 18 extreme cross-screen mandatory jumps (dx >= 80
#    where both ordinary jump and default auto-double-jump fail, excluding replay scene L3).
PLAYTEST_STEPPING_STONES = {
    5: [[48, 2171, 0, 0]],
    7: [[56, 405, 0, 0], [58, 322, 0, 0]],
    8: [[46, 465, 0, 0]],
    10: [[53, 2351, 0, 0]],
    11: [[62, 1895, 0, 0], [50, 1560, 0, 0]],
    13: [[49, 699, 0, 0]],
    14: [[54, 2179, 0, 0], [56, 1502, 0, 0], [50, 1296, 0, 0]],
    16: [[55, 2269, 0, 0], [44, 1598, 0, 0]],
    17: [[48, 1135, 0, 0]],
    19: [[56, 1395, 0, 0]],
    20: [[55, 1316, 0, 0]],
    24: [[51, 821, 0, 0]],
}
DESERT_PATROL_SPAN = 24
DESERT_ENEMY_MAX_X = 112


def apply_playtest_fixes(levels):
    """Idempotently add desert 7-1/7-2 enemy patrol spans and cross-screen stepping stones."""
    for level in levels:
        rows = level['rows']
        if level['id'] in (19, 20):
            for row in rows:
                if row[2] == 16 and row[3] == 0:
                    x = row[0]
                    row[3] = x + DESERT_PATROL_SPAN if x + DESERT_PATROL_SPAN <= DESERT_ENEMY_MAX_X else x - DESERT_PATROL_SPAN
        for stone in PLAYTEST_STEPPING_STONES.get(level['id'], ()):
            if stone not in rows:
                rows.append(list(stone))
        rows.sort(key=lambda r: -r[1])


def apply_extra_stars(levels, path):
    """[本作] TODO(verify): only additive/moved stars in the eight stage-1 levels."""
    if not path.exists():
        return
    edits = json.loads(path.read_text())['levels']
    allowed = {1, 4, 7, 10, 13, 16, 19, 22}
    if not set(map(int, edits)).issubset(allowed):
        raise ValueError('extra_stars may only edit the eight stage-1 levels')

    def star(row):
        if len(row) != 4 or row[2:] != [7, 0] or not all(type(n) is int for n in row):
            raise ValueError(f'Expected a star row: {row}')
        return list(row)

    for level in levels:
        edit = edits.get(str(level['id']))
        if edit is None:
            continue
        rows = level['rows']
        non_stars = [row[:] for row in rows if row[2] != 7]
        for move in edit['move']:
            source, target = star(move['from']), star(move['to'])
            if source in rows:
                rows[rows.index(source)] = target
            elif target not in rows:
                raise ValueError(f"level {level['id']}: missing moved star {source}")
        for row in edit['add']:
            row = star(row)
            if row not in rows:
                rows.append(row)
        rows.sort(key=lambda row: -row[1])
        if non_stars != [row for row in rows if row[2] != 7]:
            raise ValueError('extra_stars changed non-star objects')


def build_original(d):
    approach_path = ROOT / 'data' / 'design' / 'boss_approach.json'
    subprocess.run([sys.executable, str(ROOT / 'tools/levels/design_boss_levels.py'), str(approach_path)], check=True)
    approach = json.loads(approach_path.read_text())
    levels = []
    for w, name, bg, enemy, boss in WORLDS:
        a = load(d, 2 * (w - 1))
        b = load(d, 2 * w - 1)
        # 终点行在原版奇数关里通常 y=112，第 7 关（海滩）是 y=111：按 -5 行的实际高度切，别写死 112。
        goal_y = max(r[1] for r in b if r[3] == -5 and r[1] >= 100)
        climb2 = [r for r in b if r[1] >= goal_y]
        climb2.append([62, goal_y, 17, 0])
        arena = [r for r in b if r[1] <= goal_y]
        boss_rows = approach[str(w)] + arena
        base = dict(world=w, worldName=name, background=bg, enemyType=enemy)
        levels.append(dict(id=len(levels) + 1, stage=1, kind='climb', source=f'original:{2*(w-1)}', **base, rows=a))
        levels.append(dict(id=len(levels) + 1, stage=2, kind='climb', source=f'original:{2*w-1} (y>={goal_y})', **base, rows=climb2))
        levels.append(dict(id=len(levels) + 1, stage=3, kind='boss', boss=boss, bossClass=BOSS_CLASS[boss], originalBossLevel=2 * w - 1,
                           source=f'hark:boss_approach[{w}] + original:{2*w-1} (y<={goal_y})', **base, rows=boss_rows))
    for L in levels:
        L['rows'].sort(key=lambda r: -r[1])
    return {'version': 1, 'levels': levels}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('bins', nargs='?', help='原版 enemy_N.bin 目录')
    parser.add_argument('--overlay-only', action='store_true', help='仅在现有 levels24.json 上幂等叠加星星')
    args = parser.parse_args()
    d = None if args.overlay_only else find_bins(args.bins)
    out = ROOT / 'data' / 'levels24.json'
    if d is not None:
        result = build_original(d)
    elif out.exists():
        result = json.loads(out.read_text())
        print('使用现有 levels24.json 叠加 extra_stars（不重建布局）')
    else:
        sys.exit('没有 reference 二进制，也没有现有 levels24.json 可叠加')
    apply_playtest_fixes(result['levels'])
    apply_extra_stars(result['levels'], ROOT / 'data/design/extra_stars.json')
    out.write_text(json.dumps(result, ensure_ascii=False, separators=(',', ':')))
    for L in result['levels']:
        ys = [r[1] for r in L['rows']]
        m = sum(1 for r in L['rows'] if r[2] == 7)
        print(f"{L['id']:>2} 世界{L['world']}-{L['stage']} {L['kind']:<5} 高 {max(ys)-min(ys):>4} 勋章 {m:>3} 物件 {len(L['rows'])}")


if __name__ == '__main__':
    main()
