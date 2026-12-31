"""Erzeugt die beiden PDF-Anleitungen mit Google Chrome (ohne Profil, nur zum Drucken).

    python3 anleitungen/quelle/build.py
"""
import os
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.dirname(HERE)
sys.path.insert(0, HERE)

import admin  # noqa: E402
import mitglieder  # noqa: E402

CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

JOBS = [
    (admin.HTML, "admin.html", "Anleitung-Manon-Verwaltung.pdf"),
    (mitglieder.HTML, "mitglieder.html", "Anleitung-Pferdebesitzer.pdf"),
]

with tempfile.TemporaryDirectory() as profile:
    for html, src, pdf in JOBS:
        path = os.path.join(HERE, src)
        with open(path, "w", encoding="utf-8") as f:
            f.write(html)
        out = os.path.join(OUT, pdf)
        subprocess.run(
            [
                CHROME, "--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check",
                f"--user-data-dir={profile}", "--no-pdf-header-footer", "--virtual-time-budget=8000",
                f"--print-to-pdf={out}", "file://" + path,
            ],
            check=True, capture_output=True, timeout=120,
        )
        print("✓", out)
