#!/usr/bin/env python3
"""解析原版 boss*.dat（动画数据，读法见 reference/src/b.java、a.java），输出 data/boss_anim.json。

只输出数字（帧范围、判定框、动作帧序与时长），不输出任何原版图像。
用法：python3 tools/boss/parse_boss_dat.py [原版 boss*.dat 目录]（默认在 reference/ 下找）

.dat 格式（大端）：
  u8 精灵数；每个精灵：i32 字节长 + 精灵数据
    u8 帧数；每帧：u8 部件数 + 部件（类型 0=贴图 img,clip,flip,x,y；1/2=色块；3=文字；6=引用）
                  u8 判定框组数；每组 u8 个数 + 个数×(x,y,w,h) s16
                  u8 点组数；每组 u8 个数 + 个数×(x,y) s16
    u8 动作数；每个动作：u8 步数 + 步数×(u8 帧号, u8 停留, s16 dx, s16 dy)
  u8 图片数；每张：u8 切片数 + 切片×(x,y,w,h) s16 + UTF 文件名
  u8 字符串表…
动画播放（a.java void_a）：每帧停留 (停留+1) 个游戏帧（60ms）；loop=false 时停在最后一帧并报告结束。
坐标单位：原版 240×320 屏幕像素，原点 = Boss 位置（x.b(x)、x.c(y) 换算后的像素点），y 向下为正。
"""
import json, pathlib, struct, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]

class R:
    def __init__(s, b): s.b, s.i = b, 0
    def u8(s): v = s.b[s.i]; s.i += 1; return v
    def s8(s): v = struct.unpack_from('>b', s.b, s.i)[0]; s.i += 1; return v
    def s16(s): v = struct.unpack_from('>h', s.b, s.i)[0]; s.i += 2; return v
    def i32(s): v = struct.unpack_from('>i', s.b, s.i)[0]; s.i += 4; return v
    def utf(s):
        n = struct.unpack_from('>H', s.b, s.i)[0]; s.i += 2
        v = s.b[s.i:s.i + n].decode('utf8', 'replace'); s.i += n; return v

def sprite(r):
    frames = []
    for _ in range(r.u8()):
        parts = []
        for _ in range(r.u8()):
            t = r.s8()
            if t == 0: p = dict(t='img', img=r.u8(), clip=r.u8(), flip=r.s8(), x=r.s16(), y=r.s16())
            elif t in (1, 2): r.s16(); r.s16(); r.u8(); r.u8(); r.u8(); r.s16(); r.s16(); p = dict(t='shape')
            elif t == 3: [r.s8() for _ in range(7)]; r.s16(); r.s16(); p = dict(t='text')
            elif t == 4: [r.s16() for _ in range(4)]; p = dict(t='t4')
            elif t == 5: [r.s16() for _ in range(2)]; p = dict(t='t5')
            elif t == 6: r.s8(); r.s8(); r.s16(); r.s16(); p = dict(t='ref')
            else: raise ValueError(f'未知部件类型 {t}')
            parts.append(p)
        boxes = [[[r.s16() for _ in range(4)] for _ in range(r.u8())] for _ in range(r.u8())]
        points = [[[r.s16() for _ in range(2)] for _ in range(r.u8())] for _ in range(r.u8())]
        frames.append(dict(parts=parts, boxes=boxes, points=points))
    actions = [[list((r.u8(), r.u8(), r.s16(), r.s16())) for _ in range(r.u8())] for _ in range(r.u8())]
    return frames, actions

def parse(path):
    r = R(path.read_bytes()); sprites = []
    for _ in range(r.u8()):
        n = r.i32(); start = r.i; sprites.append(sprite(r)); assert r.i - start == n
    images = []
    for _ in range(r.u8()):
        clips = [[r.s16() for _ in range(4)] for _ in range(r.u8())]; images.append(dict(file=r.utf(), clips=clips))
    frames, actions = sprites[0]
    return frames, actions, images

