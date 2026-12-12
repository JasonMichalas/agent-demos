"""Download just the CC0 VSCO 2 CE notes used here, pinned to a single revision."""

from pathlib import Path
from urllib.request import urlopen
from urllib.parse import quote
from concurrent.futures import ThreadPoolExecutor
import time

base = "https://raw.githubusercontent.com/sgossner/VSCO-2-CE/440300901dfe9275fd84e0b7763af1f8443ae62e/"
banks = {
    "pno": ("Keys/Upright Nr1/UR1_{}_pp_RR1.wav", "G2 C3 G3 C4 G4 C5 G5 C6 G6"),
    "harp": ("Strings/Harp/KSHarp_{}_mf.wav", "D2 A2 C3 E3 G3 B3 D4 F4 A4 C5 E5 G5 B5"),
    "vc": (
        "Strings/Cello Section/susvib/susvib_{}_v1_1.wav",
        "C1 E1 G1 B1 D2 F2 A2 C3 E3 G3",
    ),
    "vn": (
        "Strings/Violin Section/susVib/VlnEns_susVib_{}_v1.wav",
        "G2 B2 D3 F#3 A3 C4 E4 G4 B4 D5",
    ),
    "fl": ("Woodwinds/Flute/susvib/LDFlute_susvib_{}_v1_1.wav", "C3 E3 A3 C4 E4 A4 C5"),
    "horn": ("Brass/F Horn/sus/MOHorn_sus_{}_v1_1.wav", "G1 D2 F2 A2 C3 D4"),
    "drum": ("Percussion/BDrumNewhit_v{}_rr1_Sum.wav", "2 4 6"),
    "chime": ("Percussion/BellTree_Stroke{}_v1_Sum.wav", "1"),
}


def local(key, note):
    return Path("instruments") / (key + "_" + note + ".wav")


def fetch(task):
    key, note = task
    p = local(key, note)
    if p.exists() and p.stat().st_size > 10000:
        return
    url = base + quote(banks[key][0].format(note))
    for i in range(3):
        try:
            with urlopen(url, timeout=40) as r:
                body = r.read()
            if body[:4] != b"RIFF":
                raise IOError("Expected WAV")
            p.write_bytes(body)
            return
        except Exception as e:
            if i == 2:
                raise RuntimeError(url) from e
            time.sleep(i + 1)


if __name__ == "__main__":
    Path("instruments").mkdir(exist_ok=True)
    with ThreadPoolExecutor(max_workers=6) as pool:
        list(
            pool.map(
                fetch,
                [(k, n) for k, (_, notes) in banks.items() for n in notes.split()],
            )
        )
    print("Instrument recordings ready")
