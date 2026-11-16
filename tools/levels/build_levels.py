#!/usr/bin/env python3
"""生成 data/levels24.json（24 关）。

用法：python3 tools/levels/build_levels.py [原版 enemy_N.bin 所在目录]
默认在 reference/ 下递归找 enemy_0.bin。

结构（需求方 2026-11-16 定）：8 世界 × 3 关
  第 1 关 攀爬：原版偶数关 2(w-1)，原样
  第 2 关 攀爬：原版奇数关 2w-1 去掉 y < 112 的 Boss 战场；保留 -3 存档、-4 自动上升、勋章路、-5 终点行；
              补一面终点旗（类型 17，照偶数关放在 x=62）
  第 3 关 Boss：Hark 设计的前段（tools/levels/design_boss_levels.py 生成，y > 112）
              + 原版奇数关 2w-1 的 -5 终点行与 Boss 战场（y <= 112）原样
原版关卡二进制格式：int 数量 + 每条 >hhBh（x, y, type, param）
"""
import json, pathlib, struct, subprocess, sys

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
        sys.exit('找不到原版 enemy_0.bin，请把路径作为参数传入')
    return hits[0].parent


def load(d, n):
    b = (d / f'enemy_{n}.bin').read_bytes()
    c = struct.unpack('>i', b[:4])[0]
    return [list(struct.unpack('>hhBh', b[4 + i * 7: 11 + i * 7])) for i in range(c)]


def main():
    d = find_bins(sys.argv[1] if len(sys.argv) > 1 else None)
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
    out = ROOT / 'data' / 'levels24.json'
    out.write_text(json.dumps({'version': 1, 'levels': levels}, ensure_ascii=False, separators=(',', ':')))
    for L in levels:
        ys = [r[1] for r in L['rows']]
        m = sum(1 for r in L['rows'] if r[2] == 7)
        print(f"{L['id']:>2} 世界{L['world']}-{L['stage']} {L['kind']:<5} 高 {max(ys)-min(ys):>4} 勋章 {m:>3} 物件 {len(L['rows'])}")


if __name__ == '__main__':
    main()