# 每个 Boss：原版类、.dat、判定框组含义、动作含义与是否循环（来自各类源码对 a.b(n)/a(bool) 的调用）
BOSSES = [
    dict(id='dandelion', cls='s', dat='boss0', groups={0: 'body'},
         actions={0: ('idle', True), 1: ('hurt', True)},
         notes='s.java：只有上升态 5/6 碰 body 才扣血；hurt 持续 20 帧后回 idle；血量≤0 时保持 hurt 动作向上飘出（y−1/帧）。'),
    dict(id='lantern_owl', cls='r', dat='boss1', groups={0: 'body'},
         actions={0: ('move', True), 1: ('attack', True), 2: ('hurt', True)},
         notes='r.java：0=巡航到下一角，1=在角上连发弹（每 6 帧 1 颗，共 3–6 颗，持续 32 帧），2=受击 32 帧（i.java）后恢复原动作；死亡也用 2。原版 attack 帧引用的 boss1_1/boss1_2.png 不存在，蓄力光效从未显示，可选做。'),
    dict(id='lotus_bell', cls='p', dat='boss2_0', groups={0: 'body'},
         actions={0: ('sleep', True), 1: ('wake', True), 2: ('attack_a', True), 3: ('attack_b', True), 4: ('attack_c', True), 5: ('attack_d', True), 6: ('hurt', True)},
         overlay=dict(dat='boss2_1', groups={0: 'hazard', 1: 'hazard'},
                      actions={0: ('whip_down_right', False), 1: ('whip_up_right', False), 2: ('whip_up_left', False), 3: ('whip_down_left', False)}),
         notes='p.java：状态 1 停 20 帧后进状态 2；状态 2 按序列 [0,3,0,3,1,2,1,2] 依次放：本体动作 2+k、叠加层动作 k（不循环），叠加层播到第 8 步换下一个。只在状态 2 判本体 body；叠加层两组框都伤玩家。'),
    dict(id='conch', cls='o', dat='boss3', groups={0: 'body', 1: 'hazard', 2: 'hazard'},
         actions={0: ('intro', False), 1: ('attack_a', False), 2: ('attack_b', False), 3: ('hurt', True)},
         notes='o.java：intro 播完进攻击；攻击 a/b 交替（每次受击后也换边）；body 被上升态撞到扣血并在玩家位置放 4 帧撞击特效；碰到 hazard 组 1/2 受伤。hurt 也用于死亡（播 32 帧后过关）。'),
    dict(id='gloom_cloud', cls='m', dat='boss4', groups={0: 'body'},
         actions={0: ('idle', True), 1: ('attack', True), 2: ('hurt', True)},
         notes='m.java：在 (32,48)/(96,48) 间往返，随机停 32–80 帧后 attack 16 帧；只在状态 1/2 判 body。'),
    dict(id='bubble_whale', cls='w', dat='boss5', groups={0: 'body'},
         actions={0: ('rest', True), 1: ('move', True), 2: ('hurt', True)},
         notes='w.java：rest 帧没有判定框（休息时碰不到、也打不到）；菱形巡航时用 move（有框），起点与回到顶部各放 3 发弹；回到起点后 rest 48 帧。'),
    dict(id='hourglass_camel', cls='v', dat='boss6', groups={0: 'body'},
         actions={0: ('idle', True), 1: ('hurt', True)},
         notes='v.java：y=32 在 x=32/96 间往返，每 80 帧补 2 个类型 16 小怪。'),
    dict(id='storm_king', cls='u', dat='boss7', groups={0: 'body'},
         actions={0: ('move', True), 1: ('attack', True), 2: ('hurt', True)},
         notes='u.java 继承 r：同咕噜的方形巡航与连发弹，另每 160 帧补 2 个类型 11 小怪。body 组有两个框（头＋身）。原版 attack 帧引用的 boss7_1.png 不存在，从未显示。'),
]

PROJECTILES = {
    'lightning_ball': dict(users=['lantern_owl', 'storm_king'], src='j.java', frames=3, ticks_per_frame=1, size_px=[43, 43],
                           hit='中心 ±20 像素', motion='从 Boss 位置向当前角对应的屏外点直线飞行，速度 4/帧（l.void_a(4096)）'),
    'heart_bubble': dict(users=['bubble_whale'], src='d.java', frames=2, ticks_per_frame=3, size_px=[35, 30],
                         hit='中心 ±15 像素', motion='每次随机选屏内一点慢速飘去（速度约 1.2/帧），到点再换，存活 64–96 帧'),
    'impact': dict(users=['conch'], src='o.java c()', frames=4, ticks_per_frame=1, size_px=[113, 92],
                   hit='无（纯特效）', motion='玩家撞中海螺时在玩家位置播 4 帧'),
}

def frame_info(frames, images):
    out = []
    for f in frames:
        xs, ys = [], []
        for p in f['parts']:
            if p['t'] != 'img' or p['img'] != 0:
                continue  # 原版只有第 0 张图存在，其他图从未绘制
            c = images[0]['clips'][p['clip']]
            w, h = (c[3], c[2]) if p['flip'] & 1 else (c[2], c[3])
            xs += [p['x'], p['x'] + w]; ys += [p['y'], p['y'] + h]
        bounds = [min(xs), min(ys), max(xs) - min(xs), max(ys) - min(ys)] if xs else None
        out.append(dict(bounds=bounds, boxes=f['boxes']))
    return out

def build(dat_dir, spec):
    frames, actions, images = parse(dat_dir / f"{spec['dat']}.dat")
    info = frame_info(frames, images)
    acts = {}
    for idx, (name, loop) in spec['actions'].items():
        steps = actions[idx]
        acts[name] = dict(index=idx, loop=loop, steps=[[s[0], s[1] + 1] for s in steps])
    return dict(frames=info, actions=acts, groups={str(k): v for k, v in spec['groups'].items()})

def find_dir(arg):
    if arg: return pathlib.Path(arg)
    hits = list((ROOT / 'reference').rglob('boss0.dat'))
    if not hits: sys.exit('找不到原版 boss0.dat，请把目录作为参数传入')
    return hits[0].parent

def main():
    d = find_dir(sys.argv[1] if len(sys.argv) > 1 else None)
    out = dict(version=1, units='原版 240×320 屏幕像素；原点=Boss 位置；y 向下；steps=[帧号, 停留游戏帧数]', scale_to_design=3.2,
               bosses={}, projectiles=PROJECTILES)
    for spec in BOSSES:
        b = dict(cls=spec['cls'], dat=spec['dat'], notes=spec['notes'], **build(d, spec))
        if 'overlay' in spec:
            b['overlay'] = dict(dat=spec['overlay']['dat'], **build(d, spec['overlay']))
        out['bosses'][spec['id']] = b
    path = ROOT / 'data' / 'boss_anim.json'
    path.write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')))
    for k, b in out['bosses'].items():
        print(k, {n: [s[0] for s in a['steps']] for n, a in b['actions'].items()})

if __name__ == '__main__':
    main()
