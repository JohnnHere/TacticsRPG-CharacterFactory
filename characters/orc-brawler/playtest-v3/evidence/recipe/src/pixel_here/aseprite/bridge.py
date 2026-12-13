"""Integração batch com Aseprite CLI (sem abrir GUI, sem disparar Steam).

Herdando as lições comprovadas do ecossistema TacticsRPG-CharacterFactory:
- Executa sempre com `--batch --noinapp`
- Janela oculta no Windows (`CREATE_NO_WINDOW`)
- Perfil isolado em `tmp/aseprite-batch-profile` via `ASEPRITE_USER_FOLDER`
- Leitura binária direta de cabeçalho `.aseprite` em Python puro (< 1 ms)
"""

from __future__ import annotations

import json
import os
import re
import struct
import subprocess
import tempfile
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Any

from PIL import Image

from pixel_here.paths import (
    ASEPRITE_BRIDGE_LUA,
    ASEPRITE_LOCAL_CONFIG_PATH,
    REPO_ROOT,
    TMP_DIR,
)


@dataclass(frozen=True)
class AsepriteStatus:
    available: bool
    executable: str | None = None
    version: str | None = None
    error: str | None = None

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


@dataclass(frozen=True)
class AsepriteHeader:
    width: int
    height: int
    frames: int
    color_depth: int
    durations_ms: list[int]


def _resolve_exe_candidate(path_value: str | Path) -> Path:
    resolved = Path(path_value).expanduser().resolve()
    if resolved.is_dir():
        exe_name = "Aseprite.exe" if os.name == "nt" else "aseprite"
        resolved = resolved / exe_name
    if not resolved.is_file():
        raise FileNotFoundError(f"Executável do Aseprite não encontrado em: {resolved}")
    return resolved


def find_aseprite(explicit: str | Path | None = None) -> Path:
    """Localiza o executável Aseprite via parâmetro explícito, ASEPRITE_PATH, config local ou Steam."""
    if explicit:
        return _resolve_exe_candidate(explicit)

    env_path = os.environ.get("ASEPRITE_PATH", "").strip()
    if env_path:
        return _resolve_exe_candidate(env_path)

    if ASEPRITE_LOCAL_CONFIG_PATH.is_file():
        data = json.loads(ASEPRITE_LOCAL_CONFIG_PATH.read_text(encoding="utf-8"))
        if data.get("executable"):
            return _resolve_exe_candidate(data["executable"])

    candidates: list[Path] = []
    if os.name == "nt":
        for root_var in ("ProgramFiles(x86)", "ProgramFiles"):
            root = os.environ.get(root_var)
            if root:
                candidates.append(Path(root) / "Aseprite" / "Aseprite.exe")
                candidates.append(
                    Path(root) / "Steam" / "steamapps" / "common" / "Aseprite" / "Aseprite.exe"
                )
        # Descobre bibliotecas Steam via registro (sem abrir o cliente Steam!)
        creationflags = getattr(subprocess, "CREATE_NO_WINDOW", 0)
        try:
            reg = subprocess.run(
                ["reg.exe", "query", r"HKCU\Software\Valve\Steam", "/v", "SteamPath"],
                capture_output=True,
                text=True,
                timeout=5,
                creationflags=creationflags,
                check=False,
            )
            match = re.search(r"SteamPath\s+REG_SZ\s+(.+)", reg.stdout or "", re.IGNORECASE)
            if match:
                steam_root = Path(match.group(1).strip())
                candidates.append(steam_root / "steamapps" / "common" / "Aseprite" / "Aseprite.exe")
                vdf = steam_root / "steamapps" / "libraryfolders.vdf"
                if vdf.is_file():
                    text = vdf.read_text(encoding="utf-8", errors="ignore")
                    for lib_match in re.finditer(r'"path"\s+"([^"]+)"', text):
                        lib_path = Path(lib_match.group(1).replace("\\\\", "\\"))
                        candidates.append(
                            lib_path / "steamapps" / "common" / "Aseprite" / "Aseprite.exe"
                        )
        except Exception:
            pass
    else:
        candidates.extend(
            [
                Path("/Applications/Aseprite.app/Contents/MacOS/aseprite"),
                Path.home() / ".steam/steam/steamapps/common/Aseprite/aseprite",
                Path("/usr/bin/aseprite"),
            ]
        )

    for directory in os.environ.get("PATH", "").split(os.pathsep):
        if directory:
            candidates.append(Path(directory) / ("Aseprite.exe" if os.name == "nt" else "aseprite"))

    for cand in candidates:
        if cand.is_file():
            return cand.resolve()

    raise FileNotFoundError(
        "Aseprite não encontrado. Configure via `pxh aseprite config <caminho>` ou variável ASEPRITE_PATH."
    )


