"""Audit and atomically publish the offline mini-tool archive."""
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory
from sys import executable
from zipfile import ZipFile, ZIP_DEFLATED

app = Path(__file__).resolve().parents[1]
audit = app.parents[1] / ".agents/skills/minitool-zip-builder/scripts/audit_artifact.py"
artifacts = app / "artifacts"
artifacts.mkdir(exist_ok=True)
with TemporaryDirectory(dir=artifacts) as staging:
    archive = Path(staging) / "santa-wait.zip"
    with ZipFile(archive, "w", ZIP_DEFLATED) as output:
        for name in ("index.html", "style.css", "app.js", "village.svg", "rider.svg"):
            output.write(app / "dist" / name, name)
    with ZipFile(archive) as check:
        if check.testzip():
            raise ValueError("ZIP 完整性校验失败")
    run([executable, str(audit), str(archive)], check=True)
    archive.replace(artifacts / archive.name)
