"""Which look the market-close reels and pictures are made in: one switch, the environment variable KANZ_LOOK.

  empty (or anything unknown)  the old dark look
  news                         the newspaper look

In GitHub Actions it comes from the repo variable KANZ_LOOK (Settings -> Secrets and variables -> Actions -> Variables), so switching
needs no code change; a manual run can pick the look for itself ("look" in Run workflow).
The reels (market-close-reel.yml) are newspaper since 11 Dec 2026 while that variable is empty; set it to today to go back to the dark look.
The newspaper look never costs a day: if it cannot be made, or its own check fails, the dark look is made instead and the log says so."""
import os
import signal
import subprocess
from pathlib import Path

PROJECTS = Path(__file__).resolve().parent.parent / "projects"
NEWS = os.environ.get("KANZ_LOOK", "").strip().lower() == "news"


def project(name):
    """The reel project for this look, e.g. market-radar-daily -> market-radar-daily-news."""
    if NEWS and (PROJECTS / f"{name}-news" / "index.html").exists():
        return f"{name}-news"
    if NEWS:
        print(f"LOOK: projects/{name}-news is missing, using the dark look", flush=True)
    return name


def run_limited(cmd, cwd, minutes):
    """Run a step; if it fails or hangs past the limit, stop it with everything it started, and raise."""
    p = subprocess.Popen(cmd, cwd=cwd, start_new_session=os.name == "posix")
    try:
        code = p.wait(minutes * 60)
    except subprocess.TimeoutExpired:
        os.killpg(p.pid, signal.SIGKILL) if os.name == "posix" else p.kill()
        p.wait()
        raise RuntimeError(f"{cmd[1]} took more than {minutes} minutes") from None
    if code:
        raise RuntimeError(f"{cmd[1]} stopped with code {code}")
