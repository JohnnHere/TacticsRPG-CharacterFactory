"""Ponte headless para Blender 4.2+ (sempre `--background --factory-startup`, janela oculta)."""

from __future__ import annotations

import json
import os
import re
import subprocess
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Any, Sequence

from pixel_here.paths import BLENDER_LOCAL_CONFIG_PATH, TMP_DIR, TOOLS_DIR


@dataclass(frozen=True)
class BlenderStatus:
    available: bool
    executable: str | None = None
    version: str | None = None
    error: str | None = None

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


def _resolve_blender_candidate(path_value: str | Path) -> Path:
    resolved = Path(path_value).expanduser().resolve()
    if resolved.is_dir():
        exe_name = "blender.exe" if os.name == "nt" else "blender"
        direct = resolved / exe_name
        if direct.is_file():
            return direct
        nested = sorted(resolved.glob(f"blender-*/{exe_name}"), reverse=True)
        if nested:
            return nested[0]
        raise FileNotFoundError(f"Executável do Blender não encontrado na pasta: {resolved}")
    if not resolved.is_file():
        raise FileNotFoundError(f"Executável do Blender não encontrado em: {resolved}")
    return resolved


def find_blender(explicit: str | Path | None = None) -> Path:
    """Localiza o executável Blender via parâmetro explícito, BLENDER_PATH, config local, tools/blender ou sistema."""
    if explicit:
        return _resolve_blender_candidate(explicit)

    env_path = os.environ.get("BLENDER_PATH", "").strip()
    if env_path:
        return _resolve_blender_candidate(env_path)

    if BLENDER_LOCAL_CONFIG_PATH.is_file():
        data = json.loads(BLENDER_LOCAL_CONFIG_PATH.read_text(encoding="utf-8"))
        if data.get("executable"):
            return _resolve_blender_candidate(data["executable"])

    exe_name = "blender.exe" if os.name == "nt" else "blender"
    candidates: list[Path] = []

    portable_root = TOOLS_DIR / "blender"
    if portable_root.is_dir():
        candidates.append(portable_root / exe_name)
        for sub in sorted(portable_root.glob("blender-*"), reverse=True):
            candidates.append(sub / exe_name)

    if os.name == "nt":
        for root_var in ("ProgramFiles", "ProgramFiles(x86)"):
            root = os.environ.get(root_var)
            if not root:
                continue
            bf = Path(root) / "Blender Foundation"
            if bf.is_dir():
                for sub in sorted(bf.glob("Blender*"), reverse=True):
                    candidates.append(sub / "blender.exe")
            candidates.append(Path(root) / "Steam" / "steamapps" / "common" / "Blender" / "blender.exe")
    else:
        candidates.extend(
            [
                Path("/Applications/Blender.app/Contents/MacOS/Blender"),
                Path("/usr/bin/blender"),
                Path("/usr/local/bin/blender"),
            ]
        )

    for directory in os.environ.get("PATH", "").split(os.pathsep):
        if directory:
            candidates.append(Path(directory) / exe_name)

    for candidate in candidates:
        try:
            if candidate.is_file():
                return candidate.resolve()
        except OSError:
            continue

    raise FileNotFoundError(
        "Blender não encontrado. Instale a versão portátil em tools/blender/, "
        "defina BLENDER_PATH ou configure configs/blender.local.json."
    )


def _headless_env() -> dict[str, str]:
    env = os.environ.copy()
    profile_dir = (TMP_DIR / "blender-headless-profile").resolve()
    profile_dir.mkdir(parents=True, exist_ok=True)
    env["BLENDER_USER_CONFIG"] = str(profile_dir / "config")
    env["BLENDER_USER_DATAFILES"] = str(profile_dir / "datafiles")
    env["PYTHONNOUSERSITE"] = "1"
    return env


def execute_blender(
    args: Sequence[str],
    *,
    explicit: str | Path | None = None,
    timeout_sec: int = 300,
    check: bool = True,
) -> subprocess.CompletedProcess[str]:
    """Executa o Blender estritamente em modo headless (`--background --factory-startup`, sem janela)."""
    exe = find_blender(explicit)
    cmd = [str(exe), "--background", "--factory-startup", *[str(a) for a in args]]
    creationflags = getattr(subprocess, "CREATE_NO_WINDOW", 0) if os.name == "nt" else 0

    proc = subprocess.run(
        cmd,
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        timeout=timeout_sec,
        creationflags=creationflags,
        env=_headless_env(),
        check=False,
    )
    if check and proc.returncode != 0:
        tail = "\n".join((proc.stdout + "\n" + proc.stderr).splitlines()[-40:])
        raise RuntimeError(f"Blender falhou (exit {proc.returncode}):\n{tail}")
    return proc


def check_blender(explicit: str | Path | None = None) -> BlenderStatus:
    """Valida a disponibilidade do Blender em modo headless."""
    try:
        exe = find_blender(explicit)
        proc = execute_blender(["--version"], explicit=exe, timeout_sec=30, check=True)
        match = re.search(r"Blender\s+([0-9]+\.[0-9]+(?:\.[0-9]+)?)", proc.stdout or "")
        version = match.group(1) if match else (proc.stdout.strip().splitlines()[0] if proc.stdout else "unknown")
        return BlenderStatus(available=True, executable=str(exe), version=version)
    except Exception as exc:
        return BlenderStatus(available=False, error=str(exc))


def run_blender_script(
    script_path: str | Path,
    script_args: Sequence[str] | None = None,
    *,
    explicit: str | Path | None = None,
    timeout_sec: int = 600,
) -> subprocess.CompletedProcess[str]:
    """Roda um script Python dentro do Blender headless passando argumentos após `--`."""
    script = Path(script_path).resolve()
    if not script.is_file():
        raise FileNotFoundError(f"Script Blender não encontrado: {script}")
    cli_args: list[str] = ["--python-exit-code", "1", "--python", str(script)]
    if script_args:
        cli_args.append("--")
        cli_args.extend(str(a) for a in script_args)
    return execute_blender(cli_args, explicit=explicit, timeout_sec=timeout_sec, check=True)
