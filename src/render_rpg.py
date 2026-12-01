"""
render_rpg.py — Reel diario en estilo RPG de píxeles de 16 bits (carpeta pvpc-rpg/).

El vídeo se dibuja en código: la página pvpc-rpg/index.html expone window.render(t) sobre un
framebuffer de 180×320. Aquí se sirve la carpeta en local, Chromium (Playwright) dibuja cada
fotograma, se leen los píxeles de 180×320 y FFmpeg los escala ×6 (vecino más próximo) a 1080×1920.
La música (chiptune original) y los efectos se sintetizan con numpy desde los eventos de la página.

Paso a paso:
  1. data/pvpc_<fecha>.csv → contenido del día (precios, tramos, plan, calendario)
  2. página → eventos de sonido (window.EV) y fotogramas → vídeo sin audio
  3. pvpc-rpg/music/score.py → score.wav · pvpc-rpg/mix.py → mix.wav
  4. FFmpeg: loudnorm a −14 LUFS en dos pasadas, AAC 48 kHz, moov al principio, sin edit lists
     → out/<fecha>_reel.mp4 (el mismo archivo que publica src/publish.py)

Uso:
    python -m src.render_rpg --fecha 2026-11-11
"""

from __future__ import annotations

import argparse
import base64
import functools
import http.server
import json
import logging
import re
import shutil
import subprocess
import sys
import threading
from datetime import date
from pathlib import Path

import imageio_ffmpeg

from src.fetch_pvpc import ROOT, manana_madrid

log = logging.getLogger("render_rpg")

RPG_DIR = ROOT / "pvpc-rpg"
OUT_DIR = ROOT / "out"
DATA_DIR = ROOT / "data"
_TL = json.loads((RPG_DIR / "timeline.json").read_text(encoding="utf-8"))
DURACION = round(_TL["dur"] + _TL.get("open", 0.0), 3)   # 59.4 s
FPS = 24
PORTADA_MS = int((_TL.get("open", 0.0) + 9.5) * 1000)    # la tarjeta de título: PVPC · día
FW, FH, ESCALA = 180, 320, 6
LOTE = 24                                                 # fotogramas por llamada a la página
LUFS = -14.0


class RpgError(RuntimeError):
    pass


def ffmpeg() -> str:
    return imageio_ffmpeg.get_ffmpeg_exe()


def _run(cmd: list[str], que: str, **kw) -> subprocess.CompletedProcess:
    r = subprocess.run(cmd, capture_output=True, text=True, **kw)
    if r.returncode != 0:
        raise RpgError(f"{que} falló (código {r.returncode}):\n{(r.stderr or r.stdout)[-1500:]}")
    return r


# --------------------------------------------------------------------------- #
# 1 · Contenido del día
# --------------------------------------------------------------------------- #
def contenido(fecha: date) -> dict:
    csv = DATA_DIR / f"pvpc_{fecha.isoformat()}.csv"
    if not csv.exists():
        raise RpgError(f"No existe data/{csv.name}: hay que descargar antes los precios del día.")
    sys.path.insert(0, str(RPG_DIR / "tools"))
    try:
        from content import contenido as _c   # pvpc-rpg/tools/content.py
    finally:
        sys.path.pop(0)
    return _c(str(csv))


# --------------------------------------------------------------------------- #
# 2 · Página → eventos y fotogramas
# --------------------------------------------------------------------------- #
class _Silencioso(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):  # noqa: D401 - sin ruido en el log
        pass


def _servidor() -> tuple[http.server.ThreadingHTTPServer, str]:
    h = functools.partial(_Silencioso, directory=str(RPG_DIR))
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, f"http://127.0.0.1:{srv.server_address[1]}"


_LEER_LOTE = """(ts) => {
  const g = window.__lo.getContext('2d'), out = [];
  for (const t of ts) {
    window.render(t);
    const d = g.getImageData(0, 0, %d, %d).data;
    let s = ''; for (let i = 0; i < d.length; i += 0x8000) s += String.fromCharCode.apply(null, d.subarray(i, i + 0x8000));
    out.push(btoa(s));
  }
  return out;
}""" % (FW, FH)


