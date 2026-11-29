"""
MoviePilot V3 插件：音乐播放器（MusicPlayer）。

能力：
- 本地文件夹音乐库；
- 内嵌标签/封面/歌词解析，外挂封面与 .lrc，在线补图补词；
- 浏览器直出与 ffmpeg 转码（APE/DSD/ALAC 等）；
- 侧栏全页与插件页弹窗双入口。
"""
from __future__ import annotations

import base64
import hashlib
import hmac
import ipaddress
import json
import math
import os
import random
import re
import threading
import time
import uuid
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import quote, urlparse

import requests
from fastapi import Request
from fastapi.responses import FileResponse, JSONResponse, Response, StreamingResponse

try:
    from app.sdk.config import settings
except Exception:  # pragma: no cover
    settings = None

from app.sdk.logging import logger
from app.sdk.plugin import _PluginBase

from . import cast as cast_module
from . import config as config_module
from . import covers, lyrics as lyrics_module, metadata
from . import netease as netease_module
from . import stream as stream_module
from .cast_session import CastSession
from .db import MusicDB
from .pretranscode import PreTranscoder

__all__ = ["MusicPlayer"]


def _resolve_data_dir() -> str:
    """插件数据目录：宿主 CONFIG_PATH/plugins/musicplayer。"""
    try:
        base = getattr(settings, "CONFIG_PATH", None) if settings is not None else None
        if base:
            return os.path.join(str(base), "plugins", "musicplayer")
    except Exception:
        pass
    return os.path.join("config", "plugins", "musicplayer")


