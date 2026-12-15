# SPDX-FileCopyrightText: 2026 Ujudhammo
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Ujudhammo. See LICENSE.
"""Tạo bảng mẫu âm thử nghiệm cho trang nghe thử DhammaSadda (Đợt 3, S3b).

Đây là âm tổng hợp do chính mã này sinh (nguồn hài âm và tiếng gió qua bộ lọc cộng hưởng), 100% của
DhammaWare: không dùng thu âm của ai, không dùng eSpeak-NG (GPL-3.0). Giọng máy móc, chỉ để kiểm
chứng cơ chế ghép âm tiết trên trình duyệt; KHÔNG phải giọng đọc chính thức.
Một mẫu = một âm tiết. Tất cả nằm trong MỘT tệp (sprite) kèm bảng vị trí JSON, nên chỉ tải một lần.
Chạy: python3 tools/audio-proto/make-samples.py   (chỉ dùng thư viện chuẩn của Python; cần node và ffmpeg). Kết quả xác định (hạt giống cố định).
"""
import json
import math
import random
import struct
import subprocess
import tempfile
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "assets" / "audio-proto"
SR = 22050
WORDS = ["samatha", "vipassanā", "saṅghāṭi", "satipaṭṭhāna", "bhagavā",
         "kammāsadhamma", "duṭṭha", "ñāṇa", "nibbāna", "dukkha"]

# Nguyên âm: ba cộng hưởng đầu (Hz) và độ dài (giây). e, o dài khi âm tiết mở.
VOWEL = {"a": (560, 1400, 2500), "ā": (750, 1150, 2500), "i": (400, 1900, 2600), "ī": (290, 2250, 3000),
         "u": (360, 850, 2400), "ū": (300, 750, 2300), "e": (450, 1950, 2500), "o": (500, 900, 2400)}
LONG = {"ā", "ī", "ū"}
# Phụ âm: (loại, vị trí) ; loại: stop, nasal, fric, liq. Vị trí chỉ quyết tần số tiếng nổ.
STOP_BURST = {"k": 1800, "g": 1800, "ṅ": 0, "c": 3200, "j": 3200, "ṭ": 2400, "ḍ": 2400, "t": 3000, "d": 3000,
              "p": 1000, "b": 1000}
NASAL = {"ṅ": 280, "ñ": 300, "ṇ": 300, "n": 300, "m": 250}
VOICED = set("gjḍdb")
rng = random.Random(20261215)


def biquad_res(x, f, bw):
    """Bộ cộng hưởng hai cực; vòng lặp ngắn nên chấp nhận được."""
    r = math.exp(-math.pi * bw / SR)
    a1 = -2 * r * math.cos(2 * math.pi * f / SR)
    a2 = r * r
    g = 1 - r
    y = []
    y1 = y2 = 0.0
    for v0 in x:
        v = g * v0 - a1 * y1 - a2 * y2
        y.append(v)
        y2, y1 = y1, v
    return y


def peak(y):
    return max((abs(v) for v in y), default=0.0) + 1e-9


def scale(y, k):
    return [v * k for v in y]


def add(*ys):
    n = max(len(y) for y in ys)
    out = [0.0] * n
    for y in ys:
        for i, v in enumerate(y):
            out[i] += v
    return out


def glottal(dur, f0=125.0):
    n = int(dur * SR)
    ph = 0.0
    out = []
    for i in range(n):
        f = f0 * (1.0 - 0.12 * (i / SR) / max(dur, 1e-3))  # cao độ giảm nhẹ
        ph += f / SR
        out.append((2 * (ph % 1.0) - 1) * 0.8)
    return out


def vowel(sym, dur, nasal=False):
    f1, f2, f3 = VOWEL[sym]
    src = glottal(dur)
    y = add(biquad_res(src, f1, 90), scale(biquad_res(src, f2, 110), 0.7), scale(biquad_res(src, f3, 160), 0.4))
    if nasal:  # ṃ: thêm một cộng hưởng mũi, giảm bớt cộng hưởng thứ nhất
        y = add(scale(y, 0.7), scale(biquad_res(src, 280, 80), 0.8))
    return fade(scale(y, 0.55 / peak(y)), 0.012)


