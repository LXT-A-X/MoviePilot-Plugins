"""
DLNA 预转码队列：只负责任务调度与产物治理，转码本身复用 stream.transcode_cached。
"""
from __future__ import annotations

import collections
import threading
import time
from typing import Any, Deque, List, Set

try:
    from app.sdk.logging import logger
except Exception:  # pragma: no cover
    import logging

    logger = logging.getLogger(__name__)


class PreTranscoder:
    def __init__(self, plugin: Any) -> None:
        self._plugin = plugin
        self._lock = threading.Lock()
        self._queue: Deque[tuple] = collections.deque()
        self._queued: Set[str] = set()
        self._stop = threading.Event()
        self._thread = None
        self.last_cost = 0.0

    def start(self) -> None:
        self.stop()
        self._stop = threading.Event()
        self._thread = threading.Thread(target=self._loop, name="MusicPlayer-PreTranscode", daemon=True)
        self._thread.start()

    def stop(self) -> None:
        self._stop.set()
        thread = self._thread
        self._thread = None
        with self._lock:
            self._queue.clear()
            self._queued.clear()
        if thread and thread.is_alive():
            thread.join(timeout=2)

    def schedule(self, track_ids: List[str], codec: str) -> None:
        with self._lock:
            for track_id in track_ids:
                key = f"{track_id}|{codec}"
                if key in self._queued:
                    continue
                self._queued.add(key)
                self._queue.append((str(track_id), str(codec)))
        self._notify()

    def clear(self) -> None:
        with self._lock:
            self._queue.clear()
            self._queued.clear()

    def window_state(self) -> List[dict]:
        with self._lock:
            return [
                {"track_id": track_id, "codec": codec, "state": "pending"}
                for track_id, codec in list(self._queue)
            ]

    def _notify(self) -> None:
        thread = self._thread
        if thread is None or not thread.is_alive():
            self.start()

    def _loop(self) -> None:
        while not self._stop.wait(0.5):
            with self._lock:
                if not self._queue:
                    continue
                track_id, codec = self._queue.popleft()
                self._queued.discard(f"{track_id}|{codec}")
            started = time.time()
            try:
                self._plugin._prepare_cast_media(track_id, codec, for_cast=True)
                self.last_cost = time.time() - started
            except Exception as err:
                logger.debug(f"预转码失败：{track_id} / {codec} / {err}")
            finally:
                self._plugin._cast_window_changed()
