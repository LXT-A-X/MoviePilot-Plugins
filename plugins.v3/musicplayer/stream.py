"""
音频转码：调用宿主容器内 ffmpeg，把 APE/DSD/ALAC 等浏览器不支持的格式转成可播放格式。

策略：整曲转码到缓存文件，之后用 FileResponse 直出（完整支持 Range 与拖动）。
浏览器与 DLNA 投送共用本模块，产物分别落在 transcode/ 与 transcode/cast/。
"""
from __future__ import annotations

import hashlib
import os
import shutil
import subprocess
import threading
import time
from typing import Dict, List, Optional

try:
    from app.sdk.logging import logger
except Exception:  # pragma: no cover
    import logging

    logger = logging.getLogger(__name__)

_FFMPEG_CANDIDATES = ("ffmpeg", "/usr/local/bin/ffmpeg", "/usr/bin/ffmpeg", "ffmpeg.exe")

_locks: Dict[str, threading.Lock] = {}
_locks_guard = threading.Lock()


class _Gate:
    """可调容量的并发闸门。"""

    def __init__(self, capacity: int) -> None:
        self._capacity = max(1, int(capacity))
        self._active = 0
        self._cond = threading.Condition()

    def set_capacity(self, capacity: int) -> None:
        with self._cond:
            self._capacity = max(1, int(capacity))
            self._cond.notify_all()

    def acquire(self) -> None:
        with self._cond:
            while self._active >= self._capacity:
                self._cond.wait(0.5)
            self._active += 1

    def release(self) -> None:
        with self._cond:
            self._active = max(0, self._active - 1)
            self._cond.notify()

    def __enter__(self) -> "_Gate":
        self.acquire()
        return self

    def __exit__(self, *_args) -> None:
        self.release()


_browser_gate = _Gate(2)
_cast_gate = _Gate(1)

_procs: Dict[str, subprocess.Popen] = {}
_procs_guard = threading.Lock()


def set_browser_concurrency(capacity: int) -> None:
    _browser_gate.set_capacity(capacity)


def set_cast_concurrency(capacity: int) -> None:
    _cast_gate.set_capacity(capacity)


CODEC_TABLE: Dict[str, Dict[str, object]] = {
    "mp3": {
        "ext": ".mp3",
        "mime": "audio/mpeg",
        "args": [
            "-c:a", "libmp3lame", "-b:a", "{bitrate}k", "-ar", "44100", "-ac", "2",
            "-id3v2_version", "3", "-f", "mp3",
        ],
    },
    "aac": {
        "ext": ".m4a",
        "mime": "audio/mp4",
        "args": [
            "-c:a", "aac", "-b:a", "{bitrate}k", "-ar", "44100", "-ac", "2",
            "-movflags", "+faststart", "-f", "ipod",
        ],
    },
    "adts": {
        "ext": ".aac",
        "mime": "audio/aac",
        "args": [
            "-c:a", "aac", "-b:a", "{bitrate}k", "-ar", "44100", "-ac", "2",
            "-f", "adts",
        ],
    },
    "flac": {
        "ext": ".flac",
        "mime": "audio/flac",
        "args": ["-c:a", "flac", "-compression_level", "5", "-f", "flac"],
    },
    "wav": {
        "ext": ".wav",
        "mime": "audio/wav",
        "args": ["-c:a", "pcm_s16le", "-ar", "44100", "-ac", "2", "-f", "wav"],
    },
}


def codec_info(codec: str, bitrate: int = 320) -> Dict[str, object]:
    """返回指定编码的扩展名、MIME 与 DLNA protocolInfo。"""
    key = codec if codec in CODEC_TABLE else "flac"
    info = dict(CODEC_TABLE[key])
    if key == "aac":
        profile = "AAC_ISO_192" if int(bitrate) <= 192 else "AAC_ISO_320"
        info["protocol"] = f"http-get:*:audio/mp4:DLNA.ORG_PN={profile}"
    elif key == "adts":
        info["protocol"] = "http-get:*:audio/vnd.dlna.adts:DLNA.ORG_PN=AAC_ADTS"
    elif key == "mp3":
        info["protocol"] = "http-get:*:audio/mpeg:DLNA.ORG_PN=MP3"
    elif key == "wav":
        info["protocol"] = "http-get:*:audio/wav:DLNA.ORG_PN=LPCM"
    else:
        info["protocol"] = "http-get:*:audio/flac:*"
    return info


def resolve_ffmpeg(configured: str = "") -> str:
    """返回可执行的 ffmpeg 路径，未找到时返回空串。"""
    candidates = [configured] if configured else []
    candidates.extend(_FFMPEG_CANDIDATES)
    for candidate in candidates:
        if not candidate:
            continue
        if os.path.isfile(candidate):
            return candidate
        found = shutil.which(candidate)
        if found:
            return found
    return ""


def _cache_path(cache_dir: str, source: str, codec: str, bitrate: int, for_cast: bool = False) -> str:
    try:
        stat = os.stat(source)
        signature = f"{source}|{stat.st_mtime_ns}|{stat.st_size}|{codec}|{bitrate}"
    except OSError:
        signature = f"{source}|{codec}|{bitrate}"
    digest = hashlib.sha1(signature.encode("utf-8")).hexdigest()[:24]
    info = codec_info(codec, bitrate)
    folder = os.path.join(cache_dir, "transcode", "cast" if for_cast else "")
    os.makedirs(folder, exist_ok=True)
    return os.path.join(folder, f"{digest}{info['ext']}")


