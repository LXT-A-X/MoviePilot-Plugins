"""
DLNA 投送会话：服务端为唯一权威，负责进度轮询与自动切歌。
"""
from __future__ import annotations

import json
import threading
import time
from typing import Any, Dict, List, Optional

try:
    from app.sdk.logging import logger
except Exception:  # pragma: no cover
    import logging

    logger = logging.getLogger(__name__)

from . import cast as cast_module


class CastSession:
    """把投送状态持久化到插件 KV，并在 device 模式下轮询设备。"""

    def __init__(self, plugin: Any) -> None:
        self._plugin = plugin
        self._lock = threading.RLock()
        self._stop = threading.Event()
        self._thread: Optional[threading.Thread] = None
        self.state: Dict[str, Any] = {
            "output": "web",
            "device_udn": "",
            "device_name": "",
            "queue": [],
            "index": -1,
            # 设备上真正加载的曲目，用于识别「切歌没生效」
            "device_track_id": "",
            # 暂停时记录的位置，部分设备暂停后会把 RelTime 清零
            "resume_position": 0.0,
            # 后台续播线程的令牌，暂停/切歌时置空让其退出
            "resume_token": "",
            # 当前投送媒体地址与 DIDL，恢复播放时可直接重设
            "cast_media_url": "",
            "cast_media_xml": "",
            # 延后跳转的令牌，暂停/切歌时置空让旧任务退出
            "seek_token": "",
            # 延后跳转的目标秒数：跳转生效前设备会先报 0~2 秒，用目标位置顶住进度
            "seek_target": 0.0,
            # 最近一次自动切歌时间，避免设备重复回报结束状态时连跳多首
            "auto_next_at": 0.0,
            # 临近结尾时的快速监听线程令牌（按曲目 ID）
            "end_watch_token": "",
            "shuffle_seed": 0,
            "position_sec": 0.0,
            # 位置采样时刻（设备 clock），用于前端外推，避免歌词/进度滞后
            "position_sampled_at": 0.0,
            "duration_sec": 0.0,
            "transport_state": "STOPPED",
            "effective_codec": "direct",
            "effective_bitrate": 0,
            "device_volume": 50,
            "play_mode": "list",
            "updated_at": time.time(),
            "pretranscode_window": [],
            "last_error": "",
        }
        self.load()

    # ------------------------------------------------------------------ 持久化
    def load(self) -> None:
        try:
            db = self._plugin._db
            raw = db.get_kv("cast_session") if db else None
            if raw:
                data = json.loads(raw) if isinstance(raw, str) else raw
                if isinstance(data, dict):
                    self.state.update(data)
        except Exception as err:
            logger.debug(f"读取投送会话失败：{err}")
        self._normalize_index()

    def _normalize_index(self) -> None:
        """校验队列与索引：索引 0 必须被正确保留，空队列用 -1。"""
        queue = self.state.get("queue")
        if not isinstance(queue, list):
            queue = []
        self.state["queue"] = [str(item) for item in queue]
        try:
            index = int(self.state.get("index", -1))
        except (TypeError, ValueError):
            index = -1
        if not queue:
            index = -1
        elif not 0 <= index < len(queue):
            index = 0
        self.state["index"] = index

    def save(self) -> None:
        try:
            self.state["updated_at"] = time.time()
            db = self._plugin._db
            if db:
                db.set_kv("cast_session", json.dumps(self.state, ensure_ascii=False))
        except Exception as err:
            logger.debug(f"保存投送会话失败：{err}")

    def snapshot(self) -> Dict[str, Any]:
        with self._lock:
            return dict(self.state)

    # ------------------------------------------------------------------ 线程
    def start(self) -> None:
        self.stop()
        self._stop = threading.Event()
        self._thread = threading.Thread(target=self._loop, name="MusicPlayer-CastSession", daemon=True)
        self._thread.start()

    def stop(self) -> None:
        self._stop.set()
        thread = self._thread
        self._thread = None
        if thread and thread.is_alive():
            thread.join(timeout=2)

    def _loop(self) -> None:
        while not self._stop.wait(1.0):
            try:
                interval = max(1, int(self._plugin._config.get("cast_poll_interval") or 5))
                if time.time() - float(self.state.get("updated_at") or 0) < interval:
                    continue
                if self.state.get("output") != "device":
                    continue
                self.poll_once()
            except Exception as err:
                logger.debug(f"投送轮询失败：{err}")

    # ------------------------------------------------------------------ 状态
    def set_output(
        self, output: str, device: Optional[Dict[str, Any]] = None, clear: bool = False
    ) -> None:
        with self._lock:
            self.state["output"] = "device" if output == "device" else "web"
            if device:
                self.state["device_udn"] = device.get("udn") or ""
                self.state["device_name"] = device.get("name") or ""
            if output != "device":
                self.state["transport_state"] = "STOPPED"
            if clear:
                # 清除播放：连同队列一起清空，避免重新进入插件时恢复旧歌
                self.state["queue"] = []
                self.state["index"] = -1
                self.state["position_sec"] = 0.0
                self.state["duration_sec"] = 0.0
                self.state["transport_state"] = "STOPPED"
                self.state["pretranscode_window"] = []
                self.state["last_error"] = ""
            self.save()

    def set_queue(self, queue: List[str], index: int = 0, shuffle_seed: int = 0) -> None:
        with self._lock:
            ids = [str(item) for item in (queue or [])]
            self.state["queue"] = ids
            if not ids:
                self.state["index"] = -1
            else:
                try:
                    safe_index = int(index)
                except (TypeError, ValueError):
                    safe_index = 0
                self.state["index"] = max(0, min(safe_index, len(ids) - 1))
            self.state["shuffle_seed"] = int(shuffle_seed or 0)
            self.save()

    def mark_playing(
        self, track: Dict[str, Any], index: int, position: float, codec: str, bitrate: int = 0
    ) -> None:
        with self._lock:
            self.state["index"] = int(index)
            self.state["position_sec"] = float(position or 0)
            self.state["position_sampled_at"] = time.time()
            self.state["duration_sec"] = float(track.get("duration") or 0)
            self.state["transport_state"] = "PLAYING"
            self.state["effective_codec"] = codec
            self.state["effective_bitrate"] = int(bitrate or 0) if codec != "direct" else 0
            self.state["last_error"] = ""
            # 换歌后旧的结尾监听线程必须失效
            self.state["end_watch_token"] = ""
            self.save()

    def update_position(self, position: float, duration: float, transport_state: str) -> None:
        with self._lock:
            self.state["position_sec"] = float(position or 0)
            self.state["position_sampled_at"] = time.time()
            if duration:
                self.state["duration_sec"] = float(duration)
            self.state["transport_state"] = transport_state or "STOPPED"
            self.state["updated_at"] = time.time()
            self.save()

    def current_track_id(self) -> str:
        queue = self.state.get("queue") or []
        raw_index = self.state.get("index", -1)
        try:
            index = int(raw_index)
        except (TypeError, ValueError):
            return ""
        # 注意：这里不能用 `index or -1`，索引 0 会被误判成 -1
        if 0 <= index < len(queue):
            return str(queue[index] or "")
        return ""

    # ------------------------------------------------------------------ 轮询
    def poll_once(self, timeout: float = 6.0) -> None:
        device = self._plugin._find_cast_device(str(self.state.get("device_udn") or ""))
        if not device:
            return
        info = cast_module.get_transport_info(device, timeout=timeout)
        if not info.get("ok"):
            return
        transport = str(info.get("CurrentTransportState") or "STOPPED")
        prev_transport = str(self.state.get("transport_state") or "").upper()
        try:
            prev_position = float(self.state.get("position_sec") or 0)
        except (TypeError, ValueError):
            prev_position = 0.0
        position_info = cast_module.get_position_info(device, timeout=timeout)
        position = cast_module.position_seconds(position_info)
        duration = cast_module.duration_seconds(position_info) or float(self.state.get("duration_sec") or 0)
        try:
            level = cast_module.get_volume(device)
            if level is not None:
                self.state["device_volume"] = level
        except Exception:
            pass
        seek_token = str(self.state.get("seek_token") or "")
        try:
            seek_target = float(self.state.get("seek_target") or 0)
        except (TypeError, ValueError):
            seek_target = 0.0
        if seek_token and seek_target > 0 and position < seek_target - 3:
            # 跳转还没生效：设备刚重投会先报 0~2 秒，不能把这个值当成播放进度
            with self._lock:
                self.state["transport_state"] = transport or "STOPPED"
                self.state["position_sampled_at"] = time.time()
                if duration:
                    self.state["duration_sec"] = float(duration)
                self.state["updated_at"] = time.time()
                self.save()
        else:
            self.update_position(position, duration, transport)
        logger.debug(
            f"投送轮询 transport={transport} position={position:.1f} duration={duration:.1f} "
            f"index={self.state.get('index')} last_error={self.state.get('last_error') or '-'}"
        )

        if transport in ("STOPPED", "PAUSED_PLAYBACK", "PAUSED", "NO_MEDIA_PRESENT") and duration > 0:
            # 设备不会自动接下一首；播完后可能报 STOPPED，也可能报 PAUSED 并把进度清零
            ended = position >= duration - 3
            reset_after_play = position < 1 and prev_transport in ("PLAYING", "TRANSITIONING")
            if ended or reset_after_play:
                # 防止设备连续回报相同结束状态时重复触发
                last_auto = float(self.state.get("auto_next_at") or 0)
                if time.time() - last_auto > 3:
                    self.state["auto_next_at"] = time.time()
                    self.save()
                    try:
                        self._plugin._cast_auto_next()
                    except Exception as err:
                        logger.warning(f"自动切歌失败：{err}")
        elif transport in ("PLAYING", "TRANSITIONING") and duration > 10:
            # 有些设备播完会自己从 0 重新循环同一首，状态一直是 PLAYING；
            # 检测到“上一刻接近结尾、下一刻回到开头”就当作播完，按播放模式切歌
            wrapped = prev_position >= duration - 5 and position < 5
            mode = str(self.state.get("play_mode") or "list")
            if wrapped and mode != "single":
                last_auto = float(self.state.get("auto_next_at") or 0)
                if time.time() - last_auto > 3:
                    self.state["auto_next_at"] = time.time()
                    self.save()
                    logger.debug(
                        f"检测到设备自动循环（{prev_position:.0f}->{position:.0f}），切下一首"
                    )
                    try:
                        self._plugin._cast_auto_next()
                    except Exception as err:
                        logger.warning(f"自动切歌失败：{err}")

        # 临近结尾：部分音箱播完不会报 STOPPED，而是把进度打回 0 重播同一首；
        # 起一个 0.35s 的快速监听线程，在回绕前就切歌，避免重播一两秒。
        if transport in ("PLAYING", "TRANSITIONING") and duration > 10:
            mode = str(self.state.get("play_mode") or "list")
            track_id = self.current_track_id()
            remaining = duration - position
            if (
                mode != "single"
                and track_id
                and 0 < remaining <= 12
                and str(self.state.get("end_watch_token") or "") != track_id
            ):
                self.state["end_watch_token"] = track_id
                self.save()
                threading.Thread(
                    target=self._end_watch_worker,
                    args=(device, track_id, duration),
                    name="MusicPlayer-CastEndWatch",
                    daemon=True,
                ).start()

    def _end_watch_worker(
        self, device: Dict[str, Any], track_id: str, duration: float
    ) -> None:
        """在曲目最后十来秒快速采样，接近结束就切歌，抢在设备自动重播之前。"""
        prev_position = 0.0
        deadline = time.time() + min(max(duration, 30.0), 1800.0) + 20
        while time.time() < deadline and not self._stop.is_set():
            if str(self.state.get("end_watch_token") or "") != track_id:
                return
            if self.state.get("output") != "device" or self.current_track_id() != track_id:
                self.state["end_watch_token"] = ""
                self.save()
                return
            if str(self.state.get("play_mode") or "list") == "single":
                self.state["end_watch_token"] = ""
                self.save()
                return
            try:
                info = cast_module.get_position_info(device, timeout=1.5)
            except Exception:
                time.sleep(0.35)
                continue
            position = cast_module.position_seconds(info)
            live_duration = cast_module.duration_seconds(info) or duration
            if live_duration <= 0:
                time.sleep(0.35)
                continue
            remaining = live_duration - position
            # 设备已经自己回到开头（重播）时也立刻切走
            wrapped = prev_position >= live_duration - 5 and position < 5
            if wrapped or 0 < remaining <= 1.0:
                last_auto = float(self.state.get("auto_next_at") or 0)
                if time.time() - last_auto > 3:
                    self.state["auto_next_at"] = time.time()
                    self.state["end_watch_token"] = ""
                    self.save()
                    logger.debug(
                        f"结尾监听触发切歌：position={position:.1f} duration={live_duration:.1f}"
                    )
                    try:
                        self._plugin._cast_auto_next()
                    except Exception as err:
                        logger.warning(f"自动切歌失败：{err}")
                else:
                    self.state["end_watch_token"] = ""
                    self.save()
                return
            prev_position = position
            time.sleep(0.35)
        # 监听超时/线程被停：清掉令牌，让后续轮询还能为同一首重新启动监听
        with self._lock:
            if str(self.state.get("end_watch_token") or "") == track_id:
                self.state["end_watch_token"] = ""
                self.save()