def execute_aseprite(
    args: list[str],
    *,
    executable: Path | None = None,
    timeout: int = 120,
) -> subprocess.CompletedProcess[str]:
    """Executa Aseprite em modo batch silencioso isolado."""
    exe = executable or find_aseprite()
    batch_profile = TMP_DIR / "aseprite-batch-profile"
    batch_profile.mkdir(parents=True, exist_ok=True)

    env = os.environ.copy()
    env["ASEPRITE_USER_FOLDER"] = str(batch_profile)

    creationflags = getattr(subprocess, "CREATE_NO_WINDOW", 0) if os.name == "nt" else 0
    proc = subprocess.run(
        [str(exe), "--batch", "--noinapp", *args],
        cwd=str(REPO_ROOT),
        env=env,
        capture_output=True,
        text=True,
        timeout=timeout,
        creationflags=creationflags,
        check=False,
    )
    if proc.returncode != 0:
        msg = (proc.stderr or proc.stdout or f"exit {proc.returncode}").strip()
        raise RuntimeError(f"Aseprite CLI falhou (exit {proc.returncode}): {msg}")
    if re.search(r"Error:|Error creating directory", proc.stderr or "", re.IGNORECASE):
        raise RuntimeError(f"Aseprite reportou erro: {proc.stderr.strip()}")
    return proc


def check_aseprite(explicit: str | Path | None = None) -> AsepriteStatus:
    """Verifica disponibilidade e versão do Aseprite local."""
    try:
        exe = find_aseprite(explicit)
        res = execute_aseprite(["--version"], executable=exe, timeout=20)
        version = res.stdout.strip()
        if not re.search(r"Aseprite\s+1\.(?:[3-9]|\d{2,})\.", version):
            return AsepriteStatus(
                available=False,
                executable=str(exe),
                version=version,
                error=f"Versão incompatível ({version}); requer Aseprite >= 1.3.",
            )
        return AsepriteStatus(available=True, executable=str(exe), version=version)
    except Exception as exc:
        return AsepriteStatus(available=False, error=str(exc))


def configure_aseprite(input_path: str | Path) -> AsepriteStatus:
    """Valida e salva caminho do Aseprite em configs/aseprite.local.json."""
    status = check_aseprite(input_path)
    if not status.available:
        raise RuntimeError(status.error or "Aseprite inválido")
    ASEPRITE_LOCAL_CONFIG_PATH.parent.mkdir(parents=True, exist_ok=True)
    ASEPRITE_LOCAL_CONFIG_PATH.write_text(
        json.dumps(
            {"schema_version": 1, "executable": status.executable, "version": status.version},
            indent=2,
            ensure_ascii=False,
        )
        + "\n",
        encoding="utf-8",
    )
    return status


def inspect_aseprite_binary(file_path: str | Path) -> AsepriteHeader:
    """Lê dimensões, número de frames e durações reais direto do binário .aseprite (sem rodar exe)."""
    data = Path(file_path).read_bytes()
    if len(data) < 128:
        raise ValueError(f"Arquivo ASE truncado (< 128 bytes): {file_path}")
    file_size, magic, frame_count, width, height, color_depth = struct.unpack_from("<IHHHHH", data, 0)
    if magic != 0xA5E0:
        raise ValueError(f"Magic ASE inválido (0x{magic:04x}) em {file_path}")
    if file_size != len(data):
        raise ValueError(f"Tamanho declarado ({file_size}) diverge do arquivo ({len(data)}): {file_path}")

    default_speed = struct.unpack_from("<H", data, 16)[0] or 100
    durations: list[int] = []
    offset = 128
    for _ in range(frame_count):
        if offset + 16 > len(data):
            raise ValueError(f"Frame ASE truncado em {file_path}")
        frame_bytes, frame_magic, _old_chunks, frame_duration = struct.unpack_from("<IHHH", data, offset)
        if frame_magic != 0xF1FA or frame_bytes < 16 or offset + frame_bytes > len(data):
            raise ValueError(f"Cabeçalho de frame ASE inválido em {file_path}")
        durations.append(frame_duration if frame_duration > 0 else default_speed)
        offset += frame_bytes

    return AsepriteHeader(
        width=width,
        height=height,
        frames=frame_count,
        color_depth=color_depth,
        durations_ms=durations,
    )


