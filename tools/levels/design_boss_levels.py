#!/usr/bin/env python3
"""Hark 设计的 8 个 Boss 关「前段攀爬 + 存档 + 自动上升勋章路」生成器。

只生成 y > 112 的部分；y <= 112（-5 终点行 + Boss 战场）由 build_levels.py
从原版对应奇数关原样拷贝。固定随机种子，结果可复现。

坐标同原版：x 为物件左边，0–128；y 向下为正，越小越高。
踏板宽 24（46px*128/240），高约 7。
"""
import json, math, random, sys, pathlib

PLAT_W = 24
XMAX = 104            # 踏板左边最大值（原版行常用 0..103/119，这里不出屏）
START_Y = 1420        # 出生行
CHECK_Y = 322         # -3 存档踏板（照原版位置）
AUTO_Y = 282          # -4 自动上升触发行（照原版位置）
PATH_TOP, PATH_BOTTOM = 124, 272  # 勋章路 y 范围（照原版）

# 每个世界的配方：从原版同世界两关的物件比例缩放而来
# gap: 普通行距范围；dbl: 需二段跳的大间距个数（58–64）；
# p_vanish/p_spike/p_move: 非路径踏板的类型概率；path_vanish/path_move: 路径踏板用消失/移动的概率
# enemies: 敌人数量；springs/boosts/scores: 弹簧段、加速环段、得分环个数
WORLDS = {
 1: dict(enemy=10, gap=(26,42), dbl=1, p_vanish=.05, p_spike=0,   p_move=0,   path_vanish=0,   path_move=0,   enemies=7,  springs=2, boosts=1, scores=3, width=(2,3)),
 2: dict(enemy=11, gap=(24,44), dbl=2, p_vanish=.15, p_spike=0,   p_move=.05, path_vanish=.10, path_move=0,   enemies=8,  springs=1, boosts=1, scores=4, width=(2,3)),
 3: dict(enemy=12, gap=(22,44), dbl=2, p_vanish=.25, p_spike=.10, p_move=.05, path_vanish=.15, path_move=.05, enemies=10, springs=1, boosts=1, scores=6, width=(1,3)),
 4: dict(enemy=13, gap=(22,46), dbl=3, p_vanish=.25, p_spike=.12, p_move=.15, path_vanish=.15, path_move=.15, enemies=12, springs=2, boosts=1, scores=3, width=(1,3)),
 5: dict(enemy=14, gap=(22,46), dbl=3, p_vanish=.35, p_spike=.15, p_move=.20, path_vanish=.20, path_move=.20, enemies=12, springs=2, boosts=2, scores=3, width=(1,2)),
 6: dict(enemy=15, gap=(22,48), dbl=4, p_vanish=.40, p_spike=.20, p_move=.05, path_vanish=.30, path_move=.05, enemies=15, springs=3, boosts=2, scores=4, width=(1,2)),
 7: dict(enemy=16, gap=(22,48), dbl=4, p_vanish=.30, p_spike=.10, p_move=.10, path_vanish=.20, path_move=.10, enemies=13, springs=4, boosts=2, scores=8, width=(1,3)),
 8: dict(enemy=11, gap=(22,50), dbl=5, p_vanish=.35, p_spike=.12, p_move=.15, path_vanish=.25, path_move=.15, enemies=18, springs=3, boosts=3, scores=10, width=(1,2)),
}

