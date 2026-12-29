"""Talk to the running OptiScaler through two files beside its DLL."""

import time
from pathlib import Path

CHOICE_NAME = "OptiScaler.upscaler"
VERSION_NAME = "OptiScaler.ffxversion"
OVERLAY_NAME = "OptiScaler.overlay"
STATUS_NAME = "OptiScaler.status"
# OptiScaler rewrites the status every second while the game draws frames.
FRESH_SECONDS = 5


def read_live(directories: list) -> dict:
    """The newest status among the install folders, plus the saved choice."""
    newest, mtime, choice = None, 0.0, ""
    for raw in directories:
        directory = Path(raw)
        try:
            choice = choice or (directory / CHOICE_NAME).read_text(encoding="utf-8").strip()
        except OSError:
            pass
        status = directory / STATUS_NAME
        try:
            stamp = status.stat().st_mtime
            if stamp > mtime:
                newest, mtime = status.read_text(encoding="utf-8", errors="replace"), stamp
        except OSError:
            pass

    fields = dict(line.split("=", 1) for line in (newest or "").splitlines() if "=" in line)
    return {
        "active": bool(newest) and time.time() - mtime < FRESH_SECONDS,
        "seen": newest is not None,
        "choice": choice,
        "input": fields.get("input", ""),
        "upscaler": fields.get("upscaler", ""),
        "render": fields.get("render", ""),
        "output": fields.get("output", ""),
        "options": [code for code in fields.get("options", "").split(",") if code],
        "version": fields.get("version", ""),
        "overlay": fields.get("overlay") == "on",
        "versions": [name for name in fields.get("versions", "").split(",") if name],
    }


def write_choice(directories: list, code: str) -> None:
    if not code.replace("_", "").isalnum():
        raise ValueError(f"Bad upscaler name: {code}")
    for raw in directories:
        (Path(raw) / CHOICE_NAME).write_text(code + "\n", encoding="utf-8")


def write_version(directories: list, version: str) -> None:
    if not version.replace(".", "").isalnum():
        raise ValueError(f"Bad FSR version: {version}")
    for raw in directories:
        (Path(raw) / VERSION_NAME).write_text(version + "\n", encoding="utf-8")


def write_overlay(directories: list, show: bool) -> None:
    for raw in directories:
        (Path(raw) / OVERLAY_NAME).write_text("on\n" if show else "off\n", encoding="utf-8")