def pack_to_aseprite(
    output_aseprite: str | Path,
    *,
    layers: list[dict[str, Any]],
    durations_ms: list[int] | None = None,
    default_duration_ms: int = 120,
    width: int | None = None,
    height: int | None = None,
    palette_gpl: str | Path | None = None,
    tags: list[dict[str, Any]] | None = None,
    pivot: tuple[int, int] | None = None,
) -> dict[str, Any]:
    """Empacota uma ou mais camadas de frames PNG em um `.aseprite` mestre editável.

    Cada item em `layers` segue: `{"name": "body", "frames": ["path0.png", "path1.png", ...]}`.
    """
    if not layers:
        raise ValueError("pack_to_aseprite requer ao menos uma camada em `layers`.")

    # Infere dimensões do primeiro PNG válido se width/height não informados
    if width is None or height is None:
        first_png: Path | None = None
        for layer in layers:
            for item in layer.get("frames", []):
                p = Path(item["path"] if isinstance(item, dict) else item)
                if p.is_file():
                    first_png = p
                    break
            if first_png:
                break
        if first_png is None:
            raise ValueError("Nenhum PNG válido encontrado para inferir width/height.")
        with Image.open(first_png) as img:
            width = width or img.width
            height = height or img.height

    out_path = Path(output_aseprite).resolve()
    out_path.parent.mkdir(parents=True, exist_ok=True)

    normalized_layers = []
    max_frames = 1
    for layer in layers:
        norm_frames = []
        for item in layer.get("frames", []):
            if not item:
                norm_frames.append("")
            elif isinstance(item, dict):
                norm_frames.append(
                    {
                        "path": str(Path(item["path"]).resolve()).replace("\\", "/"),
                        "x": int(item.get("x", 0)),
                        "y": int(item.get("y", 0)),
                    }
                )
            else:
                norm_frames.append(str(Path(item).resolve()).replace("\\", "/"))
        max_frames = max(max_frames, len(norm_frames))
        normalized_layers.append(
            {
                "name": str(layer.get("name", "layer")),
                "visible": bool(layer.get("visible", True)),
                "frames": norm_frames,
            }
        )

    TMP_DIR.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=str(TMP_DIR), prefix="ase_pack_") as td:
        job_json = Path(td) / "job.json"
        result_json = Path(td) / "result.json"
        payload: dict[str, Any] = {
            "command": "pack",
            "width": int(width),
            "height": int(height),
            "frame_count": max_frames,
            "default_duration_ms": int(default_duration_ms),
            "durations_ms": [int(d) for d in durations_ms] if durations_ms else [],
            "layers": normalized_layers,
            "output_aseprite": str(out_path).replace("\\", "/"),
            "result_json": str(result_json).replace("\\", "/"),
        }
        if palette_gpl:
            payload["palette_gpl"] = str(Path(palette_gpl).resolve()).replace("\\", "/")
        if tags:
            payload["tags"] = tags
        if pivot:
            payload["pivot"] = {"x": int(pivot[0]), "y": int(pivot[1])}

        job_json.write_text(json.dumps(payload, indent=2), encoding="utf-8")
        execute_aseprite(
            [
                "--script-param",
                f"job={str(job_json).replace(chr(92), '/')}",
                "--script",
                str(ASEPRITE_BRIDGE_LUA.resolve()),
            ]
        )
        if not result_json.is_file():
            raise RuntimeError("bridge.lua não gerou result.json após pack.")
        return json.loads(result_json.read_text(encoding="utf-8"))


def unpack_aseprite(
    input_aseprite: str | Path,
    output_dir: str | Path,
    *,
    export_layers: bool = False,
) -> dict[str, Any]:
    """Desempacota um arquivo `.aseprite` extraindo frames PNG, durações, tags, paleta e camadas."""
    src = Path(input_aseprite).resolve()
    if not src.is_file():
        raise FileNotFoundError(f"Arquivo Aseprite não encontrado: {src}")

    out_dir = Path(output_dir).resolve()
    frames_dir = out_dir / "frames"
    frames_dir.mkdir(parents=True, exist_ok=True)
    layers_dir = out_dir / "layers"
    if export_layers:
        layers_dir.mkdir(parents=True, exist_ok=True)
    result_json = out_dir / "metadata.json"

    TMP_DIR.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=str(TMP_DIR), prefix="ase_unpack_") as td:
        job_json = Path(td) / "job.json"
        payload = {
            "command": "unpack",
            "input_aseprite": str(src).replace("\\", "/"),
            "frames_dir": str(frames_dir).replace("\\", "/"),
            "layers_dir": str(layers_dir).replace("\\", "/") if export_layers else "",
            "export_layers": bool(export_layers),
            "result_json": str(result_json).replace("\\", "/"),
        }
        job_json.write_text(json.dumps(payload, indent=2), encoding="utf-8")
        execute_aseprite(
            [
                "--script-param",
                f"job={str(job_json).replace(chr(92), '/')}",
                "--script",
                str(ASEPRITE_BRIDGE_LUA.resolve()),
            ]
        )

    if not result_json.is_file():
        raise RuntimeError(f"bridge.lua não gerou metadata.json ao desempacotar {src}")
    return json.loads(result_json.read_text(encoding="utf-8"))


def export_spritesheet(
    input_aseprite: str | Path,
    output_png: str | Path,
    *,
    output_json: str | Path | None = None,
    sheet_type: str = "horizontal",
) -> dict[str, Any]:
    """Exporta spritesheet PNG + JSON Aseprite diretamente via CLI nativo."""
    src = Path(input_aseprite).resolve()
    out_png = Path(output_png).resolve()
    out_png.parent.mkdir(parents=True, exist_ok=True)
    out_data = Path(output_json).resolve() if output_json else out_png.with_suffix(".json")

    execute_aseprite(
        [
            str(src),
            "--sheet-type",
            sheet_type,
            "--sheet",
            str(out_png),
            "--data",
            str(out_data),
            "--format",
            "json-array",
            "--list-tags",
            "--list-layers",
        ]
    )
    return {
        "sheet_png": str(out_png),
        "sheet_json": str(out_data),
        "data": json.loads(out_data.read_text(encoding="utf-8")) if out_data.is_file() else {},
    }
