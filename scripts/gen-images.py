# 纯标准库生成信笺缺失占位图（无需 Pillow）
# 生成：lettercard.png(信纸) / stamp.png(邮票) / Featured.png / wax-seal-crack.png
import sys, zlib, struct, os, math, random

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'static')

def make_canvas(w, h):
    return {'w': w, 'h': h, 'd': bytearray(w * h * 4)}

def setpx(c, x, y, r, g, b, a=255):
    x = int(x); y = int(y)
    if x < 0 or y < 0 or x >= c['w'] or y >= c['h'] or a <= 0:
        return
    i = (y * c['w'] + x) * 4
    if a >= 255:
        c['d'][i] = r; c['d'][i+1] = g; c['d'][i+2] = b; c['d'][i+3] = 255
    else:
        af = a / 255.0; inv = 1 - af
        c['d'][i] = int(r*af + c['d'][i]*inv)
        c['d'][i+1] = int(g*af + c['d'][i+1]*inv)
        c['d'][i+2] = int(b*af + c['d'][i+2]*inv)
        c['d'][i+3] = 255

def fill_rect(c, x0, y0, x1, y1, r, g, b, a=255):
    for y in range(y0, y1):
        for x in range(x0, x1):
            setpx(c, x, y, r, g, b, a)

def hline(c, y, x0, x1, r, g, b, a=255):
    for x in range(x0, x1):
        setpx(c, x, y, r, g, b, a)

def vline(c, x, y0, y1, r, g, b, a=255):
    for y in range(y0, y1):
        setpx(c, x, y, r, g, b, a)

def rect_outline(c, x0, y0, x1, y1, t, r, g, b, a=255):
    for i in range(t):
        hline(c, y0+i, x0, x1, r, g, b, a)
        hline(c, y1-1-i, x0, x1, r, g, b, a)
        vline(c, x0+i, y0, y1, r, g, b, a)
        vline(c, x1-1-i, y0, y1, r, g, b, a)

def fill_circle(c, cx, cy, rad, r, g, b, a=255):
    for y in range(-rad, rad+1):
        for x in range(-rad, rad+1):
            if x*x + y*y <= rad*rad:
                setpx(c, cx+x, cy+y, r, g, b, a)

def circle_outline(c, cx, cy, rad, t, r, g, b, a=255):
    for i in range(t):
        fill_circle(c, cx, cy, rad-i, r, g, b, a)

def line(c, x0, y0, x1, y1, r, g, b, a=255, t=1):
    x0, y0, x1, y1 = int(x0), int(y0), int(x1), int(y1)
    dx = abs(x1-x0); dy = -abs(y1-y0)
    sx = 1 if x0 < x1 else -1; sy = 1 if y0 < y1 else -1
    err = dx + dy
    while True:
        for oy in range(t):
            for ox in range(t):
                setpx(c, x0+ox, y0+oy, r, g, b, a)
        if x0 == x1 and y0 == y1:
            break
        e2 = 2*err
        if e2 >= dy:
            err += dy; x0 += sx
        if e2 <= dx:
            err += dx; y0 += sy

def encode_png(w, h, buf):
    raw = bytearray()
    for y in range(h):
        raw.append(0)
        raw += buf[y*w*4:(y+1)*w*4]
    compressed = zlib.compress(bytes(raw), 9)
    def chunk(typ, data):
        return struct.pack('>I', len(data)) + typ + data + struct.pack('>I', zlib.crc32(typ + data) & 0xffffffff)
    sig = b'\x89PNG\r\n\x1a\n'
    ihdr = struct.pack('>IIBBBBB', w, h, 8, 6, 0, 0, 0)
    return sig + chunk(b'IHDR', ihdr) + chunk(b'IDAT', compressed) + chunk(b'IEND', b'')

# ---------- 1) lettercard 信纸 ----------
def gen_lettercard():
    w, h = 1200, 1600
    c = make_canvas(w, h)
    fill_rect(c, 0, 0, w, h, 250, 244, 225)
    rect_outline(c, 40, 40, w-40, h-40, 2, 198, 178, 140)
    rect_outline(c, 54, 54, w-54, h-54, 1, 212, 196, 165)
    for y in range(180, h-80, 60):
        hline(c, y, 80, w-80, 224, 216, 196)
    fill_circle(c, 110, 120, 10, 190, 70, 60)
    save('lettercard.png', w, h, c['d'])
    print('lettercard.png written')