# 勋章路样式（自动上升时可横移，所以都是两两并排、每 12 单位一行）
def medal_path(world):
    rows = []
    ys = list(range(PATH_BOTTOM, PATH_TOP - 1, -12))  # 272..128 共 13 行
    n = len(ys)
    for i, y in enumerate(ys):
        t = i / (n - 1)
        if world == 1:   cx = 64 + 22 * math.sin(t * math.pi * 2)            # 一个 S 弯
        elif world == 2: cx = 30 + 68 * abs(((t * 2) % 2) - 1)               # 大之字
        elif world == 3: cx = 64 + 34 * math.sin(t * math.pi * 3)            # 三个弯
        elif world == 4: cx = 20 + 88 * t                                    # 左下到右上斜线
        elif world == 5: cx = 64 + (30 * (1 - t)) * math.sin(t * math.pi * 4) # 收拢螺旋
        elif world == 6: cx = 108 - 88 * t                                   # 右下到左上
        elif world == 7: cx = 64 + 40 * math.sin(t * math.pi * 2.5)
        else:            cx = 64 + 44 * math.sin(t * math.pi * 4)            # 最终关：最宽最急
        cx = max(10, min(118, cx))
        rows.append([int(cx - 8), y, 7, 0])
        rows.append([int(cx + 6), y, 7, 0])
        # [本作] Boss 关星星加量（2026-11-17 用户：Boss 战易受伤，保持 ≥50 门槛、多放星星）：每行中间再加一颗
        rows.append([int(cx - 1), y - 6, 7, 0])
    # 路两旁的诱饵星星：原只在第 3/5/7/8 世界，2026-11-17 起所有世界都放
    for y in (236, 188, 140):
        rows.append([4 if (y // 12) % 2 else 112, y, 7, 0])
    return rows


def overlaps(x, row_xs, gap=4):
    return any(abs(x - o) < PLAT_W + gap for o in row_xs)


def design_climb(world, seed, height, *, boss=False):
    """Generate a climb using the world's recipe and return its rows and path."""
    cfg = WORLDS[world]
    rnd = random.Random(seed)
    out = []
    path = []          # 路径踏板 (x, y, type)
    y = START_Y
    end_y = y - height
    # 出生行：整行普通踏板，中间一块为 -1
    if boss:
        for x in (4, 28, 52, 76, 100):
            out.append([x, y, 0, -1 if x == 52 else 0])
    path.append((52, y, 0))

    # 预先决定特殊段出现在第几行
    total_rows_est = 34
    special = {}
    slots = list(range(4, total_rows_est - 3))
    rnd.shuffle(slots)
    for k in ('spring',) * cfg['springs'] + ('boost',) * cfg['boosts'] + ('dbl',) * cfg['dbl']:
        # 两个特殊段至少隔 2 行
        for s in list(slots):
            if all(abs(s - o) > 2 for o in special):
                special[s] = k; slots.remove(s); break
    orb_row = 14 + rnd.randint(0, 4)

    row = 0
    medals = 0
    while True:
        row += 1
        px, py, ptype = path[-1]
        kind = special.get(row, 'normal')
        if ptype == 3:   gap = rnd.randint(78, 92)           # 弹簧 104
        elif kind == 'dbl': gap = rnd.randint(58, 64)        # 普通 54 + 二段跳 20
        else:            gap = rnd.randint(*cfg['gap'])
        ny = py - gap
        if ny < end_y + 30:
            break
        if not boss and kind == 'boost' and ny - 160 < end_y + 30:
            kind = 'normal'  # 不生成缺少接应踏板的环段
        # 路径踏板：离上一块水平 ≤ 52
        for _ in range(50):
            nx = max(0, min(XMAX, px + rnd.randint(-52, 52)))
            if abs(nx - px) >= 14 or rnd.random() < .2: break
        ntype, nparam = 0, 0
        if kind == 'spring':
            ntype = 3
        elif rnd.random() < cfg['path_vanish'] and ptype != 3:
            ntype = 1
        elif rnd.random() < cfg['path_move']:
            span = rnd.randint(18, 36)
            if nx + span <= XMAX: nparam = nx + span
        row_xs = [nx]
        out.append([nx, ny, ntype, nparam])
        # 同行其他踏板
        extra = rnd.randint(*cfg['width']) - 1
        for _ in range(extra):
            for _ in range(30):
                ox = rnd.randint(0, XMAX)
                if not overlaps(ox, row_xs, 6): break
            else:
                continue
            r = rnd.random()
            if r < cfg['p_spike'] and abs(ox - nx) > 34:
                ot = 2
            elif r < cfg['p_spike'] + cfg['p_vanish']:
                ot = 1
            else:
                ot = 0
            op = 0
            if ot == 0 and rnd.random() < cfg['p_move']:
                span = rnd.randint(18, 30)
                if ox + span <= XMAX and not overlaps(ox + span, row_xs, 6): op = ox + span
            row_xs.append(ox)
            out.append([ox, ny, ot, op])
        # 两行之间放勋章：沿路径中点放一对；弹簧/加速环段放一竖列
        my = (py + ny) // 2
        mx = (px + nx) // 2 + 4
        if kind == 'boost':
            pass
        elif ptype == 3:
            for k in range(1, 6):
                out.append([nx + 6, py - 12 - k * 13, 7, 0]); medals += 1
        elif rnd.random() < .8:
            out.append([max(0, mx - 8), my, 7, 0]); out.append([min(120, mx + 8), my, 7, 0]); medals += 2
        # 加速环：放在这一行路径踏板上方，下一块路径踏板 150–170 以上
        if kind == 'boost':
            ring_x = max(0, min(92, nx - 6))
            out.append([ring_x, ny - 22, 4, 0])
            col_x = ring_x + 14
            for k in range(1, 10):
                out.append([col_x, ny - 22 - k * 16, 7, 0]); medals += 1
            path.append((nx, ny, ntype))
            # 直接跳到环上方 ~160 处
            ty = ny - 160
            if ty < end_y + 30:
                break
            tx = max(0, min(XMAX, col_x - 12 + rnd.randint(-16, 16)))
            out.append([tx, ty, 0, 0]); out.append([max(0, min(XMAX, (tx + 56) % 104)), ty, 0, 0])
            path.append((tx, ty, 0))
            continue
        path.append((nx, ny, ntype))

    if boss:
        # 保留 Boss 关收尾及其随机数调用顺序。
        px, py, _ = path[-1]
        while py - end_y > 46:
            py -= 36
            px = max(0, min(XMAX, px + rnd.choice((-30, 30))))
            out.append([px, py, 0, 0]); path.append((px, py, 0))
        cx = max(0, min(80, px))
        out.append([cx, end_y, 0, -3])
        out.append([cx + 10, end_y + 1, 6, 0])        # 存档旗：右侧、低 1
        for x in (1, 26, 52, 77, 103):
            out.append([x, AUTO_Y, 0, -4])

    # 敌人：放在两行之间的空档，左右往返；避开路径踏板正上方
    path_rows = sorted(path, key=lambda p: -p[1])
    cand = [(a, b) for a, b in zip(path_rows, path_rows[1:]) if a[1] - b[1] >= 30]
    rnd.shuffle(cand)
    placed = 0
    for a, b in cand:
        if placed >= cfg['enemies']: break
        ey = (a[1] + b[1]) // 2 - 4
        if ey < end_y + 20: continue
        # 选离 b 远的一侧
        left = b[0] > 52
        ok = False
        for _ in range(20):
            ex = rnd.randint(0, 20) if left else rnd.randint(70, 90)
            span = rnd.randint(16, 40)
            ep = min(104, ex + span)
            # 往返范围内不能和任何踏板/物件在同一高度重叠
            if not any(r[2] in (0, 1, 2, 3, 4, 5, 9) and abs(r[1] - ey) < 16
                       and r[0] < ep + 24 and r[0] + PLAT_W > ex for r in out):
                ok = True; break
        if not ok: continue
        out.append([ex, ey, cfg['enemy'], ep])
        placed += 1

    # 无敌光球、得分环
    if boss:
        pr = path_rows[min(orb_row, len(path_rows) - 2)]
        out.append([max(0, min(110, pr[0] + 6)), pr[1] - 26, 9, 0])
    score_rows = path_rows[3:-3] or path_rows[1:-1]
    if score_rows:
        for i in range(cfg['scores']):
            a = score_rows[(i * 5) % len(score_rows)]
            out.append([max(0, min(90, a[0] - 10)), a[1] - 30, 5, 0])

    # 底刺不能挡在路径踏板正上方：违规的改成消失踏板
    for s in out:
        if s[2] == 2 and any(0 < ay - s[1] <= 62 and abs(s[0] - ax) < PLAT_W + 4 for ax, ay, _ in path):
            s[2] = 1
    if not boss:
        path = path[1:]  # 虚拟起点仅用来生成第一行，不属于切片。
    return out, path


def design(world):
    rows, path = design_climb(world, 20261116 + world, START_Y - CHECK_Y, boss=True)
    return rows + medal_path(world), path


def check(world, rows, path):
    """规则检查：路径相邻两块踏板间距可达、路径踏板正上方 60 内没有底刺。"""
    errs = []
    for (ax, ay, at), (bx, by, bt) in zip(path, path[1:]):
        g = ay - by
        lim = 104 - 8 if at == 3 else (190 - 20 if g > 110 else 54 + 20 - 6)
        if g > lim: errs.append(f'间距 {g} @ y{by}')
        if abs(ax - bx) > 60: errs.append(f'横距 {abs(ax-bx)} @ y{by}')
    spikes = [r for r in rows if r[2] == 2]
    for (ax, ay, at) in path:
        for s in spikes:
            if 0 < ay - s[1] <= 62 and abs(s[0] - ax) < PLAT_W + 4:
                errs.append(f'底刺挡路 y{s[1]}')
    return errs


if __name__ == '__main__':
    result = {}
    for w in range(1, 9):
        rows, path = design(w)
        errs = check(w, rows, path)
        medals = sum(1 for r in rows if r[2] == 7)
        print(f'世界{w}: 物件 {len(rows)}，勋章 {medals}，路径 {len(path)} 块，问题 {errs}')
        result[str(w)] = sorted(rows, key=lambda r: -r[1])
    out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'boss_approach.json')
    out.write_text(json.dumps(result, ensure_ascii=False))
