"""Genera el video de portada a partir de las pinturas.

Uso:  python hacer_video.py <horizontal|vertical> <ancho> <alto> <salida.mp4> [crf]

Recorre las pinturas con movimientos lentos de cámara, funde una toma con la
siguiente y suma partículas de luz. El final empalma con el principio, así que
el video se puede repetir sin corte.

Para mejorar la nitidez: reemplazar img/islas-1.jpg e img/islas-2.jpg por los
originales en alta resolución y volver a correrlo.
"""
import subprocess
import sys

import cv2
import numpy as np

orient, W, H, salida = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
crf = sys.argv[5] if len(sys.argv) > 5 else "21"

FPS = 30
TOMA = 6.0      # segundos por toma
FUNDIDO = 1.4   # segundos de fundido entre tomas

# Cada toma: imagen, (cx, cy, ancho) inicial -> final, en fracciones de la imagen.
TOMAS = {
    "horizontal": [
        ("img/islas-2.jpg", (0.31, 0.21, 0.56), (0.37, 0.25, 0.70)),   # la ballena
        ("img/islas-2.jpg", (0.73, 0.53, 0.50), (0.67, 0.57, 0.62)),   # el árbol y la ciudad
        ("img/islas-1.jpg", (0.50, 0.33, 0.96), (0.50, 0.42, 0.80)),   # vista general
        ("img/islas-1.jpg", (0.31, 0.60, 0.56), (0.31, 0.78, 0.56)),   # las cascadas
    ],
    "vertical": [
        ("img/islas-2.jpg", (0.30, 0.34, 0.36), (0.34, 0.37, 0.44)),
        ("img/islas-2.jpg", (0.75, 0.55, 0.42), (0.70, 0.58, 0.50)),
        ("img/islas-1.jpg", (0.34, 0.50, 0.54), (0.62, 0.50, 0.54)),
        ("img/islas-1.jpg", (0.28, 0.58, 0.40), (0.28, 0.66, 0.46)),
    ],
}[orient]

ESCALA = 3  # ampliación previa de la pintura, para que el movimiento sea suave
fuentes = {}
for ruta, _, _ in TOMAS:
    if ruta not in fuentes:
        im = cv2.imread(ruta)
        im = cv2.resize(im, None, fx=ESCALA, fy=ESCALA, interpolation=cv2.INTER_LANCZOS4)
        suave = cv2.GaussianBlur(im, (0, 0), 2.2)
        fuentes[ruta] = cv2.addWeighted(im, 1.45, suave, -0.45, 0)  # enfoque leve


def toma(i, u):
    """Cuadro de la toma i en el instante u (0..1 de su recorrido)."""
    ruta, a, b = TOMAS[i]
    im = fuentes[ruta]
    ih, iw = im.shape[:2]
    cx, cy, w = (a[k] + (b[k] - a[k]) * u for k in range(3))
    s = w * iw / W
    m = np.float32([[s, 0, cx * iw - s * W / 2], [0, s, cy * ih - s * H / 2]])
    return cv2.warpAffine(im, m, (W, H), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP,
                          borderMode=cv2.BORDER_REFLECT)


# Partículas de luz: trayectorias periódicas para que el bucle no tenga salto.
rng = np.random.default_rng(7)
N = 170
k = H / 2160
px0, py0 = rng.random(N), rng.random(N)
sube = rng.integers(1, 3, N)                 # vueltas completas hacia arriba
vaiven = rng.integers(1, 4, N)
fase, fase2 = rng.random(N) * 6.283, rng.random(N) * 6.283
titila = rng.integers(2, 7, N)
radio = (rng.random(N) ** 2.2 * 11 + 2.2) * k
brillo = rng.random(N) * 0.55 + 0.25
color = np.where(rng.random((N, 1)) < 0.6, [[255, 245, 225]], [[255, 235, 170]]).astype(np.float32)  # BGR
nucleos = []
for r in radio:
    n = int(r * 3) + 1
    y, x = np.mgrid[-n:n + 1, -n:n + 1]
    nucleos.append(np.exp(-(x * x + y * y) / (2 * r * r)).astype(np.float32))


def particulas(cuadro, f):
    for i in range(N):
        x = (px0[i] + 0.025 * np.sin(6.283 * vaiven[i] * f + fase[i])) % 1 * W
        y = (py0[i] - sube[i] * f) % 1 * H
        a = brillo[i] * (0.6 + 0.4 * np.sin(6.283 * titila[i] * f + fase2[i]))
        g = nucleos[i]
        n = g.shape[0] // 2
        x0, y0 = int(x) - n, int(y) - n
        xa, ya, xb, yb = max(x0, 0), max(y0, 0), min(x0 + 2 * n + 1, W), min(y0 + 2 * n + 1, H)
        if xa >= xb or ya >= yb:
            continue
        gg = g[ya - y0:yb - y0, xa - x0:xb - x0, None] * a
        zona = cuadro[ya:yb, xa:xb].astype(np.float32)
        cuadro[ya:yb, xa:xb] = np.clip(zona + gg * color[i] * 0.85, 0, 255).astype(np.uint8)


n_tomas = len(TOMAS)
total = int(n_tomas * TOMA * FPS)
largo = TOMA + FUNDIDO  # cada toma dura su turno más el fundido de entrada

ff = subprocess.Popen(
    ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}",
     "-r", str(FPS), "-i", "-", "-an", "-c:v", "libx264", "-preset", "slow", "-crf", crf,
     "-pix_fmt", "yuv420p", "-movflags", "+faststart", salida],
    stdin=subprocess.PIPE)

for n in range(total):
    t = n / FPS
    i = int(t // TOMA)
    local = t - i * TOMA
    cuadro = toma(i, (local + FUNDIDO) / largo)
    resto = local - (TOMA - FUNDIDO)
    if resto > 0:  # ya está entrando la toma siguiente
        mezcla = resto / FUNDIDO
        mezcla = mezcla * mezcla * (3 - 2 * mezcla)
        sig = toma((i + 1) % n_tomas, resto / largo)
        cuadro = cv2.addWeighted(cuadro, 1 - mezcla, sig, mezcla, 0)
    particulas(cuadro, n / total)
    ff.stdin.write(cuadro.tobytes())
    if n % 60 == 0:
        print(f"{n}/{total}", flush=True)

ff.stdin.close()
sys.exit(ff.wait())