def pintar(fecha: date, datos: dict, trabajo: Path) -> tuple[Path, dict]:
    """Dibuja todos los fotogramas en trabajo/video.mp4 y devuelve también los eventos de la página."""
    from playwright.sync_api import sync_playwright

    tmp = RPG_DIR / "_tmp"
    tmp.mkdir(exist_ok=True)
    nombre = f"content_{fecha.isoformat()}.json"
    (tmp / nombre).write_text(json.dumps(datos, ensure_ascii=False), encoding="utf-8")
    srv, base = _servidor()
    video = trabajo / "video.mp4"
    errores: list[str] = []
    try:
        with sync_playwright() as p:
            nav = p.chromium.launch()
            pag = nav.new_page(viewport={"width": FW * ESCALA, "height": FH * ESCALA}, device_scale_factor=1)
            pag.on("pageerror", lambda e: errores.append(str(e)))
            pag.goto(f"{base}/index.html?content=_tmp/{nombre}")
            pag.wait_for_function("window.READY === true", timeout=60_000)
            if errores:
                raise RpgError("Error en la página: " + errores[0])
            eventos = json.loads(pag.evaluate("JSON.stringify({dur: window.DUR, ev: window.EV})"))
            if abs(eventos["dur"] - DURACION) > 1e-6:
                raise RpgError(f"La página dura {eventos['dur']} s y timeline.json {DURACION} s")
            n = int(round(DURACION * FPS))
            cmd = [ffmpeg(), "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", f"{FW}x{FH}",
                   "-r", str(FPS), "-i", "-",
                   "-vf", f"scale={FW * ESCALA}:{FH * ESCALA}:flags=neighbor,format=yuv420p",
                   "-c:v", "libx264", "-preset", "medium", "-crf", "16", "-tune", "animation",
                   "-r", str(FPS), str(video)]
            enc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stderr=subprocess.PIPE)
            try:
                for i in range(0, n, LOTE):
                    ts = [k / FPS for k in range(i, min(n, i + LOTE))]
                    for b in pag.evaluate(_LEER_LOTE, ts):
                        enc.stdin.write(base64.b64decode(b))
                    if errores:
                        raise RpgError("Error en la página: " + errores[0])
                    if (i // LOTE) % 10 == 0:
                        log.info("Fotogramas %d/%d", min(n, i + LOTE), n)
            finally:
                enc.stdin.close()
                err = enc.stderr.read().decode(errors="replace")
                if enc.wait() != 0:
                    raise RpgError("ffmpeg (vídeo) falló: " + err[-800:])
            nav.close()
    finally:
        srv.shutdown()
        (tmp / nombre).unlink(missing_ok=True)
    (trabajo / "events.json").write_text(json.dumps(eventos, ensure_ascii=False), encoding="utf-8")
    return video, eventos


# --------------------------------------------------------------------------- #
# 3 · Música y efectos
# --------------------------------------------------------------------------- #
def sonido(trabajo: Path) -> Path:
    _run([sys.executable, str(RPG_DIR / "music" / "score.py"), str(trabajo / "score.wav")], "score.py")
    _run([sys.executable, str(RPG_DIR / "mix.py"), str(trabajo)], "mix.py")
    return trabajo / "mix.wav"


# --------------------------------------------------------------------------- #
# 4 · MP4 para Instagram
# --------------------------------------------------------------------------- #
def mezclar(video: Path, audio: Path, destino: Path) -> None:
    medida = _run([ffmpeg(), "-hide_banner", "-i", str(audio), "-af",
                   f"loudnorm=I={LUFS}:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"], "loudnorm (medida)").stderr
    m = json.loads(re.findall(r"\{[^{}]*\}", medida)[-1])
    filtro = (f"loudnorm=I={LUFS}:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:"
              f"measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true,"
              "aresample=48000")
    _run([ffmpeg(), "-y", "-v", "error", "-i", str(video), "-i", str(audio), "-map", "0:v:0", "-map", "1:a:0",
          "-af", filtro, "-t", f"{DURACION:.3f}", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
          "-movflags", "+faststart", "-use_editlist", "0", str(destino)], "ffmpeg (mezcla)")


def render_rpg(fecha: date | None = None) -> Path:
    fecha = fecha or manana_madrid()
    datos = contenido(fecha)
    trabajo = OUT_DIR / "_rpg" / fecha.isoformat()
    shutil.rmtree(trabajo, ignore_errors=True)
    trabajo.mkdir(parents=True)
    log.info("Reel RPG del %s (%s %s)", fecha, datos["semana"], datos["dia"])
    video, _ = pintar(fecha, datos, trabajo)
    audio = sonido(trabajo)
    final = OUT_DIR / f"{fecha.isoformat()}_reel.mp4"
    mezclar(video, audio, final)

    from src.render_reel import validar_mp4
    fallos = validar_mp4(final, DURACION)
    if fallos:
        raise RpgError(f"{final.name} no cumple la especificación de Reels: " + "; ".join(fallos))
    shutil.rmtree(trabajo, ignore_errors=True)
    log.info("Reel RPG listo: %s (%.1f MB)", final.relative_to(ROOT), final.stat().st_size / 1e6)
    return final


def _main() -> int:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
    ap = argparse.ArgumentParser(description="Genera el reel RPG de un día.")
    ap.add_argument("--fecha", type=date.fromisoformat, help="YYYY-MM-DD (por defecto D+1 Madrid)")
    a = ap.parse_args()
    try:
        render_rpg(a.fecha)
    except RpgError as e:
        log.error("%s", e)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(_main())