class MusicPlayer(_PluginBase):
    """音乐播放器插件。"""

    plugin_name = "音乐播放器"
    plugin_desc = (
        "本地文件夹音乐库 + 网易云在线：内嵌标签/封面/歌词、外挂 .lrc 与在线补全，"
        "浏览器直出与 ffmpeg 转码（APE/DSD/ALAC），支持 DLNA 自动发现与投送、"
        "App 原生播放与通知栏/胶囊播控，侧栏全页与插件页弹窗双入口。"
    )
    plugin_icon = "https://raw.githubusercontent.com/LXT-A-X/MoviePilot-Plugins/main/icons/musicplayer.png"
    plugin_version = "0.9.104"
    plugin_author = "LXT-A-X"
    plugin_config_prefix = "musicplayer_"
    plugin_order = 120
    auth_level = 1

    def __init__(self, *args: Any, **kwargs: Any) -> None:
        super().__init__()
        self._config: Dict[str, Any] = dict(config_module.DEFAULT_CONFIG)
        self._enabled = False
        self._data_dir = ""
        self._db: Optional[MusicDB] = None
        self._netease: Optional[netease_module.NeteaseClient] = None
        self._secret = b""
        self._scan_lock = threading.Lock()
        self._stop_event = threading.Event()
        self._worker: Optional[threading.Thread] = None
        # 在线刮削艺人头像时限制并发，避免外部接口限流
        self._artist_scrape_gate = threading.BoundedSemaphore(3)
        # 外网整体不可用时熔断 10 分钟，避免整页头像请求长时间挂起
        self._artist_scrape_fail_count = 0
        self._artist_scrape_fail_at = 0.0
        # ---- DLNA 投送 ----
        self._cast_devices: Dict[str, Dict[str, Any]] = {}
        self._cast_lock = threading.Lock()
        self._cast_scanning = False
        self._cast_last_scan = 0.0
        self._cast_discovery_worker: Optional[threading.Thread] = None
        self._cast_discovery_stop = threading.Event()
        self._cast_session: Optional[CastSession] = None
        self._pretranscoder: Optional[PreTranscoder] = None
        self._api_base = ""
        self._cast_status: Dict[str, Any] = {"scanning": False, "found": 0, "duration_ms": 0}
        self._cast_keep_paths: set = set()
        # 投送队列里的在线曲目（网易云）不在本地库，单独缓存元数据供切歌/恢复使用
        self._cast_track_cache: Dict[str, Dict[str, Any]] = {}
        # 设备支持的音频格式缓存：udn -> (时间戳, 能力信息)，避免每首歌都发 SOAP 查询
        self._cast_caps_cache: Dict[str, Tuple[float, Dict[str, Any]]] = {}
        # 投送命令串行锁：Play/Pause/Stop/Seek/切歌/重投不要互相穿插
        self._cast_cmd_lock = threading.RLock()
        self._scan_status: Dict[str, Any] = {
            "running": False,
            "phase": "",
            "current": "",
            "files": 0,
            "tracks": 0,
            "message": "",
            "started_at": 0.0,
            "finished_at": 0.0,
        }

    # ------------------------------------------------------------------ 生命周期
    def init_plugin(self, config: Optional[Dict[str, Any]] = None) -> None:
        self._release_runtime()
        raw_config = dict(config) if isinstance(config, dict) else None
        if (
            raw_config is not None
            and "cast_lyrics_offset_ms" not in raw_config
            and raw_config.get("lyrics_offset_ms")
        ):
            # 0.9.30 起歌词同步区分网页/投送：旧值是在投送时调出来的，迁到投送偏移，网页回到默认
            raw_config["cast_lyrics_offset_ms"] = raw_config.get("lyrics_offset_ms")
            raw_config["lyrics_offset_ms"] = 0
        self._config = config_module.normalize(raw_config)
        self._enabled = bool(self._config.get("enabled"))
        self._data_dir = _resolve_data_dir()
        os.makedirs(self._data_dir, exist_ok=True)
        self._db = MusicDB(os.path.join(self._data_dir, "music.db"))
        self._netease = netease_module.NeteaseClient(self._db)
        self._secret = self._load_secret()
        try:
            self._api_base = str(self._db.get_kv("cast_api_base") or "")
            # 0.3.0 可能已经存过 IP 访问地址，迁移为局域网媒体基址
            host = urlparse(self._api_base).hostname or ""
            ipaddress.ip_address(host)
            if self._api_base:
                self._db.set_kv("cast_lan_base", self._api_base)
        except Exception:
            self._api_base = self._api_base if isinstance(self._api_base, str) else ""
        try:
            raw = self._db.get_kv("cast_devices")
            cached = json.loads(raw) if isinstance(raw, str) else raw
            if isinstance(cached, list):
                self._cast_devices = {}
                for item in cached:
                    if not isinstance(item, dict):
                        continue
                    item = dict(item)
                    item["online"] = False
                    self._cast_devices[str(item.get("udn") or item.get("location"))] = item
        except Exception:
            self._cast_devices = {}
        try:
            raw = self._db.get_kv("cast_tracks")
            cached = json.loads(raw) if isinstance(raw, str) else raw
            if isinstance(cached, dict):
                self._cast_track_cache = {
                    str(key): dict(value) for key, value in cached.items() if isinstance(value, dict)
                }
            else:
                self._cast_track_cache = {}
        except Exception:
            self._cast_track_cache = {}
        stream_module.set_browser_concurrency(int(self._config.get("max_transcodes") or 2))
        stream_module.set_cast_concurrency(int(self._config.get("cast_max_transcodes") or 1))
        try:
            stream_module.prune_cache(self._data_dir, int(self._config.get("cache_max_mb") or 2048))
        except Exception:
            pass
        if not self._enabled:
            self._purge_all()
            logger.info("音乐播放器已停用，投送会话与投放缓存已清理")
            return
        self._start_worker()
        self._start_cast_runtime()
        try:
            schema = int(self._db.get_kv("schema_version", 0) or 0)
            needs_scan = schema < 6
            if needs_scan:
                self._db.reset_local()
                logger.info("音乐库归组规则已升级，已清空本地索引，准备重新扫描")
            if schema < 7:
                removed = self._db.purge_non_local()
                self._db.rebuild_albums()
                if removed:
                    logger.info(f"已移除 Emby 支持，清理非本地曲目 {removed} 首")
            if schema < 8:
                # 旧曲目的 channels 为 -1，扫描时只补读这些行
                self._db.set_kv("schema_version", 8)
                needs_scan = True
                logger.info("曲目声道信息待补全，准备增量扫描")
            if needs_scan and (self._config.get("local_dirs") or []):
                threading.Thread(
                    target=self._scan_all, args=("schema-upgrade",),
                    name="MusicPlayer-Rescan", daemon=True,
                ).start()
        except Exception as err:
            logger.debug(f"索引升级检查失败：{err}")
        logger.info(
            f"音乐播放器初始化：enabled={self._enabled}，"
            f"本地目录={len(self._config.get('local_dirs') or [])}"
        )

    def get_state(self) -> bool:
        return self._enabled

    def _release_runtime(self) -> None:
        """只停线程与 ffmpeg，不清投送会话、不删已完成产物。可重复调用。"""
        self._stop_worker()
        self._stop_cast_runtime()
        try:
            stream_module.terminate_all(self._data_dir)
        except Exception:
            pass

    def _purge_all(self) -> None:
        """唯一允许全量清理的路径：enabled=False。"""
        cast_dir = os.path.join(self._data_dir, "transcode", "cast")
        try:
            if os.path.isdir(cast_dir):
                for name in os.listdir(cast_dir):
                    path = os.path.join(cast_dir, name)
                    if os.path.isfile(path):
                        os.remove(path)
        except OSError as err:
            logger.debug(f"清理投送缓存失败：{err}")
        try:
            if self._db:
                self._db.set_kv("cast_session", "")
                self._db.set_kv("cast_devices", "")
                self._db.set_kv("cast_tracks", "")
        except Exception:
            pass
        self._cast_session = None
        self._pretranscoder = None
        self._cast_devices = {}
        self._cast_track_cache = {}
        self._cast_keep_paths.clear()

    def stop_service(self) -> None:
        self._release_runtime()
        self._enabled = False
        logger.info("音乐播放器已停止")

    # ------------------------------------------------------------------ 投送运行时
    def _start_cast_runtime(self) -> None:
        if not self._config.get("cast_enabled"):
            return
        if self._cast_session is None:
            self._cast_session = CastSession(self)
        self._cast_session.start()
        if self._pretranscoder is None:
            self._pretranscoder = PreTranscoder(self)
        self._pretranscoder.start()
        if self._config.get("cast_discovery_enabled"):
            self._cast_discovery_stop = threading.Event()
            self._cast_discovery_worker = threading.Thread(
                target=self._cast_discovery_loop, name="MusicPlayer-CastDiscovery", daemon=True
            )
            self._cast_discovery_worker.start()

    def _stop_cast_runtime(self) -> None:
        self._cast_discovery_stop.set()
        worker = self._cast_discovery_worker
        self._cast_discovery_worker = None
        if worker and worker.is_alive():
            worker.join(timeout=2)
        if self._cast_session:
            self._cast_session.stop()
        if self._pretranscoder:
            self._pretranscoder.stop()

    def _cast_discovery_loop(self) -> None:
        # 首次稍等，让 API 请求先建立 _api_base
        if self._cast_discovery_stop.wait(8):
            return
        while not self._cast_discovery_stop.is_set():
            try:
                if self._config.get("cast_enabled") and self._enabled:
                    interval = int(self._config.get("cast_discovery_interval") or 120)
                    if time.time() - self._cast_last_scan >= interval:
                        self._scan_cast_devices(manual=False)
            except Exception as err:
                logger.debug(f"投送设备定时发现失败：{err}")
            if self._cast_discovery_stop.wait(10):
                break

    def _scan_cast_devices(self, manual: bool = False) -> Dict[str, Any]:
        if self._cast_scanning:
            return {"scanning": True, "found": len(self._cast_devices),
                    "duration_ms": self._cast_status.get("duration_ms", 0),
                    "devices": list(self._cast_devices.values())}
        self._cast_scanning = True
        self._cast_status.update(scanning=True)
        started = time.time()
        subnet = str(self._config.get("cast_scan_subnet") or "")
        if not subnet:
            subnet = _subnet_from_base(self._api_base)
        try:
            devices = cast_module.discover(
                timeout=6.0,
                subnet=subnet,
                scan_lan=bool(self._config.get("cast_scan_lan")),
                http_probe=bool(manual and self._config.get("cast_scan_http")),
            )
            merged: Dict[str, Dict[str, Any]] = {}
            for item in devices:
                info = dict(item)
                info["online"] = True
                merged[str(info.get("udn") or info.get("location"))] = info
            # 保留上次发现的设备；SSDP 没回应时按 LOCATION 重新拉描述
            for key, old in list(self._cast_devices.items()):
                if key in merged:
                    continue
                refreshed = cast_module.refresh_device(str(old.get("location") or ""))
                if refreshed:
                    refreshed = dict(refreshed)
                    refreshed["online"] = True
                    merged[key] = refreshed
                else:
                    stale = dict(old)
                    stale["online"] = False
                    merged[key] = stale
            with self._cast_lock:
                self._cast_devices = merged
                self._cast_last_scan = time.time()
                self._db.set_kv("cast_devices", json.dumps(list(merged.values()), ensure_ascii=False)) if self._db else None
            if manual:
                summary = "、".join(
                    f"{item.get('name') or item.get('udn')}[{'在线' if item.get('online') else '离线'}]"
                    for item in merged.values()
                )
                logger.info(f"投送设备扫描：{len(merged)} 台（{summary}）")
            self._cast_status.update(
                scanning=False,
                found=len(merged),
                duration_ms=int((time.time() - started) * 1000),
            )
            return {"scanning": False, "found": len(merged),
                    "duration_ms": self._cast_status["duration_ms"],
                    "devices": list(merged.values())}
        finally:
            self._cast_scanning = False
            self._cast_status.update(scanning=False)

    def _find_cast_device(self, udn: str) -> Optional[Dict[str, Any]]:
        if not udn:
            return None
        with self._cast_lock:
            device = self._cast_devices.get(udn)
            if device:
                return dict(device)
        for item in self._cast_devices.values():
            if udn in str(item.get("udn")) or udn == str(item.get("location")):
                return dict(item)
        return None

    # ------------------------------------------------------------------ 投送 API
    def _ensure_api_base(self, request: Request) -> str:
        base = cast_module.api_base_from_request(
            request, str(self._config.get("cast_api_base_override") or "")
        )
        if base:
            if base != self._api_base and self._db:
                try:
                    self._db.set_kv("cast_api_base", base)
                except Exception:
                    pass
            self._api_base = base
            try:
                host = urlparse(base).hostname or ""
                ipaddress.ip_address(host)
                if self._db:
                    self._db.set_kv("cast_lan_base", base)
            except ValueError:
                pass
            except Exception:
                pass
        return self._api_base

    def _cast_media_base(self) -> str:
        """设备拉流用的基址：优先高级覆盖，其次最近一次 IP 访问的地址。"""
        override = str(self._config.get("cast_api_base_override") or "").rstrip("/")
        if override:
            return override
        base = self._api_base
        if not base:
            return ""
        try:
            host = urlparse(base).hostname or ""
            ipaddress.ip_address(host)
            return base
        except ValueError:
            pass
        except Exception:
            pass
        # 当前是域名访问：设备通常解析不到或走公网，优先用上次 IP 访问缓存的局域网基址
        try:
            lan = str(self._db.get_kv("cast_lan_base") or "") if self._db else ""
        except Exception:
            lan = ""
        return lan.rstrip("/") or base

    def api_cast_devices(self, request: Request) -> Dict[str, Any]:
        self._ensure_api_base(request)
        if not self._cast_devices or all(not item.get("online", True) for item in self._cast_devices.values()):
            self._scan_cast_devices(manual=True)
        return self._ok(
            {
                "devices": list(self._cast_devices.values()),
                "scanning": self._cast_scanning,
                "api_base": self._api_base,
                "enabled": bool(self._config.get("cast_enabled")),
            }
        )

    async def api_cast_refresh(self, request: Request) -> Dict[str, Any]:
        self._ensure_api_base(request)
        try:
            body = await request.json()
        except Exception:
            body = {}
        subnet = ""
        if isinstance(body, dict):
            subnet = str(body.get("subnet") or "").strip()
        if subnet:
            # 浏览器传上来的是线索，不写回配置
            self._config["cast_scan_subnet"] = config_module._normalize_scan_subnet(subnet)
        result = self._scan_cast_devices(manual=True)
        return self._ok(result)

    def api_cast_state(self, request: Request) -> Dict[str, Any]:
        self._ensure_api_base(request)
        session = self._cast_session.snapshot() if self._cast_session else {}
        if session.get("output") == "device" and self._cast_session:
            device = self._find_cast_device(str(session.get("device_udn") or ""))
            if device:
                try:
                    volume = cast_module.get_volume(device)
                    if volume is not None:
                        self._cast_session.state["device_volume"] = volume
                        self._cast_session.save()
                        session["device_volume"] = volume
                except Exception:
                    pass
        track = None
        track_id = self._session_track_id(session)
        track = self._cast_track(track_id)
        tracks = []
        for item_id in (session.get("queue") or []):
            row = self._cast_track(str(item_id))
            if row:
                tracks.append(self._cast_track_payload(row, str(item_id)))
        # 只有真正在投送且播放/暂停中才返回曲目，防止前端用旧会话队列恢复已清空的播放
        transport = str(session.get("transport_state") or "").upper()
        session_active = session.get("output") == "device" and transport in (
            "PLAYING", "PAUSED_PLAYBACK", "PAUSED", "TRANSITIONING"
        )
        if not session_active:
            track = None
            tracks = []
        else:
            # 返回外推后的当前位置，前端一进来进度/歌词就不会落后
            session["position_sec"] = self._extrapolated_position(session)
        return self._ok(
            {
                "cast_enabled": bool(self._config.get("cast_enabled")),
                "session": session,
                "track": self._cast_track_payload(track, track_id) if track else None,
                "tracks": tracks,
                "devices": list(self._cast_devices.values()),
                "api_base": self._api_base,
                "media_base": self._cast_media_base(),
            }
        )

    def api_cast_capabilities(self, request: Request) -> Dict[str, Any]:
        """读取 DLNA 设备上报的音频格式，并给出当前曲目的直出/转码判断。"""
        self._ensure_api_base(request)
        udn = str(request.query_params.get("udn") or "")
        device = self._find_cast_device(udn)
        if not device:
            return self._err("设备不存在", 404)
        sink = cast_module.get_protocol_info(device)
        caps = cast_module.parse_protocol_info(sink)
        payload: Dict[str, Any] = {
            "device": {
                key: device.get(key)
                for key in ("udn", "name", "model", "manufacturer", "location", "online")
            },
            "sink": sink,
            "formats": caps["formats"],
            "wildcard": caps["wildcard"],
            "decision": None,
        }
        track_id = str(request.query_params.get("track_id") or "")
        track = self._db.get_track(track_id) if track_id and self._db else None
        if track:
            bitrate = int(self._config.get("cast_bitrate") or 320)
            decision = cast_module.choose_playback(
                device, track, str(self._config.get("cast_codec") or "auto"), bitrate, sink=sink
            )
            direct = decision.get("mode") == "direct"
            source_codec = str(track.get("codec") or "").upper()
            target_codec = str(decision.get("codec") or "").upper()
            payload["decision"] = {
                **decision,
                "source_codec": source_codec.lower(),
                "bitrate": 0 if direct else bitrate,
                "label": f"直出 · {source_codec}" if direct and source_codec
                else ("直出" if direct else f"转码 · {target_codec} {bitrate}kbps"),
            }
        return self._ok(payload)

    async def api_cast_output(self, request: Request) -> Dict[str, Any]:
        self._ensure_api_base(request)
        try:
            body = await request.json()
        except Exception:
            return self._err("无效的请求")
        target = str(body.get("target") or "web")
        clear = bool(body.get("clear"))
        if target != "device":
            if self._cast_session:
                device = self._find_cast_device(str(self._cast_session.state.get("device_udn") or ""))
                if device:
                    cast_module.stop(device)
                self._cast_session.set_output("web", clear=clear)
            return self._ok({"output": "web"})
        udn = str(body.get("device_udn") or "")
        device = self._find_cast_device(udn)
        if not device and self._config.get("cast_enabled"):
            self._scan_cast_devices(manual=True)
            device = self._find_cast_device(udn)
        if not device:
            return self._err("未找到投送设备，请刷新设备列表")
        if self._cast_session is None:
            self._cast_session = CastSession(self)
        self._cache_cast_tracks(body.get("tracks"))
        self._cast_session.set_output("device", device)
        track_id = str(body.get("track_id") or "") or (
            self._cast_session.current_track_id() if self._cast_session else ""
        )
        position = float(body.get("position") or 0)
        if track_id:
            result = self._cast_play_track(track_id, device, position)
            if not result.get("success"):
                return self._err(result.get("message") or "投送失败")
        device_volume = None
        if self._cast_session:
            try:
                device_volume = cast_module.get_volume(device)
                if device_volume is not None:
                    self._cast_session.state["device_volume"] = device_volume
                    self._cast_session.save()
            except Exception:
                device_volume = self._cast_session.state.get("device_volume")
        return self._ok(
            {
                "output": "device",
                "device": device,
                "session": self._cast_session.snapshot() if self._cast_session else {},
                "device_volume": device_volume,
            }
        )

    async def api_cast_queue(self, request: Request) -> Dict[str, Any]:
        try:
            body = await request.json()
        except Exception:
            return self._err("无效的请求")
        if self._cast_session is None:
            self._cast_session = CastSession(self)
        queue = [str(item) for item in (body.get("queue") or [])]
        # 前端顺带上报完整曲目信息，在线歌曲（网易云）不在本地库，靠这份缓存投送与切歌
        self._cache_cast_tracks(body.get("tracks"))
        self._cast_session.set_queue(queue, int(body.get("index") or 0), int(body.get("shuffle_seed") or 0))
        self._schedule_cast_prefetch()
        return self._ok(self._cast_session.snapshot())

    async def api_cast_play(self, request: Request) -> Dict[str, Any]:
        self._ensure_api_base(request)
        try:
            body = await request.json()
        except Exception:
            return self._err("无效的请求")
        track_id = str(body.get("track_id") or "")
        if not track_id:
            return self._err("缺少 track_id")
        udn = str(body.get("device_udn") or "")
        device = self._find_cast_device(udn)
        if not device:
            return self._err("未找到投送设备")
        position = float(body.get("position") or 0)
        result = self._cast_play_track(track_id, device, position)
        if not result.get("success"):
            return self._err(result.get("message") or "投送失败")
        return self._ok(result)

    async def api_cast_control(self, request: Request) -> Dict[str, Any]:
        try:
            body = await request.json()
        except Exception:
            return self._err("无效的请求")
        action = str(body.get("action") or "")
        session = self._cast_session
        if session is None:
            return self._err("投送会话未初始化")
        device = self._find_cast_device(str(session.state.get("device_udn") or ""))
        if not device:
            return self._err("投送设备不在线")
        logger.debug(
            f"投送控制 action={action} udn={device.get('udn') or ''} "
            f"queue={len(session.state.get('queue') or [])} index={session.state.get('index')} "
            f"current={session.current_track_id()} loaded={session.state.get('device_track_id')}"
        )
        with self._cast_cmd_lock:
            if action == "play":
                result = self._cast_play_command(session, device)
                if not result.get("success"):
                    logger.debug(f"投送继续播放失败：{result.get('message')}")
                    return self._err(result.get("message") or "继续播放失败")
            elif action == "pause":
                result = self._cast_pause_command(session, device)
                if not result.get("success"):
                    logger.debug(f"投送暂停失败：{result.get('message')}")
                    return self._err(result.get("message") or "暂停失败")
            elif action == "stop":
                res = cast_module.stop(device)
                if not res.get("ok"):
                    return self._err(f"停止失败：{res.get('error')}")
                session.update_position(0, float(session.state.get("duration_sec") or 0), "STOPPED")
                session.state["resume_position"] = 0
                session.state["resume_token"] = ""
                session.state["seek_token"] = ""
                session.state["seek_target"] = 0
                session.state["end_watch_token"] = ""
                session.save()
            elif action == "seek":
                seconds = self._safe_seconds(body.get("value"), session.state.get("duration_sec"))
                res = cast_module.seek(device, seconds)
                if not res.get("ok"):
                    return self._err(f"跳转失败：{res.get('error')}")
                session.update_position(seconds, float(session.state.get("duration_sec") or 0), "PLAYING")
                session.state["resume_position"] = seconds
                session.state["resume_token"] = ""
                session.state["seek_token"] = ""
                session.state["seek_target"] = 0
                # 跳转后位置变了，旧结尾监听作废；再次临近结尾时会自动重启
                session.state["end_watch_token"] = ""
                session.save()
            elif action == "volume":
                level = int(body.get("value") or 0)
                cast_module.set_volume(device, level)
                session.state["device_volume"] = max(0, min(100, level))
                session.save()
            elif action == "mode":
                mode = str(body.get("value") or "list")
                if mode in ("list", "single", "shuffle"):
                    session.state["play_mode"] = mode
                    session.save()
            elif action in ("next", "prev"):
                session.state["resume_token"] = ""
                session.state["seek_token"] = ""
                session.state["seek_target"] = 0
                session.state["end_watch_token"] = ""
                session.save()
                if not self._cast_step(1 if action == "next" else -1):
                    return self._err("切歌失败，设备未响应，请重试")
            else:
                return self._err("不支持的操作")
        return self._ok(session.snapshot())

    @staticmethod
    def _safe_seconds(value: Any, duration: Any = 0) -> float:
        """把位置/时长换算成有限、非负且不超过总时长的秒数。"""
        try:
            seconds = float(value)
        except (TypeError, ValueError):
            return 0.0
        if not math.isfinite(seconds) or seconds < 0:
            return 0.0
        try:
            total = float(duration or 0)
        except (TypeError, ValueError):
            total = 0.0
        if math.isfinite(total) and total > 0:
            seconds = min(seconds, total)
        return seconds

    def _cast_play_command(self, session: CastSession, device: Dict[str, Any]) -> Dict[str, Any]:
        """继续播放：暂停后设备常常丢掉 HTTP 流，直接按暂停位置重投最可靠。"""
        want = session.current_track_id()
        loaded = str(session.state.get("device_track_id") or "")
        duration = session.state.get("duration_sec")
        position = self._safe_seconds(session.state.get("position_sec"), duration)
        if position < 1:
            position = self._safe_seconds(session.state.get("resume_position"), duration)
        if not want:
            return {"success": False, "message": "没有可继续播放的曲目"}
        total = self._safe_seconds(duration, 0)
        if total > 0 and position >= total - 2:
            # 已经停在结尾：从头重播，避免一播放就结束
            position = 0
        transport = str(session.state.get("transport_state") or "").upper()
        if transport != "PLAYING" or loaded != want:
            # 部分音箱暂停后再 Play 会丢流：进度走几秒又跳回开头、没有声音。
            # 直接 Stop + 重设媒体 + Play，再跳到暂停位置（和手动切歌同一条路径）。
            try:
                cast_module.stop(device, timeout=2.0)
                time.sleep(0.2)
            except Exception:
                pass
            result = self._cast_play_track(want, device, position)
            if not result.get("success"):
                return result
            return {"success": True}
        res = cast_module.play(device, timeout=2.0)
        if not res.get("ok"):
            # 设备不认 Play 时同样走重投，不伪造播放状态
            result = self._cast_play_track(want, device, position)
            if not result.get("success"):
                return result
            return {"success": True}
        token = uuid.uuid4().hex
        session.state["resume_token"] = token
        session.state["resume_position"] = 0
        session.state["last_error"] = ""
        session.save()
        # 设备常有几秒忙态，后续确认与重试放到后台，接口立即返回
        threading.Thread(
            target=self._resume_cast_worker, args=(device, position, token, want),
            name="MusicPlayer-CastResume", daemon=True,
        ).start()
        return {"success": True}

    def _cast_pause_command(self, session: CastSession, device: Dict[str, Any]) -> Dict[str, Any]:
        """暂停：确认设备真的暂停，位置无效时保留上一次有效值。"""
        duration = session.state.get("duration_sec")
        prev_pos = self._safe_seconds(session.state.get("position_sec"), duration)
        prev_resume = self._safe_seconds(session.state.get("resume_position"), duration)
        pos_info = cast_module.get_position_info(device)
        position = self._safe_seconds(cast_module.position_seconds(pos_info), duration)
        device_duration = self._safe_seconds(cast_module.duration_seconds(pos_info), 0)
        if device_duration > 0:
            duration = device_duration
        res = cast_module.pause(device)
        if not res.get("ok"):
            return {"success": False, "message": f"暂停失败：{res.get('error')}"}
        time.sleep(0.2)
        info = cast_module.get_transport_info(device, timeout=2.5)
        state = str(info.get("CurrentTransportState") or "").upper() if info.get("ok") else ""
        if info.get("ok") and state == "PLAYING":
            return {"success": False, "message": "设备未接受暂停"}
        if position <= 0 and prev_pos > 0:
            position = prev_pos
        if position <= 0 and prev_resume > 0:
            position = prev_resume
        session.update_position(position, float(duration or 0), "PAUSED_PLAYBACK")
        session.state["resume_position"] = position
        session.state["resume_token"] = ""
        session.state["seek_token"] = ""
        session.state["seek_target"] = 0
        session.state["end_watch_token"] = ""
        session.save()
        return {"success": True}

    def api_cast_status(self, request: Request) -> Dict[str, Any]:
        session = self._cast_session.snapshot() if self._cast_session else {}
        if session.get("output") == "device" and self._cast_session:
            device = self._find_cast_device(str(session.get("device_udn") or ""))
            if device:
                # 位置样本超过 2 秒就同步问一次设备，避免歌词/进度滞后 4~5 秒
                sampled = float(session.get("position_sampled_at") or 0)
                transport = str(session.get("transport_state") or "").upper()
                if transport in (
                    "PLAYING", "TRANSITIONING", "PAUSED_PLAYBACK", "PAUSED"
                ) and time.time() - sampled > 2.0:
                    try:
                        with self._cast_cmd_lock:
                            self._cast_session.poll_once(timeout=2.5)
                        session = self._cast_session.snapshot()
                    except Exception as err:
                        logger.debug(f"投送状态同步采样失败：{err}")
                try:
                    volume = cast_module.get_volume(device)
                    if volume is not None:
                        self._cast_session.state["device_volume"] = volume
                        session["device_volume"] = volume
                except Exception:
                    pass
                session["position_sec"] = self._extrapolated_position(session)
        track = None
        track_id = self._session_track_id(session)
        track = self._cast_track(track_id)
        return self._ok(
            {
                "session": session,
                "track": self._cast_track_payload(track, track_id) if track else None,
                "scanning": self._cast_scanning,
            }
        )

    @staticmethod
    def _extrapolated_position(session: Dict[str, Any]) -> float:
        """按采样时刻外推当前播放位置，只用于展示，不回写会话。"""
        try:
            position = float(session.get("position_sec") or 0)
        except (TypeError, ValueError):
            position = 0.0
        transport = str(session.get("transport_state") or "").upper()
        if transport not in ("PLAYING", "TRANSITIONING"):
            return position
        try:
            sampled = float(session.get("position_sampled_at") or 0)
        except (TypeError, ValueError):
            sampled = 0.0
        if sampled <= 0:
            return position
        extra = max(0.0, min(6.0, time.time() - sampled))
        try:
            duration = float(session.get("duration_sec") or 0)
        except (TypeError, ValueError):
            duration = 0.0
        value = position + extra
        return min(duration, value) if duration > 0 else value

    # ------------------------------------------------------------------ 投送内部
    @staticmethod
    def _session_track_id(session: Dict[str, Any]) -> str:
        """安全读取会话当前曲目：索引 0 必须保留，不能写成 index or -1。"""
        queue = session.get("queue") or []
        try:
            index = int(session.get("index", -1))
        except (TypeError, ValueError):
            return ""
        if 0 <= index < len(queue):
            return str(queue[index] or "")
        return ""

    def _cache_cast_tracks(self, tracks: Any) -> None:
        """缓存前端上报的在线曲目信息：在线歌曲不在本地库，投送与切歌都要靠它。"""
        if not isinstance(tracks, list) or self._db is None:
            return
        fields = (
            "id", "source", "source_id", "title", "title_zh", "artist", "album",
            "album_key", "duration", "cover_url", "quality", "quality_level",
        )
        changed = False
        for item in tracks:
            if not isinstance(item, dict):
                continue
            track_id = str(item.get("id") or "")
            if not track_id.startswith("netease:"):
                continue
            self._cast_track_cache[track_id] = {
                key: item.get(key) for key in fields if item.get(key) not in (None, "")
            }
            changed = True
        if not changed:
            return
        # 只保留最近的条目，避免缓存无限增长
        overflow = len(self._cast_track_cache) - 500
        if overflow > 0:
            for key in list(self._cast_track_cache)[:overflow]:
                self._cast_track_cache.pop(key, None)
        try:
            self._db.set_kv("cast_tracks", json.dumps(self._cast_track_cache, ensure_ascii=False))
        except Exception as err:
            logger.debug(f"缓存投送曲目失败：{err}")

    def _cast_track(self, track_id: str) -> Optional[Dict[str, Any]]:
        """投送统一取曲目：本地优先查库，在线歌曲读缓存，缓存缺失时回查网易云。"""
        if not track_id:
            return None
        if self._db:
            try:
                row = self._db.get_track(track_id)
                if row:
                    return row
            except Exception:
                pass
        cached = self._cast_track_cache.get(track_id)
        if isinstance(cached, dict):
            return dict(cached)
        # 队列里没带过这首歌（例如直接从播放页发起投送）时，在线曲目按 ID 回查
        if track_id.startswith("netease:") and self._netease is not None:
            detail = self._netease.song_detail(track_id.split(":", 1)[-1])
            if detail:
                self._cast_track_cache[track_id] = detail
                try:
                    self._db.set_kv(
                        "cast_tracks", json.dumps(self._cast_track_cache, ensure_ascii=False)
                    )
                except Exception:
                    pass
                return detail
        return None

    def _cast_track_payload(self, track: Dict[str, Any], track_id: str = "") -> Dict[str, Any]:
        """返回给前端的曲目结构：在线歌曲补上代理流地址。"""
        online = str(track.get("source") or "") == "netease" or str(track_id).startswith("netease:")
        if not online:
            return self._track_payload(track)
        item = dict(track)
        item["source"] = "netease"
        if not item.get("source_id"):
            item["source_id"] = str(track_id).split(":", 1)[-1]
        if not item.get("id"):
            item["id"] = f"netease:{item['source_id']}"
        return self._netease_track(item)

    def _netease_cast_media_url(self, track: Dict[str, Any], level: str = "exhigh") -> str:
        """生成 DLNA 设备可拉取的网易云代理流地址。"""
        base = self._cast_media_base()
        source_id = str(track.get("source_id") or "")
        if not base or not source_id:
            return ""
        ttl = int(self._config.get("cast_token_ttl") or 86400)
        ticket = self._sign(f"netease:{source_id}", ttl=ttl)
        return (
            f"{base}/api/v1/plugin/MusicPlayer/netease/stream"
            f"?track_id={quote(source_id, safe='')}&ticket={quote(ticket, safe='')}"
            f"&level={quote(level, safe='')}"
        )

    def _device_caps(self, device: Dict[str, Any]) -> Dict[str, Any]:
        """读取（并短暂缓存）设备上报的音频格式，用于决定在线歌曲投送音质。"""
        udn = str(device.get("udn") or device.get("location") or "")
        cached = self._cast_caps_cache.get(udn)
        now = time.time()
        if cached and now - cached[0] < 600:
            return cached[1]
        try:
            sink = cast_module.get_protocol_info(device)
            caps = cast_module.parse_protocol_info(sink)
        except Exception as err:
            logger.debug(f"读取投送设备格式失败：{err}")
            caps = {"formats": [], "wildcard": False}
        if udn:
            self._cast_caps_cache[udn] = (now, caps)
        return caps

    # ------------------------------------------------------------------ 投送频谱
    # 已移除：投送/App 原生播放都拿不到真实解码数据，服务端预分析的时间轴
    # 和网页 analyser 效果差距太大。等 App 支持原生音频分析后再接回。


    # ------------------------------------------------------------------ 调音（仅网页播放）
    EQ_BAND_CHOICES = (1, 2, 3, 5, 7, 10, 16)
    EQ_MAX_GAIN = 12.0
    EQ_MAX_PRESETS = 50

    def api_eq_state(self, request: Request) -> Dict[str, Any]:
        if self._db is None:
            return self._err("插件尚未初始化", 500)
        return self._ok(self._load_eq_state())

    async def api_eq_save(self, request: Request) -> Dict[str, Any]:
        if self._db is None:
            return self._err("插件尚未初始化", 500)
        try:
            body = await request.json()
        except Exception:
            return self._err("无效的请求")
        if not isinstance(body, dict):
            return self._err("无效的请求")
        state = self._normalize_eq_state(body)
        try:
            self._db.set_kv("eq_state", state)
        except Exception as err:
            return self._err(f"保存失败：{err}")
        return self._ok(state)

    def _load_eq_state(self) -> Dict[str, Any]:
        raw: Any = {}
        try:
            if self._db is not None:
                raw = self._db.get_kv("eq_state", {})
                if isinstance(raw, str):
                    raw = json.loads(raw) if raw else {}
        except Exception:
            raw = {}
        return self._normalize_eq_state(raw)

    def _normalize_eq_state(self, raw: Any) -> Dict[str, Any]:
        """把前端提交的调音状态收敛成固定结构，非法值全部回落。"""
        items = raw.get("presets") if isinstance(raw, dict) else None
        presets: List[Dict[str, Any]] = []
        seen: set = set()
        for item in (items or [])[: self.EQ_MAX_PRESETS]:
            if not isinstance(item, dict):
                continue
            preset_id = re.sub(r"[^a-zA-Z0-9_-]", "", str(item.get("id") or ""))[:32]
            if not preset_id or preset_id in seen:
                preset_id = uuid.uuid4().hex[:12]
            seen.add(preset_id)
            try:
                bands = int(item.get("bands") or 10)
            except (TypeError, ValueError):
                bands = 10
            if bands not in self.EQ_BAND_CHOICES:
                bands = 10
            gains: List[float] = []
            raw_gains = item.get("gains")
            for index in range(bands):
                value = 0.0
                if isinstance(raw_gains, (list, tuple)) and index < len(raw_gains):
                    try:
                        value = float(raw_gains[index])
                    except (TypeError, ValueError):
                        value = 0.0
                gains.append(round(max(-self.EQ_MAX_GAIN, min(self.EQ_MAX_GAIN, value)), 1))
            try:
                preamp = float(item.get("preamp") or 0)
            except (TypeError, ValueError):
                preamp = 0.0
            name = str(item.get("name") or "").strip()[:40] or "未命名预设"
            presets.append(
                {
                    "id": preset_id,
                    "name": name,
                    "bands": bands,
                    "gains": gains,
                    "preamp": round(max(-self.EQ_MAX_GAIN, min(self.EQ_MAX_GAIN, preamp)), 1),
                }
            )
        active_id = str(raw.get("active_id") or "") if isinstance(raw, dict) else ""
        if active_id and active_id not in {item["id"] for item in presets}:
            active_id = ""
        return {
            "presets": presets,
            "active_id": active_id,
            "enabled": bool(raw.get("enabled")) if isinstance(raw, dict) else False,
            # 自动防削波：按最大提升量整体回退音量，默认开启
            "auto_preamp": bool(raw.get("auto_preamp", True)) if isinstance(raw, dict) else True,
        }

    def _cast_play_online(
        self, track_id: str, track: Dict[str, Any], device: Dict[str, Any], position: float = 0
    ) -> Dict[str, Any]:
        """在线歌曲投送：按设备声明的格式选无损或 320k，失败自动回落。"""
        caps = self._device_caps(device)
        mimes = {str(item.get("mime") or "").lower() for item in caps.get("formats") or []}
        flac_ok = bool(caps.get("wildcard")) or bool(mimes & {"audio/flac", "audio/x-flac"})
        # 设备支持 FLAC 才请求无损，否则固定极高 320k MP3
        attempts = ["lossless", "exhigh"] if flac_ok else ["exhigh"]
        last_error = ""
        for level in attempts:
            source_id = str(track.get("source_id") or "")
            info = {}
            if self._netease is not None and source_id:
                try:
                    # 先取一次地址：既能拿到实际返回的格式，也能提前发现降级
                    info = self._netease.song_url(source_id, level)
                except Exception as err:
                    logger.debug(f"网易云投送取地址失败（{level}）：{err}")
                    info = {}
            actual = str(info.get("level") or level)
            stream_type = str(info.get("type") or "").lower()
            is_flac = actual in ("lossless", "hires") or stream_type == "flac"
            media_url = self._netease_cast_media_url(track, level)
            if not media_url:
                return {"success": False, "message": "无法生成在线播放地址，请通过局域网 IP 访问 MP"}
            protocol = (
                "http-get:*:audio/flac:DLNA.ORG_PN=FLAC" if is_flac
                else "http-get:*:audio/mpeg:DLNA.ORG_PN=MP3"
            )
            didl_track = dict(track)
            if info.get("size"):
                didl_track["size"] = info["size"]
            metadata_xml = cast_module.build_didl(
                didl_track, media_url, protocol, str(track.get("cover_url") or "")
            )
            result = cast_module.set_av_transport_uri(device, media_url, metadata_xml)
            if not result.get("ok"):
                last_error = f"SetAVTransportURI 失败：{result.get('error')}"
                continue
            played = cast_module.play(device)
            if not played.get("ok"):
                last_error = f"Play 失败：{played.get('error')}"
                continue
            if position > 0:
                # 刚 Play 就 Seek 会让部分设备直接停住，延后并确认播放后再跳转
                self._schedule_cast_seek(device, position)
            session = self._cast_session
            if session:
                queue = list(session.state.get("queue") or [])
                index = session.state.get("index") or 0
                if track_id in queue:
                    index = queue.index(track_id)
                else:
                    queue = [track_id]
                    index = 0
                    session.set_queue(queue, 0)
                session.mark_playing(track, index, position, "direct", 0)
                session.state["online_codec"] = "flac" if is_flac else "mp3"
                session.state["online_level"] = actual
                session.state["device_track_id"] = track_id
                session.state["resume_position"] = 0
                session.state["cast_media_url"] = media_url
                session.state["cast_media_xml"] = metadata_xml
                session.state["resume_token"] = ""
                session.save()
                self._schedule_cast_cleanup()
            return {
                "success": True,
                "track": self._cast_track_payload(track, track_id),
                "device": device,
                "codec": "direct",
                "online_codec": "flac" if is_flac else "mp3",
                "online_level": actual,
                "media_url": media_url,
            }
        return {"success": False, "message": last_error or "在线歌曲投送失败"}

    def _cast_play_track(self, track_id: str, device: Dict[str, Any], position: float = 0) -> Dict[str, Any]:
        # 所有投送播放动作按设备串行执行，避免重试线程与新命令交错
        with self._cast_cmd_lock:
            return self._cast_play_track_locked(track_id, device, position)

    def _cast_play_track_locked(
        self, track_id: str, device: Dict[str, Any], position: float = 0
    ) -> Dict[str, Any]:
        if self._db is None:
            return {"success": False, "message": "插件尚未初始化"}
        track = self._cast_track(track_id)
        if not track:
            logger.debug(f"投送播放失败：曲目不存在 track={track_id}")
            return {"success": False, "message": "曲目不存在"}
        # 取消上一首遗留的延后跳转，避免旧任务把这首新歌跳到旧位置
        stale = self._cast_session
        if stale:
            stale.state["seek_token"] = ""
            stale.state["seek_target"] = 0
        logger.debug(
            f"投送播放 track={track_id} online={track_id.startswith('netease:')} "
            f"position={position:.1f} udn={device.get('udn') or ''}"
        )
        if str(track.get("source") or "") == "netease" or track_id.startswith("netease:"):
            return self._cast_play_online(track_id, track, device, position)
        preferred = str(self._config.get("cast_codec") or "auto")
        bitrate = int(self._config.get("cast_bitrate") or 320)
        decision = cast_module.choose_playback(device, track, preferred, bitrate)
        codec = "direct" if decision.get("mode") == "direct" else str(decision.get("codec") or "mp3")
        source_path = str(track.get("path") or "")
        if codec != "direct":
            prepared = self._prepare_cast_media(track_id, codec, for_cast=True)
            if not prepared:
                return {"success": False, "message": "转码失败"}
            self._keep_cast_path(prepared)
            source_path = prepared
        elif not os.path.isfile(source_path):
            return {"success": False, "message": "歌曲文件不存在"}
        media_url = self._cast_media_url(track_id, codec)
        if not media_url:
            return {"success": False, "message": "无法推导媒体地址，请通过局域网地址访问 MP"}
        protocol = str(decision.get("protocol") or self._direct_protocol(track))
        cover_url = ""
        if track.get("album_key"):
            relative = self._cover_url(str(track.get("album_key")))
            cover_base = self._cast_media_base()
            cover_url = f"{cover_base}/api/v1/{relative}" if cover_base else ""
        metadata_xml = cast_module.build_didl(track, media_url, protocol, cover_url)
        result = cast_module.set_av_transport_uri(device, media_url, metadata_xml)
        if not result.get("ok"):
            return {"success": False, "message": f"SetAVTransportURI 失败：{result.get('error')}"}
        played = cast_module.play(device)
        if not played.get("ok"):
            return {"success": False, "message": f"Play 失败：{played.get('error')}"}
        if position > 0:
            # 刚 Play 就 Seek 会让部分设备直接停住，延后并确认播放后再跳转
            self._schedule_cast_seek(device, position)
        session = self._cast_session
        if session:
            queue = list(session.state.get("queue") or [])
            index = session.state.get("index") or 0
            if track_id in queue:
                index = queue.index(track_id)
            else:
                queue = [track_id]
                index = 0
                session.set_queue(queue, 0)
            session.mark_playing(track, index, position, codec, bitrate)
            # 记住设备上真正加载的曲目，避免切歌失败后恢复播放的是旧歌
            session.state["device_track_id"] = track_id
            session.state["resume_position"] = 0
            # 缓存媒体地址，恢复播放时可直接重设，避免重新取地址/转码
            session.state["cast_media_url"] = media_url
            session.state["cast_media_xml"] = metadata_xml
            session.state["resume_token"] = ""
            session.save()
            self._schedule_cast_prefetch()
            self._schedule_cast_cleanup()
        return {
            "success": True,
            "track": self._track_payload(track),
            "device": device,
            "codec": codec,
            "media_url": media_url,
        }

    def _resume_cast_worker(
        self, device: Dict[str, Any], position: float, token: str, track_id: str = ""
    ) -> None:
        """设备刚暂停时常有几秒忙态：后台持续重试 Play，接口无需一直阻塞。"""
        session = None
        for _ in range(8):
            session = self._cast_session
            if session is None or session.state.get("output") != "device":
                return
            if str(session.state.get("resume_token") or "") != token:
                return
            if track_id and session.current_track_id() != track_id:
                return
            time.sleep(0.8)
            if str(session.state.get("resume_token") or "") != token:
                return
            with self._cast_cmd_lock:
                info = cast_module.get_transport_info(device, timeout=2.0)
                state = str(info.get("CurrentTransportState") or "").upper()
                if info.get("ok") and state in ("PLAYING", "TRANSITIONING"):
                    session.state["transport_state"] = "PLAYING"
                    session.state["last_error"] = ""
                    session.save()
                    return
                res = cast_module.play(device, timeout=2.0)
                if not res.get("ok"):
                    logger.debug(f"投送续播 Play 失败：{res.get('error')}")
        # 还在忙：用缓存的媒体地址重设一次再播放，仍然以设备真实状态为准
        session = self._cast_session
        if session is None or str(session.state.get("resume_token") or "") != token:
            return
        if track_id and session.current_track_id() != track_id:
            return
        media_url = str(session.state.get("cast_media_url") or "")
        media_xml = str(session.state.get("cast_media_xml") or "")
        with self._cast_cmd_lock:
            if str(session.state.get("resume_token") or "") != token:
                return
            if media_url and media_xml:
                cast_module.stop(device, timeout=2.0)
                res = cast_module.set_av_transport_uri(device, media_url, media_xml)
                if not res.get("ok"):
                    session.state["last_error"] = f"重设媒体失败：{res.get('error')}"
                    session.save()
                    return
                res = cast_module.play(device, timeout=2.5)
                if not res.get("ok"):
                    session.state["last_error"] = f"播放失败：{res.get('error')}"
                    session.save()
                    return
                if position > 0:
                    self._schedule_cast_seek(device, position)
                time.sleep(0.4)
                info = cast_module.get_transport_info(device, timeout=2.5)
                state = str(info.get("CurrentTransportState") or "").upper() if info.get("ok") else ""
                if state in ("PLAYING", "TRANSITIONING"):
                    session.state["transport_state"] = "PLAYING"
                    session.state["resume_position"] = 0
                    session.state["last_error"] = ""
                else:
                    # 不伪造播放中；记录真实观测结果供前端显示
                    session.state["transport_state"] = state or "UNKNOWN"
                    session.state["last_error"] = "设备未确认播放"
                session.save()
                return
            want = session.current_track_id()
            if want:
                self._cast_play_track(want, device, position)
            else:
                session.state["last_error"] = "没有可继续播放的曲目"
                session.save()

    def _schedule_cast_seek(self, device: Dict[str, Any], position: float) -> None:
        """投送开始时延后跳转：设备刚 Play 时立即 Seek 容易直接停住。"""
        position = self._safe_seconds(position, 0)
        if position <= 1:
            return
        session = self._cast_session
        token = uuid.uuid4().hex
        if session:
            session.state["seek_token"] = token
            session.state["seek_target"] = position
            session.state["position_sec"] = position
            session.save()
        threading.Thread(
            target=self._cast_seek_worker, args=(device, position, token),
            name="MusicPlayer-CastSeek", daemon=True,
        ).start()

    def _cast_seek_worker(
        self, device: Dict[str, Any], position: float, token: str
    ) -> None:
        """等设备真正播放后再跳转，失败重试；暂停/切歌后自动退出。"""
        for _ in range(8):
            time.sleep(0.7)
            session = self._cast_session
            if session is None or session.state.get("output") != "device":
                return
            if str(session.state.get("seek_token") or "") != token:
                return
            info = cast_module.get_transport_info(device, timeout=2.0)
            state = str(info.get("CurrentTransportState") or "").upper()
            if not info.get("ok") or state not in ("PLAYING", "TRANSITIONING"):
                continue
            with self._cast_cmd_lock:
                if str(session.state.get("seek_token") or "") != token:
                    return
                pos_info = cast_module.get_position_info(device)
                current = cast_module.position_seconds(pos_info)
                if current > 0 and abs(current - position) <= 3:
                    session.state["seek_token"] = ""
                    session.state["seek_target"] = 0
                    session.save()
                    return
                res = cast_module.seek(device, position, timeout=2.5)
                if res.get("ok"):
                    session.state["position_sec"] = position
                    session.state["seek_token"] = ""
                    session.state["seek_target"] = 0
                    session.save()
                    return
                logger.debug(f"投送跳转失败：{res.get('error')}")
        # 多次仍未跳到位：放弃目标位置，交回设备真实进度，避免进度条一直卡在目标处
        session = self._cast_session
        if session is not None and str(session.state.get("seek_token") or "") == token:
            session.state["seek_token"] = ""
            session.state["seek_target"] = 0
            session.save()

    def _cast_step(self, delta: int) -> bool:
        session = self._cast_session
        if not session:
            return False
        queue = list(session.state.get("queue") or [])
        if not queue:
            return False
        index = int(session.state.get("index") or 0) + delta
        if index < 0:
            index = len(queue) - 1
        if index >= len(queue):
            index = 0
        device = self._find_cast_device(str(session.state.get("device_udn") or ""))
        if not device:
            return False
        track_id = str(queue[index])
        # 先推进队列并保存，让界面立即切到新歌；设备可能还在忙态
        session.state["index"] = index
        session.state["resume_token"] = ""
        session.state["end_watch_token"] = ""
        session.save()
        # 暂停状态下部分设备不允许直接换 URI，先停止再投下一首
        try:
            cast_module.stop(device, timeout=2.0)
            time.sleep(0.15)
        except Exception:
            pass
        result = self._cast_play_track(track_id, device, 0)
        if result.get("success"):
            return True
        logger.warning(f"投送切歌失败，转后台重试：{result.get('message')}")
        # 设备忙时不阻塞请求，后台继续尝试，避免界面卡住
        threading.Thread(
            target=self._cast_play_worker, args=(track_id, device),
            name="MusicPlayer-CastSkip", daemon=True,
        ).start()
        return True

    def _cast_play_worker(self, track_id: str, device: Dict[str, Any]) -> None:
        """切歌后设备拒绝时的后台重试；队列已切到这首歌才继续尝试。"""
        for _ in range(6):
            time.sleep(1.0)
            session = self._cast_session
            if session is None or session.state.get("output") != "device":
                return
            if session.current_track_id() != track_id:
                return
            # 播完自动切歌时设备常停在 STOPPED/PAUSED，先清状态再重设 URI
            try:
                cast_module.stop(device, timeout=2.0)
                time.sleep(0.3)
            except Exception:
                pass
            if self._cast_play_track(track_id, device, 0).get("success"):
                return
        session = self._cast_session
        if session is not None and session.current_track_id() == track_id:
            session.state["last_error"] = "自动切歌失败：设备未响应"
            session.save()

    def _cast_auto_next(self) -> None:
        with self._cast_cmd_lock:
            session = self._cast_session
            if not session or session.state.get("output") != "device":
                return
            queue = list(session.state.get("queue") or [])
            index = int(session.state.get("index") or 0)
            if not queue:
                return
            device = self._find_cast_device(str(session.state.get("device_udn") or ""))
            if not device:
                return
            mode = str(session.state.get("play_mode") or "list")
            if mode == "single":
                self._cast_play_with_retry(str(queue[index]), device, stop_first=True)
                return
            if mode == "shuffle" and len(queue) > 1:
                next_index = index
                while next_index == index:
                    next_index = random.randrange(len(queue))
                session.state["index"] = next_index
                session.save()
                self._cast_play_with_retry(str(queue[next_index]), device, stop_first=True)
                return
            if index + 1 >= len(queue):
                session.state["index"] = 0
                session.save()
                self._cast_play_with_retry(str(queue[0]), device, stop_first=True)
                return
            session.state["index"] = index + 1
            session.save()
            self._cast_play_with_retry(str(queue[index + 1]), device, stop_first=True)

    def _cast_play_with_retry(
        self, track_id: str, device: Dict[str, Any], position: float = 0, stop_first: bool = False
    ) -> bool:
        """投送一首歌，设备拒绝时交给后台线程继续重试，不阻塞调用方。"""
        if stop_first:
            try:
                cast_module.stop(device, timeout=2.0)
                time.sleep(0.3)
            except Exception:
                pass
        if self._cast_play_track(track_id, device, position).get("success"):
            return True
        logger.warning("投送切歌失败，转后台重试")
        threading.Thread(
            target=self._cast_play_worker, args=(track_id, device),
            name="MusicPlayer-CastSkip", daemon=True,
        ).start()
        return True

    def _schedule_cast_prefetch(self) -> None:
        if not self._config.get("cast_pretranscode_next") or not self._pretranscoder:
            return
        session = self._cast_session
        if not session or session.state.get("output") != "device":
            return
        count = int(self._config.get("cast_preload_count") or 0)
        if count <= 0:
            return
        queue = list(session.state.get("queue") or [])
        index = int(session.state.get("index") or 0)
        preferred = str(self._config.get("cast_codec") or "auto")
        if preferred == "auto":
            preferred = "mp3"
        ids = [
            str(item) for item in queue[index + 1:index + 1 + count]
            if not str(item).startswith("netease:")
        ]
        if ids:
            self._pretranscoder.schedule(ids, preferred)

    def _cast_window_changed(self) -> None:
        if self._cast_session and self._pretranscoder:
            self._cast_session.state["pretranscode_window"] = self._pretranscoder.window_state()
            self._cast_session.save()

    def _cast_media_url(self, track_id: str, codec: str) -> str:
        base = self._cast_media_base()
        if not base:
            return ""
        ttl = int(self._config.get("cast_token_ttl") or 86400)
        ticket = self._sign(f"cast:{track_id}:{codec}", ttl=ttl)
        return (
            f"{base}/api/v1/plugin/MusicPlayer/cast/media"
            f"?track_id={quote(track_id, safe='')}&codec={quote(codec, safe='')}"
            f"&ticket={quote(ticket, safe='')}"
        )

    def _direct_protocol(self, track: Dict[str, Any]) -> str:
        ext = metadata.ext_of(str(track.get("path") or "")) or f".{str(track.get('codec') or '').lower()}"
        if ext == ".mp3":
            return "http-get:*:audio/mpeg:DLNA.ORG_PN=MP3"
        if ext in (".m4a", ".mp4"):
            return "http-get:*:audio/mp4:DLNA.ORG_PN=AAC_ISO_320"
        if ext in (".aac", ".adts"):
            return "http-get:*:audio/vnd.dlna.adts:DLNA.ORG_PN=AAC_ADTS"
        if ext == ".wav":
            return "http-get:*:audio/wav:DLNA.ORG_PN=LPCM"
        if ext == ".flac":
            return "http-get:*:audio/flac:*"
        mime = metadata.MIME_BY_EXT.get(ext, "")
        return f"http-get:*:{mime}:*" if mime else "http-get:*:audio/flac:*"

    def _prepare_cast_media(self, track_id: str, codec: str, for_cast: bool = True) -> Optional[str]:
        """把指定曲目准备成完整文件，返回路径。"""
        if self._db is None:
            return None
        track = self._db.get_track(track_id)
        if not track:
            return None
        source_path = str(track.get("path") or "")
        if not source_path or not os.path.isfile(source_path):
            return None
        if codec == "direct":
            self._keep_cast_path(source_path)
            return source_path
        ffmpeg = stream_module.resolve_ffmpeg(str(self._config.get("ffmpeg_path") or ""))
        if not ffmpeg:
            logger.warning("未找到 ffmpeg，无法为投送转码")
            return None
        result = stream_module.transcode_cached(
            ffmpeg, source_path, self._data_dir, codec,
            int(self._config.get("cast_bitrate") or 320), for_cast=for_cast,
        )
        self._keep_cast_path(result)
        return result

    def _keep_cast_path(self, path: Optional[str]) -> None:
        if path and os.path.dirname(path) == os.path.join(self._data_dir, "transcode", "cast"):
            self._cast_keep_paths.add(path)

    def _schedule_cast_cleanup(self) -> None:
        if self._config.get("cast_keep_cache"):
            stream_module.prune_cache(
                self._data_dir, int(self._config.get("cache_max_mb") or 2048),
                subdir=os.path.join("transcode", "cast"),
            )
            return
        delay = max(5, int(self._config.get("cast_delete_delay_sec") or 45))
        keep = set(self._cast_keep_paths)
        timer = threading.Timer(delay, self._cleanup_cast_cache, args=(keep,))
        timer.daemon = True
        timer.start()

    def _cleanup_cast_cache(self, keep: set) -> None:
        folder = os.path.join(self._data_dir, "transcode", "cast")
        if not os.path.isdir(folder):
            return
        for name in os.listdir(folder):
            path = os.path.join(folder, name)
            if path in keep or name.endswith(".part"):
                continue
            try:
                if os.path.isfile(path):
                    os.remove(path)
            except OSError:
                continue
        self._cast_keep_paths = {path for path in keep if os.path.isfile(path)}

    def api_cast_media(self, request: Request) -> Response:
        if self._db is None:
            return Response(status_code=404)
        track_id = str(request.query_params.get("track_id") or "")
        codec = str(request.query_params.get("codec") or "direct")
        ticket = str(request.query_params.get("ticket") or "")
        if not track_id or not self._verify(ticket, f"cast:{track_id}:{codec}"):
            return Response(status_code=403)
        track = self._db.get_track(track_id)
        if not track:
            return Response(status_code=404)
        path = self._prepare_cast_media(track_id, codec, for_cast=True)
        if not path:
            return Response(status_code=404)
        if codec == "direct":
            mime = metadata.MIME_BY_EXT.get(metadata.ext_of(path), "application/octet-stream")
        else:
            mime = str(stream_module.codec_info(codec, int(self._config.get("cast_bitrate") or 320))["mime"])
        headers = {
            "Accept-Ranges": "bytes",
            "contentFeatures.dlna.org": "DLNA.ORG_OP=01;DLNA.ORG_CI=0",
            "transferMode.dlna.org": "Streaming",
        }
        return FileResponse(path, media_type=mime, headers=headers)


    # ------------------------------------------------------------------ 渲染入口
    @staticmethod
    def get_render_mode() -> Tuple[str, str]:
        return "vue", "dist/assets"

    def get_form(self) -> Tuple[Optional[List[dict]], Dict[str, Any]]:
        return [], self._current_config()

    def get_page(self) -> Optional[List[dict]]:
        return []

    def get_dashboard(
        self, key: str = "", **kwargs: Any
    ) -> Optional[Tuple[Dict[str, Any], Dict[str, Any], Optional[List[Dict[str, Any]]]]]:
        """
        仪表盘小组件：Vue 渲染，与插件内的播放内核共享播放状态。

        :param key: 仪表盘 key，当前只有唯一小组件
        :return: 列宽配置、组件属性、Vue 模式元素配置
        """
        if not self._enabled:
            return None
        # App 桌面小部件会从仪表盘节点里提取 props.title / subtitle / text 作为指标行，
        # 这里带上曲库统计，让「音乐播放器」小部件不至于只有一行标题
        subtitle = "曲库为空：请在插件设置里添加本地音乐目录"
        try:
            stats = self._db.stats() if self._db is not None else {}
            tracks = int(stats.get("tracks") or 0)
            albums = int(stats.get("albums") or 0)
            if tracks:
                subtitle = f"曲库 {tracks} 首 · {albums} 张专辑"
        except Exception:
            pass
        return (
            {"cols": 12, "sm": 6, "md": 4},
            {"title": self.plugin_name, "subtitle": subtitle, "border": True},
            None,
        )

    @staticmethod
    def get_sidebar_nav() -> List[Dict[str, Any]]:
        return [
            {
                "nav_key": "main",
                "title": "音乐播放器",
                "icon": "mdi-music-box-multiple",
                "section": "start",
                "permission": "discovery",
                "order": 30,
            }
        ]

    # ------------------------------------------------------------------ 配置
    def _current_config(self) -> Dict[str, Any]:
        return config_module.normalize(self._config)

    def _load_secret(self) -> bytes:
        """签名密钥持久化到插件 KV，重启后已发出的播放地址仍然有效。"""
        if self._db is None:
            return os.urandom(32)
        stored = self._db.get_kv("stream_secret")
        if isinstance(stored, str) and stored:
            return stored.encode("utf-8")
        secret = base64.b64encode(os.urandom(32)).decode("ascii")
        self._db.set_kv("stream_secret", secret)
        return secret.encode("utf-8")

    def _sign(self, payload: str, ttl: int = 21600) -> str:
        expire = int(time.time()) + max(60, int(ttl))
        raw = f"{payload}|{expire}"
        signature = hmac.new(self._secret, raw.encode("utf-8"), hashlib.sha256).hexdigest()[:32]
        text = base64.urlsafe_b64encode(f"{raw}|{signature}".encode("utf-8")).decode("ascii")
        return text.rstrip("=")

    def _verify(self, ticket: str, payload: str) -> bool:
        if not ticket:
            return False
        try:
            padded = ticket + "=" * (-len(ticket) % 4)
            decoded = base64.urlsafe_b64decode(padded).decode("utf-8")
            raw_payload, expire, signature = decoded.rsplit("|", 2)
            if raw_payload != payload:
                return False
            if int(expire) < time.time():
                return False
            expected = hmac.new(self._secret, f"{raw_payload}|{expire}".encode("utf-8"), hashlib.sha256).hexdigest()[:32]
            return hmac.compare_digest(expected, signature)
        except Exception:
            return False

    # ------------------------------------------------------------------ 后台扫描
    def _start_worker(self) -> None:
        self._stop_worker()
        self._stop_event = threading.Event()
        self._worker = threading.Thread(target=self._worker_loop, name="MusicPlayer-Worker", daemon=True)
        self._worker.start()

    def _stop_worker(self) -> None:
        try:
            self._stop_event.set()
        except Exception:
            pass
        worker = self._worker
        self._worker = None
        if worker and worker.is_alive():
            worker.join(timeout=3)

    def _worker_loop(self) -> None:
        if self._stop_event.wait(5):
            return
        if not self._enabled or self._db is None:
            return
        try:
            stats = self._db.stats()
            has_source = bool(self._config.get("local_dirs"))
            if stats.get("tracks", 0) == 0 and has_source:
                self._scan_all("startup")
        except Exception as err:
            logger.warning(f"启动扫描失败：{err}")
        while not self._stop_event.wait(30):
            try:
                interval = int(self._config.get("scan_interval") or 0)
                if interval <= 0 or self._scan_status.get("running"):
                    continue
                last = float(self._db.get_kv("last_scan_finish", 0) or 0)
                if time.time() - last >= interval * 60:
                    self._scan_all("interval")
            except Exception as err:
                logger.debug(f"定时扫描检查失败：{err}")

    def _scan_all(self, reason: str = "manual") -> Dict[str, Any]:
        if self._db is None:
            return self._scan_status
        if not self._scan_lock.acquire(blocking=False):
            return self._scan_status
        started = time.time()
        self._scan_status.update(
            running=True, phase="local", current="", files=0, tracks=0,
            message=f"开始扫描（{reason}）", started_at=started, finished_at=0.0,
        )
        try:
            local_count = self._scan_local()
            self._scan_status.update(phase="index", current="重建专辑索引")
            self._db.rebuild_albums()
            self._db.set_kv("last_scan_finish", time.time())
            self._scan_status.update(
                running=False, phase="idle", current="",
                tracks=int(local_count),
                message=f"完成：本地 {local_count} 首",
                finished_at=time.time(),
            )
            logger.info(f"音乐扫描完成：本地 {local_count} 首，耗时 {time.time() - started:.1f}s")
        except Exception as err:
            logger.exception(f"音乐扫描失败：{err}")
            self._scan_status.update(
                running=False, phase="error", message=f"扫描失败：{err}", finished_at=time.time()
            )
        finally:
            self._scan_lock.release()
        return self._scan_status

    @staticmethod
    def _norm_text(value: str) -> str:
        """歌名/艺人比对用：去掉空白、括号和常见标点。"""
        return re.sub(r"[\s\-_（）()\[\]【】·.,，。!?！？'\"~～]+", "", str(value or "")).lower()

    def _scrape_track_meta(self, title: str, artist: str) -> Tuple[Optional[Dict[str, str]], bool]:
        """
        按歌名 + 艺人从网易云补专辑名/艺人/封面。

        返回 (结果, 是否网络失败)；结果写入 online_cache（180 天），
        未命中也缓存 7 天，避免反复请求。
        """
        title = str(title or "").strip()
        artist = str(artist or "").strip()
        if not title or self._db is None:
            return None, False
        cache_key = f"trackmeta:{self._norm_text(artist)}|{self._norm_text(title)}"
        cached = self._db.cache_get(cache_key, max_age=180 * 86400)
        if isinstance(cached, dict):
            if not cached.get("miss"):
                return cached, False
            try:
                miss_at = float(cached.get("at") or 0)
            except (TypeError, ValueError):
                miss_at = 0.0
            # 未命中也只缓存 7 天，网易云风控恢复后还能重试
            if time.time() - miss_at < 7 * 86400:
                return None, False
        generic = {
            "", "歌曲", "音乐", "music", "unknown album", "未知专辑", "未分类",
            "album", "unknown", "va", "群星",
        }
        network_failed = False
        try:
            response = requests.get(
                "https://music.163.com/api/search/get/web",
                params={"s": f"{title} {artist}".strip(), "type": 1, "limit": 8},
                timeout=(4, 8),
                headers={
                    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36",
                    "Referer": "https://music.163.com/",
                },
            )
            response.raise_for_status()
            songs = ((response.json() or {}).get("result") or {}).get("songs") or []
        except Exception as err:
            logger.debug(f"歌曲元数据刮削失败：{err}")
            songs = []
            network_failed = True
        norm_title = self._norm_text(title)
        if not norm_title:
            return None, network_failed

        def score_candidate(name: str, album: str, candidate_artist: str) -> int:
            if not name or not album or album.casefold() in generic:
                return 0
            norm_name = self._norm_text(name)
            if not norm_name:
                return 0
            if norm_title == norm_name:
                score = 4
            elif norm_title in norm_name:
                # 候选名带版本后缀，但完整包含本地歌名
                score = 2
            elif norm_name in norm_title:
                score = 1
            else:
                return 0
            if artist:
                norm_artist = self._norm_text(artist)
                joined_artist = self._norm_text(candidate_artist)
                if not norm_artist or not joined_artist:
                    return 0
                if norm_artist == joined_artist:
                    score += 3
                elif norm_artist in joined_artist or joined_artist in norm_artist:
                    score += 1
                else:
                    # 艺人明显对不上，宁可不用，避免配错专辑
                    return 0
            return score

        best: Optional[Dict[str, str]] = None
        best_song_id = 0
        best_score = 0
        for song in songs:
            name = str(song.get("name") or "").strip()
            album_info = song.get("album") or {}
            album = str(album_info.get("name") or "").strip()
            artists = [
                str(item.get("name") or "").strip()
                for item in (song.get("artists") or [])
                if str(item.get("name") or "").strip()
            ]
            candidate_artist = " / ".join(artists)
            score = score_candidate(name, album, candidate_artist)
            if score <= best_score:
                continue
            cover_url = str(album_info.get("picUrl") or "").strip()
            if cover_url.startswith("http://"):
                cover_url = "https://" + cover_url[len("http://"):]
            if cover_url and "?" not in cover_url:
                cover_url += "?param=500y500"
            best_score = score
            best_song_id = int(song.get("id") or 0)
            best = {"album": album, "artist": candidate_artist, "cover_url": cover_url}
        if best is None:
            # 网易云被风控或无结果时，用 iTunes 结果兜底
            try:
                fallback = lyrics_module.search_song_candidates(
                    f"{title} {artist}".strip(), limit=8, source="itunes"
                )
            except Exception as err:
                logger.debug(f"iTunes 元数据兜底失败：{err}")
                fallback = []
                network_failed = True
            for item in fallback:
                candidate_name = str(item.get("title") or "").strip()
                candidate_album = str(item.get("album") or "").strip()
                candidate_artist = str(item.get("artist") or "").strip()
                score = score_candidate(candidate_name, candidate_album, candidate_artist)
                if score <= best_score:
                    continue
                best_score = score
                best_song_id = 0
                best = {
                    "album": candidate_album,
                    "artist": candidate_artist,
                    "cover_url": str(item.get("cover_url") or "").strip(),
                }
        if best and not best.get("cover_url") and best_song_id:
            # 搜索接口有时不给封面，用歌曲详情接口补
            try:
                detail = requests.get(
                    "https://music.163.com/api/song/detail",
                    params={"ids": f"[{best_song_id}]"},
                    timeout=(4, 8),
                    headers={
                        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36",
                        "Referer": "https://music.163.com/",
                    },
                )
                detail.raise_for_status()
                rows = (detail.json() or {}).get("songs") or []
                if rows:
                    pic = str((rows[0].get("album") or {}).get("picUrl") or "").strip()
                    if pic.startswith("http://"):
                        pic = "https://" + pic[len("http://"):]
                    if pic and "?" not in pic:
                        pic += "?param=500y500"
                    best["cover_url"] = pic
            except Exception as err:
                logger.debug(f"歌曲封面补全失败：{err}")
        if not best:
            self._db.cache_set(cache_key, "trackmeta", {"miss": True, "at": time.time()})
            return None, network_failed
        self._db.cache_set(cache_key, "trackmeta", best)
        return best, network_failed

    def _scan_local(self) -> int:
        dirs = [item for item in (self._config.get("local_dirs") or []) if os.path.isdir(item)]
        if not dirs:
            return 0
        index = self._db.local_index()
        records: List[Dict[str, Any]] = []
        keep = set()
        count = 0
        sidecar_cache: Dict[str, str] = {}
        # 单次扫描最多刮 300 首，连续失败 12 次就停，避免断网时扫描卡死
        scrape_budget = 300
        scrape_fails = 0

        def flush() -> None:
            if records:
                self._db.upsert_tracks(records)
                records.clear()

        for root_dir in dirs:
            self._scan_status["current"] = root_dir
            for root, dirnames, filenames in os.walk(root_dir):
                dirnames[:] = [
                    name for name in dirnames
                    if not name.startswith(".") and name.lower() not in ("@eadir", "#recycle", "$recycle.bin")
                ]
                for filename in filenames:
                    if filename.startswith("."):
                        continue
                    path = os.path.join(root, filename)
                    if not metadata.is_audio(path):
                        continue
                    try:
                        stat = os.stat(path)
                    except OSError:
                        continue
                    track_id = "local:" + hashlib.sha1(path.encode("utf-8")).hexdigest()[:20]
                    keep.add(track_id)
                    cached = index.get(path)
                    if (
                        cached
                        and int(cached.get("size") or 0) == stat.st_size
                        and abs(float(cached.get("mtime") or 0) - stat.st_mtime) < 1
                        and int(cached.get("channels", -1) if cached.get("channels") is not None else -1) >= 0
                    ):
                        continue
                    info = metadata.read_metadata(path)
                    album_tag = str(info.get("album") or "").strip()
                    title = str(info.get("title") or os.path.splitext(filename)[0]).strip()
                    album_artist = info.get("album_artist") or info.get("artist") or ""
                    artist_key = metadata.make_artist_key(info.get("artist") or "", album_artist)
                    is_root_folder = os.path.normcase(os.path.abspath(root)) == os.path.normcase(os.path.abspath(root_dir))
                    root_name = os.path.basename(os.path.normpath(root_dir))
                    generic_albums = {
                        "", "歌曲", "音乐", "music", "unknown album", "未知专辑", "未分类",
                        "album", "unknown", "va", "群星",
                    }
                    album_is_generic = (
                        album_tag.casefold() in generic_albums
                        or album_tag.casefold() == root_name.casefold()
                    )
                    scraped: Optional[Dict[str, str]] = None
                    if (
                        album_is_generic
                        and self._config.get("online_metadata")
                        and scrape_budget > 0
                        and scrape_fails < 12
                    ):
                        self._scan_status["current"] = f"在线刮削：{title}"
                        scraped, network_failed = self._scrape_track_meta(
                            title, info.get("artist") or album_artist
                        )
                        scrape_budget -= 1
                        if scraped:
                            scrape_fails = 0
                            scraped_album = str(scraped.get("album") or "").strip()
                            if scraped_album:
                                album_tag = scraped_album
                                info["album"] = scraped_album
                                album_is_generic = False
                            scraped_artist = str(scraped.get("artist") or "").strip()
                            if scraped_artist:
                                current_artist = str(info.get("artist") or "").strip()
                                if not current_artist or current_artist.casefold() in ("video", "unknown", "va", "群星", "未知艺人"):
                                    info["artist"] = scraped_artist
                                info["album_artist"] = scraped_artist
                                album_artist = scraped_artist
                                artist_key = metadata.make_artist_key(info.get("artist") or "", album_artist)
                        elif network_failed:
                            scrape_fails += 1
                    if album_is_generic:
                        if is_root_folder:
                            # 根目录散曲：每首单独成组，保留各自的封面
                            album = title
                            album_key = f"single|{os.path.normcase(os.path.abspath(path))}"
                        else:
                            # 专辑目录缺标签：按文件夹归组
                            album = os.path.basename(os.path.normpath(root)) or title
                            album_key = f"dir|{os.path.normcase(os.path.abspath(root))}"
                    else:
                        album = album_tag
                        # 有效专辑名不参与艺人区分：合辑里不同艺人的曲目应归到同一张专辑
                        album_key = f"album|{' '.join(album.split()).casefold()}"
                    cover_key = ""
                    scraped_cover: Optional[bytes] = None
                    if scraped and scraped.get("cover_url"):
                        data = covers.download_image(str(scraped["cover_url"]))
                        if data:
                            scraped_cover = data
                            try:
                                cover_key = covers.save_image(self._data_dir, album_key, data)
                            except Exception:
                                cover_key = ""
                    if not cover_key and info.get("cover"):
                        try:
                            cover_key = covers.save_image(
                                self._data_dir, album_key, info["cover"], info.get("cover_mime") or "image/jpeg"
                            )
                        except Exception:
                            cover_key = ""
                    if not cover_key:
                        if root not in sidecar_cache:
                            sidecar = metadata.find_sidecar_image(root)
                            sidecar_cache[root] = (
                                covers.import_local_image(self._data_dir, album_key, sidecar) or "" if sidecar else ""
                            )
                        cover_key = sidecar_cache[root]
                    if scraped and self._config.get("metadata_writeback"):
                        try:
                            ok, _message = metadata.write_tags(
                                path,
                                title=title,
                                artist=str(info.get("artist") or ""),
                                album=album if not album_is_generic else "",
                                album_artist=album_artist if not album_is_generic else "",
                                cover=scraped_cover,
                                cover_mime="image/jpeg",
                            )
                            if ok:
                                # 写回会改变 mtime，重新取一次，避免下次扫描重复处理
                                stat = os.stat(path)
                        except Exception as err:
                            logger.debug(f"刮削结果写回失败：{err}")
                    records.append(
                        {
                            "id": track_id,
                            "source": "local",
                            "source_id": path,
                            "path": path,
                            "title": info.get("title") or os.path.splitext(filename)[0],
                            "title_zh": str((cached or {}).get("title_zh") or ""),
                            "artist": info.get("artist") or "",
                            "album": album,
                            "album_artist": album_artist,
                            "album_key": album_key,
                            "artist_key": artist_key,
                            "track_no": int(info.get("track_no") or 0),
                            "disc_no": int(info.get("disc_no") or 0),
                            "year": int(info.get("year") or 0),
                            "genre": info.get("genre") or "",
                            "duration": float(info.get("duration") or 0),
                            "bitrate": int(info.get("bitrate") or 0),
                            "sample_rate": int(info.get("sample_rate") or 0),
                            "bit_depth": int(info.get("bit_depth") or 0),
                            "channels": int(info.get("channels") or 0),
                            "codec": info.get("codec") or metadata.ext_of(path).lstrip("."),
                            "lossless": 1 if info.get("lossless") else 0,
                            "size": int(stat.st_size),
                            "mtime": float(stat.st_mtime),
                            "cover_key": cover_key,
                            "has_cover": 1 if cover_key else 0,
                            # 已匹配过的曲目保留匹配歌词与翻译，避免重扫时被旧内嵌歌词覆盖
                            "lyrics": (
                                (str(cached.get("lyrics") or "") or str(info.get("lyrics") or ""))
                                if cached and cached.get("match_source")
                                else str(info.get("lyrics") or "")
                            )[:200000],
                            "lyrics_translation": str(
                                (cached or {}).get("lyrics_translation")
                                or info.get("lyrics_translation")
                                or ""
                            )[:200000],
                            "match_source": str((cached or {}).get("match_source") or ""),
                            "updated_at": time.time(),
                        }
                    )
                    count += 1
                    if count % 20 == 0:
                        self._scan_status.update(files=count, current=path)
                    if len(records) >= 100:
                        flush()
        flush()
        deleted = self._db.delete_tracks_except("local", keep)
        if deleted:
            logger.info(f"清理已删除的本地曲目 {deleted} 首")
        return count

    # ------------------------------------------------------------------ API 注册
    def get_api(self) -> List[Dict[str, Any]]:
        return [
            {"path": "/config", "endpoint": self.api_get_config, "methods": ["GET"], "auth": "bear", "summary": "读取配置"},
            {"path": "/config", "endpoint": self.api_save_config, "methods": ["POST"], "auth": "bear", "summary": "保存配置"},
            {"path": "/stats", "endpoint": self.api_stats, "methods": ["GET"], "auth": "bear", "summary": "统计与状态"},
            {"path": "/scan", "endpoint": self.api_scan, "methods": ["POST"], "auth": "bear", "summary": "触发扫描"},
            {"path": "/scan/status", "endpoint": self.api_scan_status, "methods": ["GET"], "auth": "bear", "summary": "扫描进度"},
            {"path": "/albums", "endpoint": self.api_albums, "methods": ["GET"], "auth": "bear", "summary": "专辑列表"},
            {"path": "/album", "endpoint": self.api_album, "methods": ["GET"], "auth": "bear", "summary": "专辑详情"},
            {"path": "/artists", "endpoint": self.api_artists, "methods": ["GET"], "auth": "bear", "summary": "艺人列表"},
            {"path": "/artist/cover", "endpoint": self.api_artist_cover, "methods": ["GET"], "auth": "bear", "allow_anonymous": True, "summary": "艺人头像"},
            {"path": "/search", "endpoint": self.api_search, "methods": ["GET"], "auth": "bear", "summary": "搜索曲目"},
            {"path": "/search/folders", "endpoint": self.api_search_folders, "methods": ["GET"], "auth": "bear", "summary": "搜索本地文件夹"},
            {"path": "/tracks", "endpoint": self.api_tracks, "methods": ["GET"], "auth": "bear", "summary": "按 ID 批量读取曲目"},
            {"path": "/cover", "endpoint": self.api_cover, "methods": ["GET"], "auth": "bear", "allow_anonymous": True, "summary": "专辑封面"},
            {"path": "/lyrics", "endpoint": self.api_lyrics, "methods": ["GET"], "auth": "bear", "summary": "歌词"},
            {"path": "/stream", "endpoint": self.api_stream, "methods": ["GET"], "auth": "bear", "allow_anonymous": True, "summary": "音频流"},
            {"path": "/netease/status", "endpoint": self.api_netease_status, "methods": ["GET"], "auth": "bear", "summary": "网易云账号状态"},
            {"path": "/netease/qr/key", "endpoint": self.api_netease_qr_key, "methods": ["POST"], "auth": "bear", "summary": "获取网易云二维码"},
            {"path": "/netease/qr/check", "endpoint": self.api_netease_qr_check, "methods": ["POST"], "auth": "bear", "summary": "轮询网易云扫码状态"},
            {"path": "/netease/login/captcha/send", "endpoint": self.api_netease_captcha_send, "methods": ["POST"], "auth": "bear", "summary": "发送网易云短信验证码"},
            {"path": "/netease/login/captcha/verify", "endpoint": self.api_netease_captcha_verify, "methods": ["POST"], "auth": "bear", "summary": "网易云短信登录"},
            {"path": "/netease/login/cookie", "endpoint": self.api_netease_login_cookie, "methods": ["POST"], "auth": "bear", "summary": "网易云 Cookie 登录"},
            {"path": "/netease/logout", "endpoint": self.api_netease_logout, "methods": ["POST"], "auth": "bear", "summary": "退出网易云账号"},
            {"path": "/netease/search", "endpoint": self.api_netease_search, "methods": ["GET"], "auth": "bear", "summary": "搜索网易云歌曲"},
            {"path": "/netease/search/albums", "endpoint": self.api_netease_search_albums, "methods": ["GET"], "auth": "bear", "summary": "搜索网易云专辑"},
            {"path": "/netease/daily", "endpoint": self.api_netease_daily, "methods": ["GET"], "auth": "bear", "summary": "网易云每日推荐"},
            {"path": "/netease/playlists", "endpoint": self.api_netease_playlists, "methods": ["GET"], "auth": "bear", "summary": "网易云我的歌单"},
            {"path": "/netease/playlist", "endpoint": self.api_netease_playlist, "methods": ["GET"], "auth": "bear", "summary": "网易云歌单详情"},
            {"path": "/netease/album", "endpoint": self.api_netease_album, "methods": ["GET"], "auth": "bear", "summary": "网易云专辑详情"},
            {"path": "/netease/liked", "endpoint": self.api_netease_liked, "methods": ["GET"], "auth": "bear", "summary": "网易云我喜欢"},
            {"path": "/netease/like", "endpoint": self.api_netease_like, "methods": ["POST"], "auth": "bear", "summary": "收藏/取消收藏到网易云我喜欢"},
            {"path": "/netease/playlist/add", "endpoint": self.api_netease_playlist_add, "methods": ["POST"], "auth": "bear", "summary": "添加歌曲到网易云歌单"},
            {"path": "/netease/quality", "endpoint": self.api_netease_quality, "methods": ["POST"], "auth": "bear", "summary": "设置网易云音质"},
            {"path": "/netease/stream", "endpoint": self.api_netease_stream, "methods": ["GET"], "auth": "bear", "allow_anonymous": True, "summary": "网易云音频流"},
            {"path": "/playback/info", "endpoint": self.api_playback_info, "methods": ["GET"], "auth": "bear", "summary": "网页播放直出/转码状态"},
            {"path": "/database/clear", "endpoint": self.api_database_clear, "methods": ["POST"], "auth": "bear", "summary": "清空数据库"},
            {"path": "/cover/candidates", "endpoint": self.api_cover_candidates, "methods": ["GET"], "auth": "bear", "summary": "搜索候选封面"},
            {"path": "/cover/apply", "endpoint": self.api_cover_apply, "methods": ["POST"], "auth": "bear", "summary": "应用手动封面"},
            {"path": "/match/candidates", "endpoint": self.api_match_candidates, "methods": ["GET"], "auth": "bear", "summary": "搜索匹配歌曲"},
            {"path": "/match/apply", "endpoint": self.api_match_apply, "methods": ["POST"], "auth": "bear", "summary": "应用歌曲匹配"},
            {"path": "/folders", "endpoint": self.api_folders, "methods": ["GET"], "auth": "bear", "summary": "本地文件夹浏览"},
            {"path": "/match/writeback", "endpoint": self.api_match_writeback, "methods": ["POST"], "auth": "bear", "summary": "匹配结果写回文件"},
            {"path": "/match/preview", "endpoint": self.api_match_preview, "methods": ["GET"], "auth": "bear", "summary": "预览候选歌词"},
            {"path": "/cast/devices", "endpoint": self.api_cast_devices, "methods": ["GET"], "auth": "bear", "summary": "投送设备列表"},
            {"path": "/cast/devices/refresh", "endpoint": self.api_cast_refresh, "methods": ["POST"], "auth": "bear", "summary": "刷新投送设备"},
            {"path": "/cast/state", "endpoint": self.api_cast_state, "methods": ["GET"], "auth": "bear", "summary": "投送会话状态"},
            {"path": "/cast/capabilities", "endpoint": self.api_cast_capabilities, "methods": ["GET"], "auth": "bear", "summary": "投送设备支持格式"},
            {"path": "/cast/output", "endpoint": self.api_cast_output, "methods": ["POST"], "auth": "bear", "summary": "切换输出"},
            {"path": "/cast/queue", "endpoint": self.api_cast_queue, "methods": ["POST"], "auth": "bear", "summary": "提交投送队列"},
            {"path": "/cast/play", "endpoint": self.api_cast_play, "methods": ["POST"], "auth": "bear", "summary": "投送播放"},
            {"path": "/cast/control", "endpoint": self.api_cast_control, "methods": ["POST"], "auth": "bear", "summary": "投送控制"},
            {"path": "/cast/status", "endpoint": self.api_cast_status, "methods": ["GET"], "auth": "bear", "summary": "投送进度"},
            {"path": "/cast/media", "endpoint": self.api_cast_media, "methods": ["GET"], "auth": "bear", "allow_anonymous": True, "summary": "投送媒体流"},
            {"path": "/eq", "endpoint": self.api_eq_state, "methods": ["GET"], "auth": "bear", "summary": "读取调音预设"},
            {"path": "/eq", "endpoint": self.api_eq_save, "methods": ["POST"], "auth": "bear", "summary": "保存调音预设"},
        ]

    # ------------------------------------------------------------------ 响应辅助
    @staticmethod
    def _ok(data: Any = None) -> Dict[str, Any]:
        return {"success": True, "data": data}

    @staticmethod
    def _err(message: str, status: int = 400) -> JSONResponse:
        return JSONResponse(status_code=status, content={"success": False, "message": message})

    def _cover_url(self, album_key: str) -> str:
        ticket = self._sign(f"cover:{album_key}", ttl=86400)
        return (
            f"plugin/MusicPlayer/cover?album_key={quote(album_key, safe='')}"
            f"&ticket={quote(ticket, safe='')}"
        )

    def _artist_cover_url(self, artist_key: str, name: str) -> str:
        ticket = self._sign(f"artistcover:{artist_key}", ttl=86400)
        return (
            f"plugin/MusicPlayer/artist/cover?artist_key={quote(artist_key, safe='')}"
            f"&name={quote(name or '', safe='')}&ticket={quote(ticket, safe='')}"
        )

    def _track_payload(self, track: Dict[str, Any]) -> Dict[str, Any]:
        item = dict(track)
        item["stream_url"] = self._stream_url(str(item.get("id") or ""))
        item["cover_url"] = self._cover_url(str(item.get("album_key") or ""))
        return item

    def _stream_url(self, track_id: str) -> str:
        ticket = self._sign(f"stream:{track_id}", ttl=int(self._config.get("stream_token_ttl") or 21600))
        return (
            f"plugin/MusicPlayer/stream?track_id={quote(track_id, safe='')}"
            f"&ticket={quote(ticket, safe='')}"
        )

    # ------------------------------------------------------------------ 配置接口
    def api_get_config(self) -> Dict[str, Any]:
        return self._ok(self._current_config())

    async def api_save_config(self, request: Request) -> Dict[str, Any]:
        try:
            body = await request.json()
        except Exception:
            return self._err("无效的配置数据")
        if not isinstance(body, dict):
            return self._err("无效的配置数据")
        merged = config_module.normalize({**self._current_config(), **body})
        self._config = merged
        self._enabled = bool(merged.get("enabled"))
        try:
            self.update_config(merged)
        except Exception as err:
            logger.warning(f"写回插件配置失败：{err}")
        self._start_worker()
        logger.info("音乐播放器配置已保存")
        return self._ok(merged)

    # ------------------------------------------------------------------ 状态接口
    def api_stats(self, request: Request) -> Dict[str, Any]:
        self._ensure_api_base(request)
        if self._db is None:
            return self._err("插件尚未初始化", 500)
        ffmpeg = stream_module.resolve_ffmpeg(self._config.get("ffmpeg_path") or "")
        return self._ok(
            {
                "stats": self._db.stats(),
                "scan": dict(self._scan_status),
                "ffmpeg": bool(ffmpeg),
                "ffmpeg_path": ffmpeg,
                "local_dirs": self._config.get("local_dirs") or [],
                "version": self.plugin_version,
            }
        )

    def api_scan(self) -> Dict[str, Any]:
        if self._scan_status.get("running"):
            return self._ok({"started": False, "running": True})
        threading.Thread(target=self._scan_all, args=("manual",), name="MusicPlayer-Scan", daemon=True).start()
        return self._ok({"started": True})

    def api_scan_status(self) -> Dict[str, Any]:
        return self._ok(dict(self._scan_status))

    # ------------------------------------------------------------------ 曲库接口
    def api_albums(self, request: Request) -> Dict[str, Any]:
        if self._db is None:
            return self._err("插件尚未初始化", 500)
        query = str(request.query_params.get("q") or "").strip()
        source = str(request.query_params.get("source") or "all")
        try:
            offset = max(0, int(request.query_params.get("offset") or 0))
            limit = max(1, min(200, int(request.query_params.get("limit") or 60)))
        except ValueError:
            offset, limit = 0, 60
        result = self._db.list_albums(query, source, offset, limit)
        for item in result["items"]:
            item["cover_url"] = self._cover_url(item["album_key"])
            sources = str(item.get("sources") or "")
            item["sources"] = [part for part in sources.split(",") if part]
        return self._ok(result)

    def api_album(self, request: Request) -> Dict[str, Any]:
        if self._db is None:
            return self._err("插件尚未初始化", 500)
        album_key = str(request.query_params.get("album_key") or "")
        if not album_key:
            return self._err("缺少 album_key")
        album = self._db.get_album(album_key)
        if not album:
            return self._err("专辑不存在", 404)
        album["cover_url"] = self._cover_url(album_key)
        for track in album.get("tracks") or []:
            track.pop("lyrics", None)
            track["stream_url"] = self._stream_url(track["id"])
            track["cover_url"] = album["cover_url"]
            track["quality"] = _quality_text(track)
        return self._ok(album)

    def api_artists(self, request: Request) -> Dict[str, Any]:
        if self._db is None:
            return self._err("插件尚未初始化", 500)
        try:
            limit = max(1, min(500, int(request.query_params.get("limit") or 100)))
        except ValueError:
            limit = 100
        items = self._db.list_artists(limit)
        for item in items:
            album_key = str(item.get("album_key") or "")
            item["cover_url"] = self._cover_url(album_key) if album_key else ""
            artist_key = str(item.get("artist_key") or "")
            name = str(item.get("name") or "")
            item["avatar_url"] = (
                self._artist_cover_url(artist_key, name)
                if artist_key and self._config.get("online_cover")
                else ""
            )
        return self._ok({"items": items})

    def api_artist_cover(self, request: Request) -> Response:
        """艺人头像：优先本地缓存，缺失时在线刮削并落盘。"""
        artist_key = str(request.query_params.get("artist_key") or "")
        ticket = str(request.query_params.get("ticket") or "")
        if not artist_key or self._db is None or not self._verify(ticket, f"artistcover:{artist_key}"):
            return Response(status_code=403)
        cache_field = f"artist_image:{artist_key}"
        cached = str(self._db.get_kv(cache_field) or "")
        path = covers.image_path(self._data_dir, cached) if cached else None
        if path:
            return FileResponse(path)
        miss_field = f"{cache_field}:miss"
        try:
            missed_at = float(self._db.get_kv(miss_field) or 0)
        except (TypeError, ValueError):
            missed_at = 0.0
        # 刮削失败负缓存 12 小时，避免每次进页面都重复请求外部接口
        if missed_at and time.time() - missed_at < 43200:
            return Response(status_code=404)
        if self._artist_scrape_fail_count >= 6 and time.time() - self._artist_scrape_fail_at < 600:
            return Response(status_code=404)
        if not self._config.get("online_cover"):
            return Response(status_code=404)
        name = str(request.query_params.get("name") or "").strip()
        if not name:
            return Response(status_code=404)
        with self._artist_scrape_gate:
            data = covers.fetch_artist_image(name)
        if not data:
            self._artist_scrape_fail_count += 1
            self._artist_scrape_fail_at = time.time()
            self._db.set_kv(miss_field, str(time.time()))
            return Response(status_code=404)
        self._artist_scrape_fail_count = 0
        cache_key = covers.save_image(self._data_dir, f"artist:{artist_key}", data)
        self._db.set_kv(cache_field, cache_key)
        self._db.set_kv(miss_field, "")
        path = covers.image_path(self._data_dir, cache_key)
        return FileResponse(path) if path else Response(status_code=404)

    def api_search(self, request: Request) -> Dict[str, Any]:
        if self._db is None:
            return self._err("插件尚未初始化", 500)
        query = str(request.query_params.get("q") or "").strip()
        try:
            limit = max(1, min(100, int(request.query_params.get("limit") or 40)))
        except ValueError:
            limit = 40
        items = self._db.search(query, limit)
        for item in items:
            item.pop("lyrics", None)
            item["stream_url"] = self._stream_url(item["id"])
            item["cover_url"] = self._cover_url(item.get("album_key") or "")
            item["quality"] = _quality_text(item)
        return self._ok({"items": items})

    def api_search_folders(self, request: Request) -> Dict[str, Any]:
        """按文件夹名搜索本地目录，结果点击后可进入该文件夹。"""
        keyword = str(request.query_params.get("q") or "").strip().casefold()
        if not keyword:
            return self._ok({"items": []})
        roots = [
            os.path.abspath(item)
            for item in (self._config.get("local_dirs") or [])
            if os.path.isdir(item)
        ]
        items: List[Dict[str, Any]] = []
        for root in roots:
            for current, dirnames, filenames in os.walk(root):
                dirnames[:] = [
                    name
                    for name in dirnames
                    if not name.startswith(".") and not _is_system_dir_name(name)
                ]
                rel = os.path.relpath(current, root)
                depth = 0 if rel == "." else rel.count(os.sep) + 1
                if depth >= 6:
                    dirnames[:] = []
                if current == root:
                    continue
                name = os.path.basename(current)
                if keyword not in name.casefold():
                    continue
                count = sum(1 for filename in filenames if metadata.is_audio(filename))
                items.append({"name": name, "path": current, "count": count})
                if len(items) >= 40:
                    return self._ok({"items": items})
        items.sort(key=lambda item: item["name"].casefold())
        return self._ok({"items": items})

    # ------------------------------------------------------------------ 网易云
    def _netease_quality(self) -> str:
        return netease_module.normalize_level(self._config.get("netease_quality"))

    def _netease_track(self, track: Dict[str, Any]) -> Dict[str, Any]:
        """给网易云曲目补上带签名的代理流地址。"""
        item = dict(track)
        track_id = str(item.get("source_id") or "")
        if not track_id:
            return item
        ticket = self._sign(f"netease:{track_id}", ttl=int(self._config.get("stream_token_ttl") or 21600))
        base = (
            f"plugin/MusicPlayer/netease/stream?track_id={quote(track_id, safe='')}"
            f"&ticket={quote(ticket, safe='')}"
        )
        item["stream_base"] = base
        item["stream_url"] = f"{base}&level={self._netease_quality()}"
        return item

    def _netease_tracks(self, items: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        return [self._netease_track(item) for item in items or []]

    def api_netease_status(self, request: Request) -> Dict[str, Any]:
        if self._netease is None:
            return self._err("插件尚未初始化", 500)
        refresh = str(request.query_params.get("refresh") or "") == "1"
        account = self._netease.account(refresh=refresh)
        return self._ok(
            {
                "logged_in": account.get("logged_in"),
                "profile": account.get("profile") or {},
                "quality": self._netease_quality(),
                "quality_options": [
                    {"value": value, "label": label} for value, label in netease_module.LEVELS
                ],
            }
        )

    def api_netease_qr_key(self, request: Request) -> Dict[str, Any]:
        if self._netease is None:
            return self._err("插件尚未初始化", 500)
        try:
            data = self._netease.qr_key()
        except Exception as err:
            return self._err(f"二维码获取失败：{err}")
        if not data:
            return self._err("二维码获取失败，请稍后重试")
        return self._ok(data)

    async def api_netease_qr_check(self, request: Request) -> Dict[str, Any]:
        if self._netease is None:
            return self._err("插件尚未初始化", 500)
        try:
            body = await request.json()
        except Exception:
            return self._err("无效的请求")
        key = str(body.get("key") or "")
        if not key:
            return self._err("缺少二维码 key")
        try:
            data = self._netease.qr_check(key)
        except Exception as err:
            return self._err(f"扫码状态获取失败：{err}")
        if int(data.get("code") or 0) == 803:
            data["profile"] = self._netease.account(refresh=True).get("profile") or {}
            data["logged_in"] = True
        return self._ok(data)

    async def api_netease_captcha_send(self, request: Request) -> Dict[str, Any]:
        if self._netease is None:
            return self._err("插件尚未初始化", 500)
        try:
            body = await request.json()
        except Exception:
            return self._err("无效的请求")
        phone = str(body.get("phone") or "").strip()
        if not phone:
            return self._err("请填写手机号")
        try:
            data = self._netease.send_captcha(phone, str(body.get("countrycode") or "86"))
        except Exception as err:
            return self._err(f"验证码发送失败：{err}")
        if int(data.get("code") or 0) != 200:
            return self._err(str(data.get("message") or "验证码发送失败"))
        return self._ok({"sent": True})

    async def api_netease_captcha_verify(self, request: Request) -> Dict[str, Any]:
        if self._netease is None:
            return self._err("插件尚未初始化", 500)
        try:
            body = await request.json()
        except Exception:
            return self._err("无效的请求")
        phone = str(body.get("phone") or "").strip()
        captcha = str(body.get("captcha") or "").strip()
        if not phone or not captcha:
            return self._err("请填写手机号和验证码")
        try:
            data = self._netease.verify_captcha(phone, captcha, str(body.get("countrycode") or "86"))
        except Exception as err:
            return self._err(f"登录失败：{err}")
        if int(data.get("code") or 0) != 200:
            return self._err(str(data.get("message") or data.get("msg") or "登录失败"))
        return self._ok(
            {
                "logged_in": True,
                "profile": self._netease.account(refresh=True).get("profile") or {},
            }
        )

    async def api_netease_login_cookie(self, request: Request) -> Dict[str, Any]:
        if self._netease is None:
            return self._err("插件尚未初始化", 500)
        try:
            body = await request.json()
        except Exception:
            return self._err("无效的请求")
        cookie_text = str(body.get("cookie") or "").strip()
        if not cookie_text:
            return self._err("请粘贴 Cookie")
        try:
            account = self._netease.login_cookie(cookie_text)
        except Exception as err:
            return self._err(f"登录失败：{err}")
        if not account.get("logged_in"):
            return self._err("Cookie 无效或已过期")
        return self._ok(
            {
                "logged_in": True,
                "profile": account.get("profile") or {},
            }
        )

    def api_netease_logout(self, request: Request) -> Dict[str, Any]:
        if self._netease is not None:
            self._netease.logout()
        return self._ok({"logged_in": False})

    def api_netease_search(self, request: Request) -> Dict[str, Any]:
        if self._netease is None:
            return self._err("插件尚未初始化", 500)
        keyword = str(request.query_params.get("q") or "").strip()
        if not keyword:
            return self._ok({"items": []})
        try:
            limit = max(1, min(50, int(request.query_params.get("limit") or 30)))
        except ValueError:
            limit = 30
        try:
            items = self._netease.search_songs(keyword, limit)
        except Exception as err:
            return self._err(f"网易云搜索失败：{err}")
        return self._ok({"items": self._netease_tracks(items)})

    def api_netease_search_albums(self, request: Request) -> Dict[str, Any]:
        if self._netease is None:
            return self._err("插件尚未初始化", 500)
        keyword = str(request.query_params.get("q") or "").strip()
        if not keyword:
            return self._ok({"items": []})
        try:
            limit = max(1, min(30, int(request.query_params.get("limit") or 12)))
        except ValueError:
            limit = 12
        try:
            items = self._netease.search_albums(keyword, limit)
        except Exception as err:
            return self._err(f"网易云专辑搜索失败：{err}")
        return self._ok({"items": items})

    def api_netease_daily(self, request: Request) -> Dict[str, Any]:
        if self._netease is None:
            return self._err("插件尚未初始化", 500)
        if not self._netease.logged_in():
            return self._err("请先登录网易云")
        try:
            items = self._netease.daily_songs()
        except Exception as err:
            return self._err(f"每日推荐获取失败：{err}")
        return self._ok({"items": self._netease_tracks(items)})

    def api_netease_playlists(self, request: Request) -> Dict[str, Any]:
        if self._netease is None:
            return self._err("插件尚未初始化", 500)
        if not self._netease.logged_in():
            return self._err("请先登录网易云")
        try:
            items = self._netease.user_playlists()
        except Exception as err:
            return self._err(f"歌单获取失败：{err}")
        return self._ok({"items": items, "liked_ids": self._netease.liked_ids()})

    def api_netease_playlist(self, request: Request) -> Dict[str, Any]:
        if self._netease is None:
            return self._err("插件尚未初始化", 500)
        playlist_id = str(request.query_params.get("playlist_id") or "")
        if not playlist_id:
            return self._err("缺少歌单 ID")
        try:
            detail = self._netease.playlist_detail(playlist_id)
        except Exception as err:
            return self._err(f"歌单详情获取失败：{err}")
        detail["tracks"] = self._netease_tracks(detail.get("tracks") or [])
        return self._ok(detail)

    def api_netease_album(self, request: Request) -> Dict[str, Any]:
        if self._netease is None:
            return self._err("插件尚未初始化", 500)
        album_id = str(request.query_params.get("album_id") or "")
        if not album_id:
            return self._err("缺少专辑 ID")
        try:
            detail = self._netease.album_detail(album_id)
        except Exception as err:
            return self._err(f"专辑详情获取失败：{err}")
        detail["tracks"] = self._netease_tracks(detail.get("tracks") or [])
        return self._ok(detail)

    def api_netease_liked(self, request: Request) -> Dict[str, Any]:
        if self._netease is None:
            return self._err("插件尚未初始化", 500)
        if not self._netease.logged_in():
            return self._err("请先登录网易云")
        try:
            ids = self._netease.liked_ids(force=True)
            tracks = self._netease.liked_tracks()
        except Exception as err:
            return self._err(f"我喜欢获取失败：{err}")
        return self._ok({"ids": ids, "items": self._netease_tracks(tracks)})

    async def api_netease_like(self, request: Request) -> Dict[str, Any]:
        if self._netease is None:
            return self._err("插件尚未初始化", 500)
        if not self._netease.logged_in():
            return self._err("请先登录网易云")
        try:
            body = await request.json()
        except Exception:
            return self._err("无效的请求")
        track_id = str(body.get("track_id") or "").replace("netease:", "")
        if not track_id:
            return self._err("缺少歌曲 ID")
        liked = bool(body.get("like"))
        try:
            data = self._netease.like_song(track_id, liked)
        except Exception as err:
            return self._err(f"操作失败：{err}")
        if int(data.get("code") or 0) != 200:
            return self._err(str(data.get("message") or "操作失败"))
        return self._ok({"liked": liked})

    async def api_netease_playlist_add(self, request: Request) -> Dict[str, Any]:
        if self._netease is None:
            return self._err("插件尚未初始化", 500)
        if not self._netease.logged_in():
            return self._err("请先登录网易云")
        try:
            body = await request.json()
        except Exception:
            return self._err("无效的请求")
        playlist_id = str(body.get("playlist_id") or "")
        track_id = str(body.get("track_id") or "").replace("netease:", "")
        if not playlist_id or not track_id:
            return self._err("缺少歌单或歌曲 ID")
        try:
            data = self._netease.playlist_add(playlist_id, track_id)
        except Exception as err:
            return self._err(f"收藏失败：{err}")
        if int(data.get("code") or 0) not in (200, 502):
            return self._err(str(data.get("message") or "收藏失败"))
        return self._ok({"added": True})

    async def api_netease_quality(self, request: Request) -> Dict[str, Any]:
        try:
            body = await request.json()
        except Exception:
            return self._err("无效的请求")
        level = netease_module.normalize_level(body.get("level"))
        merged = config_module.normalize({**self._current_config(), "netease_quality": level})
        self._config = merged
        try:
            self.update_config(merged)
        except Exception as err:
            logger.debug(f"网易云音质保存失败：{err}")
        return self._ok({"quality": level})

    def api_netease_stream(self, request: Request) -> Response:
        """网易云音频代理：带 Range 透传，供网页与投送设备使用。"""
        if self._netease is None:
            return Response(status_code=404)
        track_id = str(request.query_params.get("track_id") or "")
        ticket = str(request.query_params.get("ticket") or "")
        level = netease_module.normalize_level(request.query_params.get("level"))
        if not track_id or not self._verify(ticket, f"netease:{track_id}"):
            logger.warning(f"网易云音频流被拒绝：ticket 校验失败 track={track_id}")
            return Response(status_code=403)
        info = self._netease.song_url(track_id, level)
        url = str(info.get("url") or "")
        if not url:
            logger.warning(f"网易云音频流失败：取不到播放地址 track={track_id} level={level}")
            return Response(status_code=404)
        headers = {
            "User-Agent": netease_module.DESKTOP_UA,
            "Referer": "https://music.163.com/",
        }
        range_header = request.headers.get("range")
        if range_header:
            headers["Range"] = range_header
        try:
            upstream = requests.get(url, headers=headers, stream=True, timeout=(10, 30))
        except Exception as err:
            logger.warning(f"网易云音频流请求失败：track={track_id} level={level} err={err}")
            return Response(status_code=502)
        if upstream.status_code >= 400:
            logger.warning(
                f"网易云音频流上游返回错误：track={track_id} level={level} "
                f"status={upstream.status_code}"
            )
            upstream.close()
            return Response(status_code=upstream.status_code)
        resp_headers: Dict[str, str] = {}
        for name in ("Content-Type", "Content-Length", "Content-Range", "Accept-Ranges", "ETag", "Last-Modified"):
            value = upstream.headers.get(name)
            if value:
                resp_headers[name] = value
        resp_headers.setdefault("Accept-Ranges", "bytes")
        resp_headers["Cache-Control"] = "no-store"

        def iter_stream():
            try:
                for chunk in upstream.iter_content(chunk_size=64 * 1024):
                    if chunk:
                        yield chunk
            finally:
                upstream.close()

        return StreamingResponse(
            iter_stream(),
            status_code=upstream.status_code,
            headers=resp_headers,
        )

    def api_tracks(self, request: Request) -> Dict[str, Any]:
        """按曲目 ID 批量读取详情，供「我的收藏」使用。"""
        if self._db is None:
            return self._err("插件尚未初始化", 500)
        raw = str(request.query_params.get("ids") or "")
        ids = [item.strip() for item in raw.split(",") if item.strip()]
        items = []
        for track_id in ids[:500]:
            # 网易云曲目不在本地库，直接按 id 重新签发一次代理流地址
            if track_id.startswith("netease:"):
                if self._netease is None:
                    continue
                source_id = track_id.split(":", 1)[1]
                if not source_id:
                    continue
                items.append(
                    self._netease_track(
                        {"id": track_id, "source": "netease", "source_id": source_id}
                    )
                )
                continue
            row = self._db.get_track(track_id)
            if not row:
                continue
            row.pop("lyrics", None)
            row["stream_url"] = self._stream_url(row["id"])
            row["cover_url"] = self._cover_url(str(row.get("album_key") or ""))
            row["quality"] = _quality_text(row)
            items.append(row)
        return self._ok({"items": items})

    # ------------------------------------------------------------------ 封面
    def api_cover(self, request: Request) -> Response:
        album_key = str(request.query_params.get("album_key") or "")
        ticket = str(request.query_params.get("ticket") or "")
        if not album_key or self._db is None or not self._verify(ticket, f"cover:{album_key}"):
            return Response(status_code=403)
        album = self._db.get_album(album_key)
        if not album:
            return Response(status_code=404)
        cover_key = str(album.get("cover_key") or "")

        if cover_key:
            path = covers.image_path(self._data_dir, cover_key)
            if path:
                return FileResponse(path)
            cover_key = ""

        if self._config.get("online_cover"):
            path = self._online_cover(album)
            if path:
                return FileResponse(path)
        return Response(status_code=404)

    # ------------------------------------------------------------------ 数据库维护
    def api_database_clear(self) -> Dict[str, Any]:
        if self._db is None:
            return self._err("插件尚未初始化", 500)
        self._db.reset_all()
        logger.info("音乐库数据库已清空")
        return self._ok({"cleared": True})

    # ------------------------------------------------------------------ 手动封面
    def api_cover_candidates(self, request: Request) -> Dict[str, Any]:
        if self._db is None:
            return self._err("插件尚未初始化", 500)
        album_key = str(request.query_params.get("album_key") or "")
        query = str(request.query_params.get("q") or "").strip()
        album = self._db.get_album(album_key) if album_key else None
        if not query and album:
            query = f"{album.get('album_artist') or ''} {album.get('title') or ''}".strip()
        if not query:
            return self._err("缺少搜索关键词")
        return self._ok({"items": covers.search_cover_candidates(query)})

    async def api_cover_apply(self, request: Request) -> Dict[str, Any]:
        try:
            body = await request.json()
        except Exception:
            return self._err("无效的请求")
        album_key = str(body.get("album_key") or "")
        url = str(body.get("url") or "")
        if not album_key or not url.startswith(("http://", "https://")):
            return self._err("缺少封面地址")
        album = self._db.get_album(album_key)
        if not album:
            return self._err("专辑不存在", 404)
        data = covers.download_image(url)
        if not data:
            return self._err("封面下载失败")
        key = covers.save_image(self._data_dir, f"manual:{album_key}", data)
        self._db.update_album_art(album_key, cover_key=key)
        self._db.cache_set(f"cover:{album_key}", "cover", {"path": key})
        logger.info(f"手动封面已应用：{album_key}")
        return self._ok({"cover_key": key})

    def _lyric_fetch_names(self, preferred: str = "") -> List[str]:
        """歌词抓取顺序：优先候选来源，再按设置里的歌词来源兜底。"""
        names: List[str] = []
        if preferred in ("netease", "qq"):
            names.append(preferred)
        for name in self._config.get("lyric_sources") or ["netease", "qq", "lrclib"]:
            if name not in names:
                names.append(name)
        return names

    def api_match_preview(self, request: Request) -> Dict[str, Any]:
        """预览候选歌曲的歌词与翻译，便于应用前确认。"""
        title = str(request.query_params.get("title") or "").strip()
        artist = str(request.query_params.get("artist") or "").strip()
        preferred = str(request.query_params.get("source") or "").lower()
        if not title:
            return self._err("缺少歌曲名")
        text = ""
        translated = ""
        source = ""
        for name in self._lyric_fetch_names(preferred):
            if name == "netease":
                result = lyrics_module.fetch_netease_lyrics(title, artist)
            elif name == "qq":
                result = lyrics_module.fetch_qq_lyrics(title, artist)
            elif name == "lrclib":
                result = lyrics_module.fetch_lrclib(title, artist)
            else:
                continue
            if result.get("lyrics"):
                text = str(result["lyrics"])
                translated = str(result.get("translated") or "")
                source = str(result.get("source") or name)
                break
        return self._ok(
            {
                "has_lyrics": bool(text),
                "has_translation": bool(translated),
                "source": source,
                "lyrics": text[:4000],
                "translated": translated[:4000],
            }
        )

    async def api_match_writeback(self, request: Request) -> Dict[str, Any]:
        try:
            body = await request.json()
        except Exception:
            return self._err("无效的请求")
        track_id = str(body.get("track_id") or "")
        track = self._db.get_track(track_id) if track_id else None
        if not track:
            return self._err("曲目不存在", 404)
        if track.get("source") != "local":
            return self._err("只有本地文件支持写回")
        path = str(track.get("path") or "")
        if not os.path.isfile(path):
            return self._err("歌曲文件不存在")

        cover_data = None
        cover_mime = "image/jpeg"
        cover_key = str(track.get("cover_key") or "")
        if cover_key:
            image_path = covers.image_path(self._data_dir, cover_key)
            if image_path:
                cover_mime = "image/png" if image_path.lower().endswith(".png") else "image/jpeg"
                try:
                    with open(image_path, "rb") as handle:
                        cover_data = handle.read()
                except OSError:
                    cover_data = None

        ok, message = metadata.write_tags(
            path,
            title=str(track.get("title") or ""),
            artist=str(track.get("artist") or ""),
            album=str(track.get("album") or ""),
            album_artist=str(track.get("album_artist") or ""),
            cover=cover_data,
            cover_mime=cover_mime,
            lyrics=str(track.get("lyrics") or ""),
            lyrics_translation=str(track.get("lyrics_translation") or ""),
        )
        if not ok:
            return self._err(f"写回失败：{message}")
        try:
            stat = os.stat(path)
            self._db.update_track_file_state(track_id, stat.st_mtime, stat.st_size)
        except OSError:
            pass
        # 写回后再次确认数据库里的匹配歌词与翻译，避免扫描并发时被旧内嵌歌词覆盖
        self._db.set_track_lyrics(
            track_id,
            str(track.get("lyrics") or ""),
            str(track.get("lyrics_translation") or ""),
        )
        logger.info(f"匹配结果已写回文件：{os.path.basename(path)}")
        return self._ok(
            {
                "written": True,
                "lyrics_written": not bool(message),
                "message": message,
            }
        )

    # ------------------------------------------------------------------ 本地文件夹浏览
    def api_folders(self, request: Request) -> Dict[str, Any]:
        if self._db is None:
            return self._err("插件尚未初始化", 500)
        roots = [
            os.path.abspath(item)
            for item in (self._config.get("local_dirs") or [])
            if os.path.isdir(item) and not _is_system_dir_name(os.path.basename(os.path.abspath(item)))
        ]
        if not roots:
            return self._err("尚未配置本地音乐目录")
        if str(request.query_params.get("flat") or "") == "1":
            try:
                offset = max(0, int(request.query_params.get("offset") or 0))
                limit = max(1, min(1000, int(request.query_params.get("limit") or 300)))
            except ValueError:
                offset, limit = 0, 300
            tracks = []
            for row in self._db.local_tracks_page(offset, limit):
                row.pop("lyrics", None)
                row["stream_url"] = self._stream_url(row["id"])
                row["cover_url"] = self._cover_url(str(row.get("album_key") or ""))
                row["quality"] = _quality_text(row)
                tracks.append(row)
            return self._ok(
                {
                    "path": "",
                    "parent": "",
                    "roots": roots,
                    "dirs": [],
                    "tracks": tracks,
                    "total": self._db.local_track_count(),
                    "offset": offset,
                    "limit": limit,
                }
            )
        target = os.path.abspath(str(request.query_params.get("path") or "").strip() or roots[0])
        root = next((item for item in roots if _is_under(target, item)), "")
        if not root:
            return self._err("目录不在音乐库范围内", 403)
        # 群晖 @eaDir / #recycle 等系统目录不可进入：自动退回到最近的正常上级目录
        keep: List[str] = []
        for part in os.path.relpath(target, root).split(os.sep):
            if part in ("", "."):
                continue
            if _is_system_dir_name(part):
                break
            keep.append(part)
        target = os.path.join(root, *keep) if keep else root
        if not os.path.isdir(target):
            return self._err("目录不存在", 404)

        counts, direct = self._db.folder_listing(target)
        dirs = []
        try:
            for name in sorted(os.listdir(target)):
                full = os.path.join(target, name)
                # 只展示真正包含曲目的子目录，过滤 @eaDir、隐藏目录和空目录
                if not os.path.isdir(full) or _is_system_dir_name(name):
                    continue
                count = counts.get(name, 0)
                if count <= 0:
                    continue
                dirs.append({"name": name, "path": full, "count": count})
        except OSError:
            pass

        tracks = []
        for row in direct:
            row.pop("lyrics", None)
            row["stream_url"] = self._stream_url(row["id"])
            row["cover_url"] = self._cover_url(str(row.get("album_key") or ""))
            row["quality"] = _quality_text(row)
            tracks.append(row)

        parent = os.path.dirname(os.path.abspath(target))
        if not any(_is_under(parent, root) for root in roots) or os.path.abspath(parent) == os.path.abspath(target):
            parent = ""
        return self._ok({"path": target, "parent": parent, "roots": roots, "dirs": dirs, "tracks": tracks})

    # ------------------------------------------------------------------ 歌曲匹配
    def api_match_candidates(self, request: Request) -> Dict[str, Any]:
        if self._db is None:
            return self._err("插件尚未初始化", 500)
        track_id = str(request.query_params.get("track_id") or "")
        query = str(request.query_params.get("q") or "").strip()
        track = self._db.get_track(track_id) if track_id else None
        if not query and track:
            query = f"{track.get('title') or ''} {track.get('artist') or ''}".strip()
        if not query:
            return self._err("缺少搜索关键词")
        source = str(request.query_params.get("source") or "all").lower()
        if source not in ("all", "netease", "itunes", "qq"):
            source = "all"
        return self._ok({"items": lyrics_module.search_song_candidates(query, source=source)})

    async def api_match_apply(self, request: Request) -> Dict[str, Any]:
        try:
            body = await request.json()
        except Exception:
            return self._err("无效的请求")
        track_id = str(body.get("track_id") or "")
        track = self._db.get_track(track_id) if track_id else None
        if not track:
            return self._err("曲目不存在", 404)

        title = str(body.get("title") or track.get("title") or "").strip()
        title_zh = str(body.get("title_zh") or "").strip()
        artist = str(body.get("artist") or track.get("artist") or "").strip()
        album = str(body.get("album") or title).strip()
        cover_url = str(body.get("cover_url") or "")
        match_source = str(body.get("source") or "").strip().lower()
        if match_source not in ("netease", "qq", "itunes"):
            match_source = ""
        fallback = os.path.dirname(str(track.get("path") or "")) or track_id
        if str(track.get("source") or "") == "local":
            # 与扫描时的归组规则保持一致，匹配后能并回同一张专辑
            album_key = f"album|{' '.join(album.split()).casefold()}"
        else:
            album_key = metadata.make_album_key(album, artist, fallback)
        artist_key = metadata.make_artist_key(artist, artist)

        cover_key = str(track.get("cover_key") or "")
        if cover_url.startswith(("http://", "https://")):
            data = covers.download_image(cover_url)
            if data:
                cover_key = covers.save_image(self._data_dir, f"match:{album_key}", data)

        text = ""
        translated = ""
        lyric_source = ""
        for name in self._lyric_fetch_names(match_source):
            if name == "netease":
                result = lyrics_module.fetch_netease_lyrics(title, artist)
            elif name == "qq":
                result = lyrics_module.fetch_qq_lyrics(title, artist)
            elif name == "lrclib":
                result = lyrics_module.fetch_lrclib(title, artist, album, float(track.get("duration") or 0))
            else:
                continue
            if result.get("lyrics"):
                text = str(result["lyrics"])
                translated = str(result.get("translated") or "")
                lyric_source = str(result.get("source") or name)
                break

        self._db.update_track_meta(track_id, title, artist, album, artist, album_key, artist_key, cover_key, title_zh)
        self._db.set_track_match_source(track_id, match_source)
        if cover_key:
            # 强制更新专辑海报，避免沿用旧封面
            self._db.update_album_art(album_key, cover_key=cover_key)
        lyric_cache_key = f"lyrics:{track_id}"
        if text:
            # 匹配到的歌词与翻译写入曲目记录，重新打开时优先展示，而不是旧内嵌歌词
            self._db.set_track_lyrics(track_id, text, translated)
            self._db.cache_set(
                lyric_cache_key, "lyrics",
                {"lyrics": text, "translated": translated, "source": lyric_source},
            )
        else:
            self._db.set_track_lyrics(track_id, "")
            self._db.cache_delete(lyric_cache_key)
        self._db.rebuild_albums()
        logger.info(f"歌曲匹配已应用：{title} - {artist}（{lyric_source or '无歌词'}）")
        return self._ok(
            {
                "track_id": track_id,
                "title": title,
                "title_zh": title_zh,
                "artist": artist,
                "album": album,
                "album_key": album_key,
                "cover_url": self._cover_url(album_key),
                "cover_key": cover_key,
                "lyrics": text,
                "translated": translated,
                "lyric_source": lyric_source,
                "match_source": match_source,
                "match_source_label": {
                    "netease": "网易云",
                    "qq": "QQ 音乐",
                    "itunes": "iTunes",
                }.get(match_source, ""),
            }
        )

    def _online_cover(self, album: Dict[str, Any]) -> Optional[str]:
        album_key = str(album.get("album_key") or "")
        if not album_key:
            return None
        cache_key = f"cover:{album_key}"
        cached = self._db.cache_get(cache_key, max_age=120 * 86400)
        if isinstance(cached, dict) and cached.get("path"):
            path = covers.image_path(self._data_dir, str(cached["path"]))
            if path:
                return path
        # 旧版本写入的 failed 标记不再拦截重试
        title = str(album.get("title") or "")
        artist = str(album.get("album_artist") or "")
        data = covers.fetch_itunes_cover(title, artist) or covers.fetch_netease_cover(title, artist)
        if not data:
            # 失败不写缓存，网络恢复或更换来源后可立即重试
            return None
        key = covers.save_image(self._data_dir, f"online:{album_key}", data, "image/jpeg")
        self._db.update_album_art(album_key, cover_key=key)
        self._db.cache_set(cache_key, "cover", {"path": key})
        return covers.image_path(self._data_dir, key)

    # ------------------------------------------------------------------ 歌词
    def api_lyrics(self, request: Request) -> Dict[str, Any]:
        if self._db is None:
            return self._err("插件尚未初始化", 500)
        track_id = str(request.query_params.get("track_id") or "")
        # 网易云在线歌曲：直接按在线 ID 取歌词与翻译
        if track_id.startswith("netease:") and self._netease is not None:
            song_id = track_id.split(":", 1)[1]
            cache_key = f"netease_lyrics:{song_id}"
            cached: Any = None
            try:
                cached = self._db.cache_get(cache_key, max_age=180 * 86400)
            except Exception:
                cached = None
            data: Dict[str, Any] = {}
            try:
                data = self._netease.lyrics(song_id)
            except Exception as err:
                # 网易云偶尔风控/超时：有缓存就沿用上次的歌词，不要变成“暂无歌词”
                logger.debug(f"网易云歌词获取失败（{song_id}）：{err}")
            text = str(data.get("lyrics") or "")
            translated = str(data.get("translated") or "")
            if not text and isinstance(cached, dict):
                text = str(cached.get("lyrics") or "")
                translated = str(cached.get("translated") or "")
            elif text:
                try:
                    self._db.cache_set(
                        cache_key, "netease_lyrics", {"lyrics": text, "translated": translated}
                    )
                except Exception:
                    pass
            return self._ok(
                {
                    "lyrics": text,
                    "translated": translated,
                    "synced": lyrics_module.is_synced(text),
                    "source": "netease",
                    "source_label": "在线 · 网易云",
                }
            )
        track = self._db.get_track(track_id) if track_id else None
        if not track:
            return self._err("曲目不存在", 404)
        source_mode = str(request.query_params.get("source") or "auto").lower()
        if source_mode not in ("auto", "local", "online"):
            source_mode = "auto"

        text = ""
        translated = ""
        source = ""
        if source_mode in ("auto", "local"):
            text = str(track.get("lyrics") or "")
            if text:
                source = "embedded"
                # 匹配时一并保存的翻译随主歌词返回，重开歌曲仍保持双语
                translated = str(track.get("lyrics_translation") or "")
            if not text and track.get("source") == "local":
                path = str(track.get("path") or "")
                detail = lyrics_module.find_local_lyrics_detail(
                    os.path.dirname(path),
                    os.path.splitext(os.path.basename(path))[0],
                    str(track.get("title") or ""),
                    str(track.get("artist") or ""),
                )
                text = str(detail.get("lyrics") or "")
                if text:
                    source = "sidecar"

        if not text and source_mode in ("auto", "online") and self._config.get("online_lyrics"):
            cache_key = f"lyrics:{track_id}"
            cached = self._db.cache_get(cache_key, max_age=90 * 86400)
            if isinstance(cached, dict):
                text = str(cached.get("lyrics") or "")
                translated = str(cached.get("translated") or "")
                if text:
                    source = str(cached.get("source") or "online")
            if not text:
                title = str(track.get("title") or "")
                artist = str(track.get("artist") or "")
                album = str(track.get("album") or "")
                duration = float(track.get("duration") or 0)
                for name in self._lyric_fetch_names(str(track.get("match_source") or "")):
                    if name == "netease":
                        result = lyrics_module.fetch_netease_lyrics(title, artist)
                    elif name == "qq":
                        result = lyrics_module.fetch_qq_lyrics(title, artist)
                    elif name == "lrclib":
                        result = lyrics_module.fetch_lrclib(title, artist, album, duration)
                    else:
                        continue
                    if not result.get("lyrics"):
                        continue
                    text = str(result["lyrics"])
                    translated = str(result.get("translated") or "")
                    source = str(result.get("source") or name)
                    self._db.cache_set(
                        cache_key, "lyrics",
                        {"lyrics": text, "translated": translated, "source": source},
                    )
                    break

        source_labels = {
            "embedded": "内嵌歌词",
            "sidecar": "本地歌词",
            "netease": "在线 · 网易云",
            "qq": "在线 · QQ 音乐",
            "lrclib": "在线 · LRCLIB",
        }
        source_label = source_labels.get(source, "在线歌词" if source else "")
        if source == "embedded" and track.get("match_source"):
            # 写入过匹配歌词的内嵌歌词，明确标成本地已匹配，避免误以为是旧歌词
            source_label = "本地歌词（已匹配）"
        return self._ok(
            {
                "lyrics": text,
                "translated": translated,
                "synced": lyrics_module.is_synced(text),
                "source": source,
                "source_label": source_label,
            }
        )

    # ------------------------------------------------------------------ 音频流
    def api_playback_info(self, request: Request) -> Dict[str, Any]:
        """返回网页播放会直出还是转码，供播放页展示当前音质状态。"""
        if self._db is None:
            return self._err("插件尚未初始化", 500)
        track_id = str(request.query_params.get("track_id") or "")
        # 网易云在线歌曲没有本地文件，直接按在线直出返回，避免误报曲目不存在
        if track_id.startswith("netease:"):
            return self._ok(
                {
                    "mode": "direct",
                    "codec": "",
                    "source_codec": "netease",
                    "mime": "audio/mpeg",
                    "bitrate": 0,
                    "forced": False,
                    "online": True,
                }
            )
        track = self._db.get_track(track_id) if track_id else None
        if not track:
            return self._err("曲目不存在", 404)
        force = str(request.query_params.get("force") or "") == "1"
        info = self._local_playback_plan(track, force)
        info["track_id"] = track_id
        return self._ok(info)

    def _local_playback_plan(self, track: Dict[str, Any], force: bool = False) -> Dict[str, Any]:
        """直出与转码共用同一套判断，避免页面显示和实际输出不一致。"""
        path = str(track.get("path") or "")
        ext = metadata.ext_of(path)
        source_codec = str(track.get("codec") or ext.lstrip(".") or "").lower()
        mode = str(self._config.get("transcode_codec") or "auto")
        if mode == "auto" and metadata.is_browser_playable(path) and not force:
            return {
                "mode": "direct",
                "codec": source_codec,
                "source_codec": source_codec,
                "mime": metadata.MIME_BY_EXT.get(ext, "application/octet-stream"),
                "bitrate": 0,
                "forced": False,
            }
        codec = "aac" if mode == "aac" else "flac"
        bitrate = int(self._config.get("transcode_bitrate") or 320)
        return {
            "mode": "transcode",
            "codec": codec,
            "source_codec": source_codec,
            "mime": "audio/mp4" if codec == "aac" else "audio/flac",
            "bitrate": bitrate,
            "forced": bool(force),
        }

    def api_stream(self, request: Request) -> Response:
        if self._db is None:
            return Response(status_code=404)
        track_id = str(request.query_params.get("track_id") or "")
        ticket = str(request.query_params.get("ticket") or "")
        if not track_id or not self._verify(ticket, f"stream:{track_id}"):
            logger.warning(f"音频流被拒绝：ticket 校验失败 track={track_id}")
            return Response(status_code=403)
        track = self._db.get_track(track_id)
        if not track:
            logger.warning(f"音频流失败：本地曲目不存在 track={track_id}")
            return Response(status_code=404)
        force = str(request.query_params.get("force") or "") == "1"
        return self._local_stream(track, force)

    def _local_stream(self, track: Dict[str, Any], force: bool = False) -> Response:
        path = str(track.get("path") or "")
        if not path or not os.path.isfile(path):
            logger.warning(f"音频流失败：文件不存在 track={track.get('id')} path={path}")
            return Response(status_code=404)
        plan = self._local_playback_plan(track, force)
        if plan["mode"] == "direct":
            return FileResponse(path, media_type=str(plan["mime"]), filename=os.path.basename(path))
        codec = str(plan["codec"])
        ffmpeg = stream_module.resolve_ffmpeg(str(self._config.get("ffmpeg_path") or ""))
        if not ffmpeg:
            logger.warning("未找到 ffmpeg，无法转码")
            return JSONResponse(status_code=500, content={"success": False, "message": "容器内未找到 ffmpeg"})
        output = stream_module.transcode_cached(
            ffmpeg, path, self._data_dir, codec, int(plan["bitrate"])
        )
        stream_module.prune_cache(self._data_dir, int(self._config.get("cache_max_mb") or 2048))
        if not output:
            logger.warning(
                f"音频转码失败 track={track.get('id')} codec={codec} "
                f"bitrate={plan.get('bitrate')} path={path}"
            )
            return JSONResponse(status_code=500, content={"success": False, "message": "转码失败"})
        media_type = "audio/flac" if codec == "flac" else "audio/mp4"
        return FileResponse(output, media_type=media_type)


def _is_under(path: str, root: str) -> bool:
    """判断路径是否位于指定根目录内。"""
    try:
        return os.path.commonpath([os.path.abspath(path), os.path.abspath(root)]) == os.path.abspath(root)
    except ValueError:
        return False


# 群晖/威联通/Windows 的系统与回收站目录，浏览时不展示、也不允许进入
_SYSTEM_DIR_NAMES = {
    "@eadir",
    "@tmp",
    "@recycle",
    "#recycle",
    "#snapshot",
    "@recently-snapshot",
    "$recycle.bin",
    "system volume information",
    "lost+found",
    "recycle",
}


def _is_system_dir_name(name: str) -> bool:
    """判断目录名是否为系统目录（@eaDir、#recycle、隐藏目录等）。"""
    lowered = str(name or "").strip().lower()
    if not lowered:
        return False
    if lowered.startswith(".") or lowered.startswith("@") or lowered.startswith("#"):
        return True
    return lowered in _SYSTEM_DIR_NAMES


def _subnet_from_base(base: str) -> str:
    """从 API 基址推导 /24 扫描网段。"""
    try:
        host = urlparse(str(base or "")).hostname or ""
        ip = ipaddress.ip_address(host)
        if ip.version == 4:
            return str(ipaddress.ip_network(f"{ip}/24", strict=False))
    except Exception:
        return ""
    return ""


def _quality_text(track: Dict[str, Any]) -> str:
    """列表里只展示格式（FLAC/MP3 等），把行宽留给歌名。"""
    codec = str(track.get("codec") or "").upper()
    if codec:
        return codec
    bitrate = int(track.get("bitrate") or 0)
    return f"{bitrate // 1000}kbps" if bitrate else ""