# ---------- 2) stamp 邮票 ----------
def gen_stamp():
    w, h = 320, 400
    c = make_canvas(w, h)
    ink = (176, 70, 58); light = (244, 226, 200)
    fill_rect(c, 24, 24, w-24, h-24, 255, 255, 255)
    rect_outline(c, 36, 36, w-36, h-36, 2, 210, 200, 195)
    rect_outline(c, 44, 44, w-44, h-44, 4, *ink)
    fill_circle(c, w//2, int(h*0.40), 70, *light)
    circle_outline(c, w//2, int(h*0.40), 70, 3, *ink)
    fill_circle(c, w//2, int(h*0.40), 26, *ink)
    for ang in range(0, 360, 30):
        a = math.radians(ang)
        line(c, w//2+math.cos(a)*32, h*0.40+math.sin(a)*32,
                 w//2+math.cos(a)*60, h*0.40+math.sin(a)*60, *ink, a=200, t=3)
    fill_rect(c, 60, h-90, w-60, h-66, *light)
    save('stamp.png', w, h, c['d'])
    print('stamp.png written')

# ---------- 3) Featured 信封装饰 ----------
def gen_featured():
    w, h = 800, 500
    c = make_canvas(w, h)
    for y in range(h):
        for x in range(w):
            tt = (x/w + y/h)/2
            setpx(c, x, y, int(244-tt*30), int(232-tt*20), int(214-tt*10))
    ex, ey, ew, eh = 200, 140, 400, 240
    fill_rect(c, ex, ey, ex+ew, ey+eh, 255, 255, 255)
    rect_outline(c, ex, ey, ex+ew, ey+eh, 3, 190, 175, 150)
    for i in range(eh//2):
        hline(c, ey+i, ex+i, ex+ew-i, 150, 190, 180)
    hx, hy = ex+ew//2, ey+eh//2+10
    fill_circle(c, hx-18, hy, 22, 196, 78, 66)
    fill_circle(c, hx+18, hy, 22, 196, 78, 66)
    for y in range(hy, hy+40):
        hw = (y-hy)*0.9
        hline(c, y, int(hx-hw), int(hx+hw), 196, 78, 66)
    save('Featured.png', w, h, c['d'])
    print('Featured.png written')

# ---------- 4) wax-seal-crack 火漆裂纹印章 ----------
def gen_sealcrack():
    w, h = 400, 400
    c = make_canvas(w, h)
    red = (156, 38, 34); dark = (110, 22, 20); hi = (188, 60, 52)
    cx, cy, r = w//2, h//2, 150
    fill_circle(c, cx, cy, r, *red)
    circle_outline(c, cx, cy, r, 6, *dark)
    fill_circle(c, cx-18, cy-18, r-22, *hi, a=200)
    circle_outline(c, cx, cy, r-30, 4, *dark)
    pts = []
    for i in range(10):
        ang = -math.pi/2 + i*math.pi/5
        rr = 70 if i % 2 == 0 else 30
        pts.append((cx+math.cos(ang)*rr, cy+math.sin(ang)*rr))
    for i in range(len(pts)):
        a = pts[i]; b = pts[(i+1) % len(pts)]
        line(c, a[0], a[1], b[0], b[1], *hi, a=255, t=5)
    def crack(ang, length):
        x, y, a = cx, cy, ang
        s = 0
        while s < length:
            a += (random.random()-0.5)*0.6
            nx = x + math.cos(a)*8; ny = y + math.sin(a)*8
            line(c, x, y, nx, ny, *dark, a=235, t=3)
            x, y = nx, ny; s += 8
    crack(-0.4, 220); crack(2.4, 200); crack(math.pi, 180)
    save('wax-seal-crack.png', w, h, c['d'])
    print('wax-seal-crack.png written')

def save(name, w, h, buf):
    path = os.path.join(OUT, name)
    with open(path, 'wb') as f:
        f.write(encode_png(w, h, buf))
    print('  ->', path, os.path.getsize(path), 'bytes')

TARGET = sys.argv[1] if len(sys.argv) > 1 else None
MAP = {'lettercard': gen_lettercard, 'stamp': gen_stamp,
       'featured': gen_featured, 'wax-seal-crack': gen_sealcrack}
if TARGET:
    MAP[TARGET]()
else:
    gen_lettercard(); gen_stamp(); gen_featured(); gen_sealcrack()
print('Done.')