def transcode_cached(
    ffmpeg: str,
    source: str,
    cache_dir: str,
    codec: str = "flac",
    bitrate: int = 320,
    timeout: int = 300,
    for_cast: bool = False,
) -> Optional[str]:
    """转码并缓存；同一文件并发请求只执行一次。"""
    if not ffmpeg or not os.path.isfile(source):
        return None
    if codec not in CODEC_TABLE:
        return None
    target = _cache_path(cache_dir, source, codec, bitrate, for_cast)
    if os.path.isfile(target) and os.path.getsize(target) > 0:
        os.utime(target, None)
        return target

    gate = _cast_gate if for_cast else _browser_gate
    with gate:
        with _locks_guard:
            lock = _locks.setdefault(target, threading.Lock())
        with lock:
            if os.path.isfile(target) and os.path.getsize(target) > 0:
                os.utime(target, None)
                return target
            temp = f"{target}.part"
            info = codec_info(codec, bitrate)
            args = [part.format(bitrate=max(64, min(320, int(bitrate)))) for part in info["args"]]
            source_ext = os.path.splitext(source)[1].lower()
            # 裸 PCM 没有容器头，ffmpeg 需要显式输入参数；按最常见的 44.1kHz / 16bit / 立体声尝试
            input_args = ["-f", "s16le", "-ar", "44100", "-ac", "2"] if source_ext in (".pcm", ".raw") else []
            command = [
                ffmpeg, "-hide_banner", "-loglevel", "error", "-y",
                *input_args, "-i", source, "-map", "0:a:0", "-vn",
                *args, temp,
            ]
            started = time.time()
            proc: Optional[subprocess.Popen] = None
            try:
                proc = subprocess.Popen(
                    command,
                    stdout=subprocess.DEVNULL,
                    stderr=subprocess.PIPE,
                )
                with _procs_guard:
                    _procs[target] = proc
                _out, err = proc.communicate(timeout=max(30, int(timeout)))
                if proc.returncode != 0 or not os.path.isfile(temp) or os.path.getsize(temp) == 0:
                    message = (err or b"").decode("utf-8", "replace")[:300]
                    logger.warning(f"ffmpeg 转码失败（{os.path.basename(source)}）：{message}")
                    _safe_remove(temp)
                    return None
                os.replace(temp, target)
                logger.info(
                    f"转码完成：{os.path.basename(source)} → {os.path.basename(target)}，"
                    f"{os.path.getsize(target) / 1048576:.1f}MB，耗时 {time.time() - started:.1f}s"
                )
                return target
            except subprocess.TimeoutExpired:
                logger.warning(f"ffmpeg 转码超时：{os.path.basename(source)}")
                _terminate(proc)
                _safe_remove(temp)
                return None
            except Exception as err:
                logger.warning(f"ffmpeg 调用异常：{err}")
                _terminate(proc)
                _safe_remove(temp)
                return None
            finally:
                with _procs_guard:
                    _procs.pop(target, None)
                with _locks_guard:
                    _locks.pop(target, None)


def terminate_all(cache_dir: str = "") -> None:
    """停掉所有 ffmpeg 子进程，并清理残留 .part。"""
    with _procs_guard:
        procs = list(_procs.values())
        _procs.clear()
    for proc in procs:
        _terminate(proc)
    if not cache_dir:
        return
    for sub in ("transcode", os.path.join("transcode", "cast")):
        folder = os.path.join(cache_dir, sub)
        if not os.path.isdir(folder):
            continue
        for name in os.listdir(folder):
            if name.endswith(".part"):
                _safe_remove(os.path.join(folder, name))


def prune_cache(cache_dir: str, max_mb: int, subdir: str = "transcode") -> None:
    """按最近访问时间清理缓存，保持总量在上限内。"""
    folder = os.path.join(cache_dir, subdir)
    if not os.path.isdir(folder):
        return
    limit = max(64, int(max_mb)) * 1024 * 1024
    entries: List[tuple] = []
    total = 0
    try:
        for name in os.listdir(folder):
            path = os.path.join(folder, name)
            if not os.path.isfile(path):
                continue
            stat = os.stat(path)
            entries.append((stat.st_mtime, stat.st_size, path))
            total += stat.st_size
    except OSError:
        return
    if total <= limit:
        return
    entries.sort()
    for _, size, path in entries:
        if total <= limit * 0.85:
            break
        try:
            os.remove(path)
            total -= size
        except OSError:
            continue


def _terminate(proc: Optional[subprocess.Popen]) -> None:
    if proc is None:
        return
    try:
        if proc.poll() is None:
            proc.terminate()
            try:
                proc.wait(2)
            except subprocess.TimeoutExpired:
                proc.kill()
    except Exception:
        pass


def _safe_remove(path: str) -> None:
    try:
        if os.path.isfile(path):
            os.remove(path)
    except OSError:
        pass