def fade(y, t):
    n = min(int(t * SR), len(y) // 2)
    y = list(y)
    for i in range(n):
        k = i / max(n - 1, 1)
        y[i] *= k
        y[len(y) - 1 - i] *= k
    return y


def noise(dur, lo, hi, amp):
    w = [rng.gauss(0.0, 1.0) for _ in range(int(dur * SR))]
    y = biquad_res(w, (lo + hi) / 2, max(hi - lo, 200))
    return scale(y, amp / peak(y))


def murmur(dur, amp=0.12):
    return scale(biquad_res(glottal(dur, 110.0), 220, 70), amp)


def silence(dur):
    return [0.0] * int(dur * SR)


def consonant(c, release=True):
    """Phụ âm đứng đầu hoặc cuối âm tiết. release=False: chỉ còn khoảng khép (phụ âm cuối)."""
    base = c[0]
    asp = len(c) > 1 and c.endswith("h") and base in "kgcjṭḍtdpb"
    if c in NASAL:
        return fade(scale(biquad_res(glottal(0.075, 118.0), NASAL[c], 90), 0.5), 0.01)
    if c == "s":
        return fade(noise(0.11, 4200, 8500, 0.35), 0.015)
    if c == "h":
        return fade(noise(0.07, 800, 3500, 0.25), 0.012)
    if c in ("y", "r", "l", "ḷ", "v"):
        f = {"y": (300, 2100), "r": (450, 1500), "l": (400, 1200), "ḷ": (400, 1200), "v": (330, 900)}[c]
        d = 0.06
        return fade(add(scale(biquad_res(glottal(d, 122.0), f[0], 100), 0.45), scale(biquad_res(glottal(d, 122.0), f[1], 130), 0.3)), 0.015)
    if base in STOP_BURST:
        closure = 0.055 if not release else 0.04
        pieces = [murmur(closure) if base in VOICED else silence(closure)]
        if release:
            f = STOP_BURST[base]
            pieces.append(noise(0.012, f * 0.6, f * 1.4, 0.4))
            if base in "cj":
                pieces.append(noise(0.05, 3000, 6500, 0.28))
            if asp:
                pieces.append(noise(0.05, 700, 3500, 0.2))
        return [v for p in pieces for v in p]
    raise ValueError("phụ âm chưa có mẫu: " + c)


def syllable(onset, vow, nasal, coda):
    closed = bool(coda) or nasal
    dur = 0.2 if vow in LONG else (0.17 if (vow in "eo" and not closed) else (0.1 if closed else 0.13))
    parts = [consonant(x) for x in onset[-2:]]  # tối đa hai phụ âm đầu từ, ví dụ by-
    parts.append(vowel(vow, dur, nasal))
    for c in coda:
        parts.append(consonant(c, release=False) if c in STOP_BURST else consonant(c))
    return [v for p in parts for v in p]


def collect():
    """Gọi bộ tách âm tiết của chính pali-phonetics.js để khỏi chép lại quy tắc ở hai nơi."""
    js = ("const P=require('./assets/pali-phonetics.js');"
          "const w=" + json.dumps(WORDS, ensure_ascii=False) + ";"
          "console.log(JSON.stringify(w.map(x=>({word:x,sylls:P.syllabify(x)}))))")
    out = subprocess.run(["node", "-e", js], cwd=ROOT, check=True, capture_output=True, text=True).stdout
    return json.loads(out)


def key_of(s):
    return "".join(s["onset"]) + s["vowel"] + ("ṃ" if s["nasal"] else "") + "".join(s["coda"])


def write_wav(path, y):
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(b"".join(struct.pack("<h", int(max(-1.0, min(1.0, v)) * 32000)) for v in y))


def main():
    data = collect()
    units = {}
    for item in data:
        for s in item["sylls"]:
            units.setdefault(key_of(s), s)
    gap = silence(0.12)
    chunks, table, pos = [], {}, 0
    for k in sorted(units):
        y = fade(syllable(units[k]["onset"], units[k]["vowel"], units[k]["nasal"], units[k]["coda"]), 0.006)
        table[k] = {"start": round(pos / SR, 4), "dur": round(len(y) / SR, 4)}
        chunks += [y, gap]
        pos += len(y) + len(gap)
    audio = [v for c in chunks for v in c]
    k = 0.9 / peak(audio)
    audio = [v * k for v in audio]
    OUT.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as td:
        wav = Path(td) / "s.wav"
        write_wav(wav, audio)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(wav), "-c:a", "aac", "-b:a", "48k", "-movflags", "+faststart", str(OUT / "samples.m4a")], check=True)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(wav), "-c:a", "libopus", "-b:a", "32k", str(OUT / "samples.ogg")], check=True)
    (OUT / "samples.json").write_text(json.dumps({"version": 1, "sampleRate": SR, "kind": "synthetic-test",
                                                  "units": table}, ensure_ascii=False, indent=1, sort_keys=True) + "\n", encoding="utf-8")
    print("đơn vị:", len(table), "| thời lượng:", round(len(audio) / SR, 2), "s")
    for f in ("samples.m4a", "samples.ogg", "samples.json"):
        print(f, (OUT / f).stat().st_size, "byte")


if __name__ == "__main__":
    main()
