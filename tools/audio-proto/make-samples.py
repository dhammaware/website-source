# SPDX-FileCopyrightText: 2026 Ujudhammo
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# DhammaWare website - Copyright (C) 2026 Ujudhammo. See LICENSE.
"""Tạo bảng mẫu âm thử nghiệm cho trang nghe thử DhammaSadda (Đợt 3, S3b).

Đây là âm tổng hợp do chính mã này sinh (nguồn hài âm và tiếng gió qua bộ lọc cộng hưởng), 100% của
DhammaWare: không dùng thu âm của ai, không dùng eSpeak-NG (GPL-3.0). Giọng máy móc, chỉ để kiểm
chứng cơ chế ghép âm tiết trên trình duyệt; KHÔNG phải giọng đọc chính thức.
Một mẫu = một âm tiết. Tất cả nằm trong MỘT tệp (sprite) kèm bảng vị trí JSON, nên chỉ tải một lần.
Chạy: python3 tools/audio-proto/make-samples.py   (cần numpy, node, ffmpeg). Kết quả xác định (hạt giống cố định).
"""
import json
import subprocess
import tempfile
import wave
from pathlib import Path

import numpy as np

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
rng = np.random.default_rng(20261215)


def biquad_res(x, f, bw):
    """Bộ cộng hưởng hai cực; vòng lặp ngắn nên chấp nhận được."""
    r = np.exp(-np.pi * bw / SR)
    a1 = -2 * r * np.cos(2 * np.pi * f / SR)
    a2 = r * r
    y = np.zeros_like(x)
    y1 = y2 = 0.0
    g = 1 - r
    for n in range(len(x)):
        v = g * x[n] - a1 * y1 - a2 * y2
        y[n] = v
        y2, y1 = y1, v
    return y


def glottal(dur, f0=125.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = f0 * (1.0 - 0.12 * t / max(dur, 1e-3))  # cao độ giảm nhẹ
    ph = np.cumsum(f) / SR
    saw = 2 * (ph % 1.0) - 1
    return saw * 0.8


def vowel(sym, dur, nasal=False):
    f1, f2, f3 = VOWEL[sym]
    src = glottal(dur)
    y = biquad_res(src, f1, 90) + 0.7 * biquad_res(src, f2, 110) + 0.4 * biquad_res(src, f3, 160)
    if nasal:  # ṃ: thêm một cộng hưởng mũi, giảm bớt cộng hưởng thứ nhất
        y = 0.7 * y + 0.8 * biquad_res(src, 280, 80)
    return fade(y / (np.max(np.abs(y)) + 1e-9) * 0.55, 0.012)


def fade(y, t):
    n = min(int(t * SR), len(y) // 2)
    if n > 0:
        y = y.copy()
        ramp = np.linspace(0, 1, n)
        y[:n] *= ramp
        y[-n:] *= ramp[::-1]
    return y


def noise(dur, lo, hi, amp):
    n = int(dur * SR)
    w = rng.standard_normal(n)
    y = biquad_res(w, (lo + hi) / 2, max(hi - lo, 200))
    return y / (np.max(np.abs(y)) + 1e-9) * amp


def murmur(dur, amp=0.12):
    return glottal(dur, 110.0) * 0 + biquad_res(glottal(dur, 110.0), 220, 70) * amp


def silence(dur):
    return np.zeros(int(dur * SR))


def consonant(c, release=True):
    """Phụ âm đứng đầu hoặc cuối âm tiết. release=False: chỉ còn khoảng khép (phụ âm cuối)."""
    base = c[0]
    asp = len(c) > 1 and c.endswith("h") and base in "kgcjṭḍtdpb"
    if base in NASAL and c in NASAL:
        d = 0.075
        return fade(biquad_res(glottal(d, 118.0), NASAL[c], 90) * 0.5 + 0.0, 0.01)
    if c == "s":
        return fade(noise(0.11, 4200, 8500, 0.35), 0.015)
    if c == "h":
        return fade(noise(0.07, 800, 3500, 0.25), 0.012)
    if c in ("y", "r", "l", "ḷ", "v"):
        f = {"y": (300, 2100), "r": (450, 1500), "l": (400, 1200), "ḷ": (400, 1200), "v": (330, 900)}[c]
        d = 0.06
        return fade(0.45 * biquad_res(glottal(d, 122.0), f[0], 100) + 0.3 * biquad_res(glottal(d, 122.0), f[1], 130), 0.015)
    if base in STOP_BURST:
        closure = 0.055 if not release else 0.04
        pieces = []
        voiced = base in VOICED and not asp
        pieces.append(murmur(closure) if (base in VOICED) else silence(closure))
        if release:
            f = STOP_BURST[base]
            affric = base in "cj"
            pieces.append(noise(0.012, f * 0.6, f * 1.4, 0.4))
            if affric:
                pieces.append(noise(0.05, 3000, 6500, 0.28))
            if asp:
                pieces.append(noise(0.05, 700, 3500, 0.2))
        return np.concatenate(pieces)
    raise ValueError("phụ âm chưa có mẫu: " + c)


def syllable(onset, vow, nasal, coda):
    closed = bool(coda) or nasal
    dur = 0.2 if vow in LONG else (0.17 if (vow in "eo" and not closed) else (0.1 if closed else 0.13))
    parts = [consonant(onset[-1])] if onset else []
    if len(onset) == 2:  # cụm đầu từ, ví dụ by-: lấy cả hai
        parts = [consonant(onset[0]), consonant(onset[1])]
    parts.append(vowel(vow, dur, nasal))
    for c in coda:
        parts.append(consonant(c, release=False) if c in STOP_BURST else consonant(c))
    return np.concatenate(parts)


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
    pcm = np.clip(y, -1, 1)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((pcm * 32000).astype("<i2").tobytes())


def main():
    data = collect()
    units = {}
    for item in data:
        for s in item["sylls"]:
            units.setdefault(key_of(s), s)
    gap = silence(0.12)
    chunks, table, pos = [], {}, 0
    for k in sorted(units):
        y = syllable(units[k]["onset"], units[k]["vowel"], units[k]["nasal"], units[k]["coda"])
        y = fade(y, 0.006)
        table[k] = {"start": round(pos / SR, 4), "dur": round(len(y) / SR, 4)}
        chunks += [y, gap]
        pos += len(y) + len(gap)
    audio = np.concatenate(chunks)
    audio = audio / np.max(np.abs(audio)) * 0.9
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
