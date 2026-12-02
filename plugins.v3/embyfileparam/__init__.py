"""
__init__.py - Emby 文件参数提取 插件主类

功能总览（v1.0.0 骨架）：
- 多 Emby 服务器支持（skey=「名_主机_端口」配置路由 + 运行时 GUID 双命名空间）
- 全量扫描（分页 Movie|Series + Series 整剧展开 Episode）→ 行级技术参数入库
- 增量同步（Webhook 主 + 全量 id diff 兜底）
- PlaybackInfo 探测（MediaStreams 空条目触发真实 ffprobe）
- 季内聚合（众数共识 + 偏离点名）→ 媒体库视图
- 规则加权评分 → 洗版队列
"""
from __future__ import annotations

import json
import os
import re
import threading
import time
import traceback
from collections import deque
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import quote, urlparse

from app.plugins import _PluginBase
from app.schemas import ServiceInfo, NotificationType
from app.schemas.types import EventType
from app.sdk.logging import logger

from . import constants
from .aggregator import aggregate_series, series_consensus_overview
from .db import get_db
from .emby_client import EmbyClient, EmbyServicePool
from .rules import best_version, default_rules, filename_cross_check, score_episode
from .scanner import probe_pass, scan_full, scan_incremental
from .wash import (
    closest_summary,
    hit_level_by_rule,
    judge_by_rule_episodes_detail,
    judge_by_rule_item,
    judge_episodes,
    judge_item,
    load_subscribe_config,
    load_wash_rules,
    parse_filter_rule,
    rule_levels_detail_item,
    rule_levels_detail_series,
)
from .wait import eval_wait

try:
    from app.sdk.services import MediaServerHelper
except Exception:  # pragma: no cover
    try:
        from app.mediaserver import MediaServerHelper
    except Exception:  # pragma: no cover
        MediaServerHelper = None


_CN_NUM = ("一", "二", "三", "四", "五", "六", "七", "八", "九", "十")


def _lvl_txt(n: int) -> str:
    return f"优先级{_CN_NUM[n - 1] if 0 < n <= 10 else n}"


class EmbyFileParam(_PluginBase):
    plugin_name = "Emby 文件参数提取"
    plugin_desc = "扫描 Emby 媒体库文件技术参数（编码/分辨率/HDR/音轨/字幕），季内聚合偏离点名，规则评分生成洗版队列"
    plugin_icon = "https://raw.githubusercontent.com/LXT-A-X/MoviePilot-Plugins/main/icons/embyfileparam.png"
    plugin_version = "2.9.8"
    plugin_author = "LXT-A-X"
    author_url = "https://github.com/LXT-A-X"
    plugin_config_prefix = "embyfileparam_"
    plugin_order = 28
    auth_level = 1
    v2 = True

    # ────────── 配置项（仅类型注解占位）──────────
    _enabled: bool = False
    _servers: List[dict] = []          # [{name,host,api_key,user_id}]（兼容保留，设置页不再手填）
    _selected_libraries: Dict[str, list] = {}   # skey -> [库Id,...] 设置页媒体库选择（未选无法扫描）
    _rules: List[dict] = []
    _notify: bool = False
    _page_size: int = constants.DEFAULT_PAGE_SIZE
    _scan_interval: int = constants.DEFAULT_SCAN_INTERVAL
    _probe_page_size: int = constants.DEFAULT_PROBE_PAGE_SIZE
    _webhook_delay: int = constants.DEFAULT_WEBHOOK_DELAY
    _probe_scope: Optional[dict] = None      # 定点探测范围 {item_ids:[]/series_id:""}，随任务消费后清空
    # 洗版等待（TMDb 识别最后发布日期，自动推迟洗版）
    _wash_wait: bool = False
    _wash_wait_movie_days: int = constants.DEFAULT_WASH_WAIT_MOVIE_DAYS
    _wash_wait_tv_days: int = constants.DEFAULT_WASH_WAIT_TV_DAYS
    # 洗版默认规则组（剧/电影），替换 MP 默认订阅但读取 MP 规则
    _wash_default_movie_rule: str = ""
    _wash_default_tv_rule: str = ""
    _library_rules: Dict[str, dict] = {}   # 洗版规则 {library_name: {rule: "..."}}

    # ────────── 运行时状态（具体值在 init_plugin 实例化）──────────
    _db: Any = None
    _pool: Optional[EmbyServicePool] = None
    _ms_helper: Any = None               # MediaServerHelper（MP 服务发现，复用单例）
    _server_map: Dict[str, str] = {}   # skey -> server_id(GUID)
    _stop_event: Optional[threading.Event] = None
    _lock: Optional[threading.Lock] = None
    _scan_thread: Optional[threading.Thread] = None
    _is_running: bool = False
    _run_kind: str = ""                # full / incremental / probe
    _last_run_time: Optional[float] = None
    _scan_status: Dict[str, Any] = {}
    _live_log: deque = deque(maxlen=300)
    _runtime_initialized: bool = False
    _startup_done: bool = False

    # ────────── 统计（跨热重载保留）──────────
    _scan_total_items: int = 0
    _webhook_received: int = 0

    @property
    def private_attrs(self) -> List[str]:
        return [
            "_enabled", "_servers", "_selected_libraries", "_rules", "_notify",
            "_page_size", "_scan_interval", "_probe_page_size", "_webhook_delay",
            "_is_running", "_run_kind", "_last_run_time", "_scan_status",
            "_wash_wait", "_wash_wait_movie_days", "_wash_wait_tv_days",
            "_wash_default_movie_rule", "_wash_default_tv_rule", "_library_rules",
        ]

    # ============================================================
    # 渲染 / 表单 / 侧栏
    # ============================================================
    @staticmethod
    def get_render_mode() -> Tuple[str, str]:
        return "vue", "dist/assets"

    def get_form(self) -> Tuple[Optional[List[dict]], Dict[str, Any]]:
        try:
            return None, self._dump_config()
        except Exception as e:
            logger.error(f"构建配置模型失败: {e}")
            return None, {}

    @staticmethod
    def get_page() -> Optional[List[dict]]:
        return None

    def get_sidebar_nav(self) -> Optional[List[dict]]:
        """不注册宿主侧栏全页入口：仅在宿主弹窗内渲染（弹窗内左侧导航由 AppPage 提供）。"""
        return []

    def get_state(self) -> bool:
        return self._enabled

    def get_service(self) -> Optional[List[dict]]:
        """注册周期服务：定时全量扫库（避免插件停过 / webhook 漏接导致入库媒体未入库）。"""
        interval = int(getattr(self, "_scan_interval", 0) or 0)
        if interval <= 0:
            return []
        return [{
            "id": "scheduled_full_scan",
            "name": "定时全量扫库",
            "trigger": "interval",
            "func": self._scheduled_full_scan,
            "kwargs": {"minutes": max(int(interval), 10)},
        }]

    def _scheduled_full_scan(self) -> None:
        """周期全量扫库：逐台 Emby 服务器串行全量扫描（幂等：扫描中自动跳过）。"""
        if not getattr(self, "_enabled", False):
            return
        if getattr(self, "_is_running", False):
            self._push_log("INFO", "定时扫库跳过：已有任务运行中")
            return
        try:
            skeys = self._pool.skeys() if self._pool else []
            if not skeys:
                self._push_log("WARNING", "定时扫库跳过：未检测到 Emby 服务器")
                return
            self._push_log("INFO", f"定时全量扫库开始：{len(skeys)} 台服务器")
            for skey in skeys:
                try:
                    # 同步调用（非 _start_worker，避免 _busy 拒绝后续服务器）；带所选媒体库
                    libs = list(self._selected_libraries.get(skey) or [])
                    if not libs:
                        self._push_log("WARNING", f"定时扫库跳过 {skey}：未选择媒体库")
                        continue
                    with self._lock:
                        self._is_running = True
                        self._run_kind = "full"
                        self._stop_event.clear()
                        self._scan_status.update({
                            "running": True, "kind": "full", "server_id": skey,
                            "server_name": skey, "phase": "准备", "done": 0, "total": 0,
                            "current_title": "", "start_ts": time.time(),
                        })
                    self._scan_worker("full", skey)
                except Exception as e:
                    logger.warning(f"[scheduled] {skey} 全量扫库失败: {e}")
        except Exception as e:
            logger.warning(f"[scheduled] 定时全量扫库执行异常: {e}")

    # ============================================================
    # 配置读写
    # ============================================================
    def _load_config(self, config: dict):
        self._enabled = bool(config.get(constants.CFG_ENABLED, False))
        self._servers = list(config.get(constants.CFG_SERVERS, []) or [])
        self._selected_libraries = dict(config.get(constants.CFG_SELECTED_LIBRARIES, {}) or {})
        self._rules = list(config.get(constants.CFG_RULES, []) or [])
        if not self._rules and self._enabled:
            self._rules = default_rules()
        self._notify = bool(config.get(constants.CFG_NOTIFY, False))
        self._page_size = int(config.get(constants.CFG_PAGE_SIZE, constants.DEFAULT_PAGE_SIZE) or constants.DEFAULT_PAGE_SIZE)
        self._scan_interval = int(config.get(constants.CFG_SCAN_INTERVAL, constants.DEFAULT_SCAN_INTERVAL) or 0)
        self._probe_page_size = int(config.get(constants.CFG_PROBE_PAGE_SIZE, constants.DEFAULT_PROBE_PAGE_SIZE) or constants.DEFAULT_PROBE_PAGE_SIZE)
        self._webhook_delay = int(config.get(constants.CFG_WEBHOOK_DELAY, constants.DEFAULT_WEBHOOK_DELAY) or constants.DEFAULT_WEBHOOK_DELAY)
        # 洗版等待
        self._wash_wait = bool(config.get(constants.CFG_WASH_WAIT, False))
        self._wash_wait_movie_days = int(config.get(constants.CFG_WASH_WAIT_MOVIE_DAYS, constants.DEFAULT_WASH_WAIT_MOVIE_DAYS) or constants.DEFAULT_WASH_WAIT_MOVIE_DAYS)
        self._wash_wait_tv_days = int(config.get(constants.CFG_WASH_WAIT_TV_DAYS, constants.DEFAULT_WASH_WAIT_TV_DAYS) or constants.DEFAULT_WASH_WAIT_TV_DAYS)
        # 洗版默认规则组
        self._wash_default_movie_rule = str(config.get(constants.CFG_WASH_DEFAULT_MOVIE_RULE, "") or "")
        self._wash_default_tv_rule = str(config.get(constants.CFG_WASH_DEFAULT_TV_RULE, "") or "")
        self._library_rules = dict(config.get(constants.CFG_LIBRARY_RULES, {}) or {})
        # 规范化
        self._page_size = min(max(self._page_size, 100), 500)
        self._probe_page_size = min(max(self._probe_page_size, 10), 500)
        self._webhook_delay = min(max(self._webhook_delay, 5), 120)

    def _dump_config(self) -> dict:
        return {
            constants.CFG_ENABLED: self._enabled,
            constants.CFG_SERVERS: getattr(self, "_servers", []) or [],
            constants.CFG_SELECTED_LIBRARIES: getattr(self, "_selected_libraries", {}) or {},
            constants.CFG_RULES: getattr(self, "_rules", []) or [],
            constants.CFG_NOTIFY: self._notify,
            constants.CFG_PAGE_SIZE: self._page_size,
            constants.CFG_SCAN_INTERVAL: self._scan_interval,
            constants.CFG_PROBE_PAGE_SIZE: self._probe_page_size,
            constants.CFG_WEBHOOK_DELAY: self._webhook_delay,
            constants.CFG_WASH_WAIT: self._wash_wait,
            constants.CFG_WASH_WAIT_MOVIE_DAYS: self._wash_wait_movie_days,
            constants.CFG_WASH_WAIT_TV_DAYS: self._wash_wait_tv_days,
            constants.CFG_WASH_DEFAULT_MOVIE_RULE: self._wash_default_movie_rule,
            constants.CFG_WASH_DEFAULT_TV_RULE: self._wash_default_tv_rule,
            constants.CFG_LIBRARY_RULES: self._library_rules,
        }

    # ============================================================
    # 初始化
    # ============================================================
    def init_plugin(self, config: dict = None):
        is_first = not getattr(self, "_runtime_initialized", False)
        if is_first:
            self._stop_event = threading.Event()
            self._lock = threading.Lock()
            self._scan_thread = None
            self._is_running = False
            self._run_kind = ""
            self._last_run_time = None
            self._scan_status = {
                "running": False,
                "kind": "",
                "server_id": "",
                "server_name": "",
                "phase": "",
                "done": 0,
                "total": 0,
                "current_title": "",
                "start_ts": 0.0,
            }
            self._db = get_db()
            self._pool = EmbyServicePool()
            self._ms_helper = None
            self._server_map = {}
            self._live_log = deque(maxlen=300)
            self._lib_names_cache = {}
            self._runtime_initialized = True
            try:
                self._db.ensure_table()
            except Exception as e:
                logger.warning(f"初始化数据库失败: {e}")
            self._push_log("INFO", f"插件已加载 v{self.plugin_version}")

        if config:
            self._load_config(config)

        if not self._enabled and self._is_running:
            self.stop_service()

        if self._is_running:
            return

        # 启用后惰性探测服务（后台线程，不阻塞保存接口）
        if self._enabled and not self._startup_done:
            self._startup_done = True
            threading.Thread(target=self._startup, daemon=True).start()

    def _startup(self):
        try:
            self._refresh_pool()
            n = len(self._pool.skeys())
            if n == 0:
                self._push_log("WARNING", "未检测到 Emby 服务 —— 请到 MP 设置接入 Emby 后，在设置页点「重新拉取」刷新")
            else:
                self._push_log("INFO", f"检测到 {n} 个 Emby 服务器")
        except Exception as e:
            logger.error(f"启动探测失败: {e}\n{traceback.format_exc()}")

    # ============================================================
    # 服务 / 客户端池
    # ============================================================
    @staticmethod
    def _get_service_url(service: ServiceInfo) -> str:
        inst = service.instance
        if not inst:
            return ''
        host = getattr(inst, '_host', None) or getattr(service, 'url', '') or ''
        if isinstance(host, str):
            host = host.strip('`').rstrip('/')
        return host

    @staticmethod
    def _get_service_api_key(service: ServiceInfo) -> str:
        inst = service.instance
        if not inst:
            return ''
        return (getattr(inst, '_apikey', None) or getattr(service, 'api_key', '')
                or getattr(service, 'apikey', '') or '')

    @staticmethod
    def _get_service_user_id(service: ServiceInfo) -> Optional[str]:
        inst = service.instance
        if not inst:
            return None
        return getattr(inst, 'user', None)

    @staticmethod
    def _get_server_identifier(name: str, url: str) -> str:
        """skey = 「名_主机_端口」（普通字符命名空间，用于配置路由与日志）。"""
        host = port = ''
        if url:
            parsed = urlparse(url)
            host = parsed.hostname or ''
            port = str(parsed.port or (8096 if parsed.scheme == 'http' else 8920))
        base = f"{name}_{host}_{port}".strip('_')
        return re.sub(r'[^a-zA-Z0-9_-]', '_', base) or "default"

    def _get_all_emby_services(self) -> List[ServiceInfo]:
        if MediaServerHelper is None:
            return []
        try:
            if self._ms_helper is None:
                self._ms_helper = MediaServerHelper()
            services = self._ms_helper.get_services()
            if isinstance(services, dict):
                services = list(services.values())
            return [s for s in services if getattr(s, 'type', '').lower() == 'emby']
        except Exception as e:
            logger.error(f"获取 Emby 服务列表失败: {e}")
            return []

    def _refresh_pool(self) -> None:
        """重建客户端池：MP 侧 Emby 服务 + 手工配置服务器，统一注册 skey。"""
        pool = self._pool
        pool.clear()
        self._server_map.clear()
        self._lib_names_cache = {}
        # 1. MP 侧 Emby 服务
        for svc in self._get_all_emby_services():
            name = getattr(svc, 'name', '') or ''
            url = self._get_service_url(svc)
            key = self._get_server_identifier(name, url)
            if not url:
                continue
            client = EmbyClient(
                base_url=url,
                api_key=self._get_service_api_key(svc),
                service=svc,
                user_id=self._get_service_user_id(svc),
            )
            # 探测真实 GUID（轻量；失败留空走 skey，不中断注册循环）
            try:
                sid = client.get_server_id()
            except Exception:
                sid = ""
            pool.register(key, client, server_id=sid, name=name)
            self._server_map[key] = sid
        # 2. 手工配置服务器（host 允许去重覆盖）
        for s in (getattr(self, "_servers", None) or []):
            if not s or not s.get("host"):
                continue
            name = s.get("name", "") or ""
            host = s["host"].strip("`").rstrip("/")
            key = self._get_server_identifier(name, host)
            if pool.get(key):
                continue
            client = EmbyClient(
                base_url=host,
                api_key=s.get("api_key", "") or "",
                user_id=s.get("user_id", "") or "",
            )
            try:
                sid = client.get_server_id()
            except Exception:
                sid = ""
            pool.register(key, client, server_id=sid, name=name or key)
            self._server_map[key] = sid
        logger.debug(f"Emby 客户端池已刷新：{pool.skeys()}")

    def _skey_to_server_id(self, skey: str) -> str:
        return self._server_map.get(skey, "")

    # ============================================================
    # 实时候日志
    # ============================================================
    def _push_log(self, level: str, msg: str) -> None:
        try:
            line = {
                "ts": time.strftime("%H:%M:%S"),
                "level": level,
                "msg": msg,
            }
            self._live_log.append(line)
            getattr(logger, level.lower() if level.lower() in ("info", "warning", "error", "debug") else "info")(msg)
        except Exception:
            pass

    def _api_live_log(self, limit: int = 200):
        rows = list(self._live_log)[-int(limit):]
        return {"success": True, "logs": rows}

    # ============================================================
    # 状态
    # ============================================================
    def _build_status(self) -> Dict[str, Any]:
        ss = self._scan_status
        servers = []
        for skey in self._pool.skeys():
            c = self._pool.get(skey)
            sid = self._skey_to_server_id(skey)
            online = False
            try:
                online = c.ping() if c else False
            except Exception:
                online = False
            stats = self._db.dashboard_stats(sid) if sid else {}
            selected = [str(x) for x in (self._selected_libraries.get(skey) or [])]
            lib_names = self._selected_lib_names(skey, c)
            servers.append({
                "skey": skey,
                "server_id": sid,
                "name": c.server_name or self._pool.get_name(skey) or skey,
                "selected_libs": len(selected),
                "selected_lib_names": lib_names,
                "online": online,
                "stats": stats,
            })
        return {
            "running": ss.get("running", False),
            "kind": ss.get("kind", ""),
            "phase": ss.get("phase", ""),
            "done": ss.get("done", 0),
            "total": ss.get("total", 0),
            "current_title": ss.get("current_title", ""),
            "server_name": ss.get("server_name", ""),
            "last_run_time": self._last_run_time,
            "scan_interval": int(getattr(self, "_scan_interval", 0) or 0),
            "probe_page_size": int(getattr(self, "_probe_page_size", 0) or 0),
            "servers": servers,
            "webhook_received": getattr(self, "_webhook_received", 0),
        }

    def _selected_lib_names(self, skey: str, client) -> List[str]:
        """已选媒体库名称（/status 展示用，10 分钟缓存避免轮询打爆 Emby）。"""
        cache = getattr(self, "_lib_names_cache", None)
        if cache is None:
            cache = {}
            self._lib_names_cache = cache
        now = time.time()
        hit = cache.get(skey)
        if hit and now - hit[0] < 600:
            id_name = hit[1]
        else:
            id_name = {}
            try:
                if client:
                    for lib in client.get_libraries() or []:
                        _id = str(lib.get("ItemId") or lib.get("Id") or "")
                        if _id:
                            id_name[_id] = str(lib.get("Name") or "")
            except Exception:
                id_name = {}
            cache[skey] = (now, id_name)
        names = []
        for x in (self._selected_libraries.get(skey) or []):
            n = id_name.get(str(x))
            if n:
                names.append(n)
        return names

    def _api_status(self):
        try:
            # 仅在客户端池为空时重建，避免仪表盘轮询反复探测 Emby
            if not self._pool or not self._pool.skeys():
                self._refresh_pool()
        except Exception:
            pass
        return {"success": True, **self._build_status()}

    # ============================================================
    # 任务启动 / 停止
    # ============================================================
    def _api_gate(self) -> Optional[dict]:
        if not getattr(self, "_enabled", False):
            return {"success": False, "message": "插件未启用：请先在设置页打开「启用插件」"}
        return None

    def _busy(self) -> Optional[dict]:
        with self._lock:
            if self._is_running:
                return {"success": False, "message": "有任务正在执行，请先停止或等待完成"}
        return None

    def _start_worker(self, kind: str, skey: str) -> Optional[dict]:
        g = self._api_gate()
        if g:
            return g
        b = self._busy()
        if b:
            return b
        if skey not in self._pool.skeys():
            return {"success": False, "message": f"服务器 {skey} 未注册，请先在设置页添加/生效配置"}
        if kind in ("full", "incremental") and not (self._selected_libraries.get(skey) or []):
            return {"success": False, "message": "该服务器未选择媒体库：请先在设置页勾选要扫描的媒体库"}
        with self._lock:
            self._is_running = True
            self._run_kind = kind
            self._stop_event.clear()
            self._scan_status.update({
                "running": True, "kind": kind, "server_id": skey,
                "server_name": skey, "phase": "准备", "done": 0, "total": 0,
                "current_title": "", "start_ts": time.time(),
            })
            th = threading.Thread(target=self._scan_worker, args=(kind, skey), daemon=True)
            self._scan_thread = th
            th.start()
        self._push_log("INFO", f"任务启动：{kind} @ {skey}")
        return {"success": True, "message": f"任务已启动（{kind}）"}

    def _api_scan(self, data: Optional[dict] = None):
        skey = (data or {}).get("server_id", "") or (self._pool.skeys() or [""])[0]
        return self._start_worker("full", skey)

    def _api_scan_incremental(self, data: Optional[dict] = None):
        skey = (data or {}).get("server_id", "") or (self._pool.skeys() or [""])[0]
        return self._start_worker("incremental", skey)

    def _api_probe(self, data: Optional[dict] = None):
        skey = (data or {}).get("server_id", "") or (self._pool.skeys() or [""])[0]
        # 定点探测范围：item_ids=指定条目；series_id=该剧全部单集（右栏按钮）
        scope = {}
        item_ids = (data or {}).get("item_ids") or []
        if isinstance(item_ids, list) and item_ids:
            scope["item_ids"] = [str(x) for x in item_ids]
        sid = (data or {}).get("series_id", "") or ""
        if sid:
            scope["series_id"] = str(sid)
        with self._lock:
            self._probe_scope = scope or None
        return self._start_worker("probe", skey)

    def _api_stop(self):
        self._stop_event.set()
        self._push_log("WARNING", "收到停止请求，正在停止当前任务（断点已标记，可续跑）")
        return {"success": True, "message": "已发送停止请求"}

    def _scan_worker(self, kind: str, skey: str):
        """后台任务主循环（全量 / 增量 / 探测）。stop 事件注入断点续跑。"""
        server_id = self._skey_to_server_id(skey)
        client = self._pool.get(skey)
        started = time.time()
        try:
            def _progress(p: dict):
                self._scan_status.update({
                    "phase": p.get("phase", self._scan_status.get("phase", "")),
                    "done": p.get("done", self._scan_status.get("done", 0)),
                    "total": p.get("total", self._scan_status.get("total", 0)),
                    "current_title": p.get("item", self._scan_status.get("current_title", "")),
                })

            def _stop() -> bool:
                return self._stop_event.is_set()

            if not server_id:
                # skey 未探测到 GUID 时，用 skey 作为本地命名空间兜底
                server_id = skey

            libs = list(self._selected_libraries.get(skey) or [])

            if kind == "probe":
                with self._lock:
                    scope = self._probe_scope or {}
                    self._probe_scope = None
                res = probe_pass(server_id, client, self._db,
                                 page_size=self._probe_page_size,
                                 progress=_progress, stop_check=_stop,
                                 item_ids=scope.get("item_ids"),
                                 series_id=scope.get("series_id", ""))
            elif kind == "incremental":
                res = scan_incremental(server_id, client, self._db,
                                       libraries=libs,
                                       progress=_progress, stop_check=_stop)
            else:
                res = scan_full(server_id, client, self._db,
                                page_size=self._page_size, libraries=libs,
                                progress=_progress, stop_check=_stop)

            # 扫描完成后自动探测全部集（PlaybackInfo 补全分辨率/帧率/音轨字幕）
            if kind in ("full", "incremental") and res.get("ok"):
                with self._lock:
                    self._scan_status["phase"] = "探测技术参数"
                probe_total = 0
                try:
                    _row = self._db._fetchone(
                        "SELECT COUNT(*) AS c FROM items WHERE server_id=? AND "
                        "probe_state IN ('', 'pending') AND type != 'Series'", (server_id,))
                    probe_total = int(_row["c"] or 0) if _row else 0
                except Exception:
                    probe_total = 0
                probe_done = 0
                batch_count = [0]

                def _probe_progress(p: dict):
                    self._scan_status.update({
                        "phase": "探测技术参数",
                        "done": probe_done + batch_count[0],
                        "total": probe_total,
                        "current_title": p.get("item", ""),
                    })
                    batch_count[0] += 1

                probed = succ = fail = 0
                while not _stop():
                    batch_count[0] = 0
                    pr = probe_pass(server_id, client, self._db,
                                    page_size=self._probe_page_size,
                                    progress=_probe_progress, stop_check=_stop,
                                    include_failed=False)  # 跳过 failed：防 Emby 稳定 500 条目死循环重试
                    probed += pr.get("probed", 0)
                    succ += pr.get("success", 0)
                    fail += pr.get("failed", 0)
                    probe_done += int(pr.get("probed", 0) or 0)
                    if not pr.get("probed"):
                        break
                if probed:
                    logger.info(f"[auto_probe] {skey} 探测 {probed} 条（成功 {succ} / 失败 {fail}）")
                    self._push_log("INFO", f"自动探测完成：{probed} 条技术参数已补全")

            self._last_run_time = time.strftime("%Y-%m-%d %H:%M:%S")
            if res.get("error") and res["error"] != "已停止":
                self._push_log("ERROR", f"{kind} @ {skey} 失败：{res['error']}")
                if self._notify:
                    self.post_message(
                        mtype=NotificationType.Manual, title=self.plugin_name,
                        text=f"扫描失败 @ {skey}：{res['error']}",
                    )
            else:
                stopped = "（已停止）" if res.get("error") == "已停止" else ""
                rows = res.get("items", 0)
                self._push_log("INFO", f"{kind} @ {skey} 完成{stopped}：入库 {rows} 条，"
                                       f"Movie {res.get('movies', 0)} / Series {res.get('series', 0)} / "
                                       f"Episode {res.get('episodes', 0)}（耗时 {int(time.time() - started)}s）")
                if self._notify:
                    self.post_message(
                        mtype=NotificationType.Manual, title=self.plugin_name,
                        text=f"{kind} @ {skey} 完成{stopped}\n入库 {rows} 条",
                    )
        except Exception as e:
            logger.error(f"扫描任务异常: {e}\n{traceback.format_exc()}")
            self._push_log("ERROR", f"扫描任务异常：{e}")
        finally:
            with self._lock:
                self._is_running = False
                self._run_kind = ""
                self._scan_status["running"] = False
                self._scan_status["phase"] = "空闲"

    # ============================================================
    # 数据查询 API
    # ============================================================
    def _require_server_id(self, data: Optional[dict] = None) -> Tuple[Optional[str], Optional[dict]]:
        def _match(skey: str) -> Optional[str]:
            """skey 或按其真实 GUID 反查所属 skey；均不中返回 None。"""
            if skey in self._pool.skeys():
                return skey
            for s in self._pool.skeys():
                if self._pool.get_server_id(s) == skey:
                    return s
            return None

        skey = (data or {}).get("server_id", "") or ""
        m = _match(skey)
        if m is None:
            # 池未命中（启动时服务发现未就绪等）：强制补注册一次再判。
            # 与 embypeoplelocalize 一致的做法——每次调用实时 get_services()，不依赖启动缓存。
            try:
                self._refresh_pool()
            except Exception:
                pass
            m = _match(skey)
        if m is None and not skey and self._pool.skeys():
            # 调用方未指定 server_id：取池中第一台兜底
            m = self._pool.skeys()[0]
        if m is None:
            return None, {"success": False, "message": "未探测到 Emby 服务器 / 服务器未注册"}
        return self._skey_to_server_id(m) or m, None

    def _api_items(self, data: Optional[dict] = None):
        try:
            sid, err = self._require_server_id(data or {})
            if err:
                return err
            page = int((data or {}).get("page", 1) or 1)
            size = int((data or {}).get("size", 50) or 50)
            rows = self._db.list_items(
                server_id=sid,
                type_=(data or {}).get("type", "") or "",
                series_id=(data or {}).get("series_id", "") or "",
                res=(data or {}).get("res", "") or "",
                keyword=(data or {}).get("keyword", "") or "",
                page=page, size=min(size, 20000),
            )
            items = rows.get("items", [])
            # 海报：Emby 缩略图改走 MP 自带图片代理（/api/v3/cache/image），
            # 相对路径前端自动带 MP 站点与登录 Cookie，外网访问也能显示
            try:
                client = self._pool.by_server_id(sid) or self._pool.get(
                    (data or {}).get("server_id", "") or (self._pool.skeys() or [""])[0]
                )
                if client:
                    for it in items:
                        it["poster_url"] = self._poster_proxy(
                            f"{client.base_url}/emby/Items/{it.get('item_id', '')}/Images/Primary"
                            f"?maxHeight=300&maxWidth=200&api_key={client.api_key}"
                        )
            except Exception:
                pass
            return {"success": True, "total": rows.get("total", 0), "items": items}
        except Exception as e:
            return {"success": False, "message": str(e)}

    @staticmethod
    def _poster_proxy(emby_url: str) -> str:
        """Emby 原图 URL → MP 图片代理相对路径（外部访问 MP 即可显图）。

        私网/非白名单域名的图片会被 MP 的图片代理 SSRF 校验拦截（404）；
        给 URL 打上宿主资源签名（verify_signed_url 兜底放行）再走
        /api/v3/cache/image 代理。
        """
        if not emby_url:
            return ""
        try:
            from app.application.security.url import SecurityUtils
            emby_url = SecurityUtils.sign_url(emby_url)
        except Exception:
            pass  # 宿主无签名能力时保持原样
        return f"/api/v3/cache/image?url={quote(emby_url, safe='')}"

    def _attach_versions(self, sid: str, items: List[dict]) -> None:
        """批量给条目注入 versions（多版本参数分组）：{src_idx, name, path,
        container, size, video/audio/subtitle(该源流)}。无源行回退单版本占位。"""
        if not items:
            return
        ids = [it.get("item_id") for it in items if it.get("item_id")]
        src_map = self._db.list_sources(sid, ids)
        v_map = self._db.list_streams_short(sid, ids, ("Video",))
        a_map = self._db.list_streams_short(sid, ids, ("Audio",))
        s_map = self._db.list_streams_short(sid, ids, ("Subtitle",))
        at_map = self._db.list_streams_short(sid, ids, ("Attachment", "EmbeddedImage"))
        for it in items:
            iid = it.get("item_id", "")
            srcs = src_map.get(iid) or []
            vids = v_map.get(iid) or []
            aud = a_map.get(iid) or []
            sub = s_map.get(iid) or []
            att = at_map.get(iid) or []
            versions = []
            if not srcs:
                versions.append({
                    "src_idx": 0,
                    "name": (it.get("title") or "")[:40],
                    "path": it.get("path") or "",
                    "container": it.get("container") or "",
                    "size": int(it.get("size", 0) or 0),
                    "video": vids,
                    "audio": aud,
                    "subtitle": sub,
                    "attachments": att,
                })
            else:
                for s in srcs:
                    i = int(s["src_idx"])
                    versions.append({
                        "src_idx": i,
                        "name": s.get("name") or f"版本{i + 1}",
                        "path": s.get("path") or "",
                        "container": s.get("container") or "",
                        "size": int(s.get("size", 0) or 0),
                        "video": [v for v in vids if v["src_idx"] == i],
                        "audio": [a for a in aud if a["src_idx"] == i],
                        "subtitle": [x for x in sub if x["src_idx"] == i],
                        "attachments": [x for x in att if x["src_idx"] == i],
                    })
            it["versions"] = versions

    def _api_aggregate(self, data: Optional[dict] = None):
        """剧 → 季聚合 + 逐集明细（含多版本）；电影 → 明细（含多版本切换）。"""
        try:
            sid, err = self._require_server_id(data or {})
            if err:
                return err
            series_id = (data or {}).get("series_id", "") or ""
            item_id = (data or {}).get("item_id", "") or ""
            # ── 电影：单条目三排摘要 + 多版本 ──
            if not series_id and item_id:
                row = self._db._fetchone(
                    "SELECT * FROM items WHERE server_id=? AND item_id=?", (sid, item_id))
                if not row:
                    return {"success": False, "message": "未找到该条目（请先扫描）"}
                movie = dict(row)
                try:
                    self._attach_versions(sid, [movie])
                    movie["audio"] = movie["versions"][0]["audio"] if movie["versions"] else []
                    movie["subtitle"] = movie["versions"][0]["subtitle"] if movie["versions"] else []
                    movie["video"] = movie["versions"][0]["video"] if movie["versions"] else []
                    movie["attachments"] = movie["versions"][0].get("attachments") or [] if movie["versions"] else []
                except Exception:
                    movie["versions"] = []
                    movie["audio"] = []
                    movie["subtitle"] = []
                    movie["video"] = []
                    movie["attachments"] = []
                return {"success": True, "type": "Movie", "movie": movie}
            if not series_id:
                return {"success": False, "message": "缺少 series_id/item_id"}
            eps = self._db.list_series_episodes(sid, series_id)
            # 逐集多版本（versions 内已含该源音轨/字幕/视频流）
            try:
                self._attach_versions(sid, eps)
            except Exception as e:
                logger.warning(f"[aggregate] 注入版本失败: {e}")
            agg = aggregate_series(eps)
            overview = series_consensus_overview(agg)
            return {"success": True, "summary": overview, "seasons": agg.get("seasons", [])}
        except Exception as e:
            return {"success": False, "message": str(e)}

    def _library_entry(self, library_name: str) -> dict:
        """取分库配置，兼容旧版字符串（只存 MP 规则表达式）。"""
        lr = (self._library_rules or {}).get(library_name or "") or {}
        if isinstance(lr, str):
            return {"mode": "mp", "rule": lr.strip()}
        if not isinstance(lr, dict):
            return {"mode": "global"}
        return lr

    def _library_rule(self, library_name: str, default_rule: str) -> str:
        """MP 模式返回规则表达式；自定义/跟随全局返回全局默认。"""
        lr = self._library_entry(library_name)
        mode = lr.get("mode") or "global"
        if mode == "mp":
            return str(lr.get("rule") or "").strip() or default_rule
        return default_rule

    def _library_subscribe_rule(self, library_name: str, default_rule: str) -> str:
        """订阅用规则：自定义参数模式不传 MP 规则组（按 MP 默认品质）。"""
        lr = self._library_entry(library_name)
        if (lr.get("mode") or "global") == "custom":
            return ""
        return self._library_rule(library_name, default_rule)

    def _library_custom(self, library_name: str) -> Optional[dict]:
        lr = self._library_entry(library_name)
        if (lr.get("mode") or "global") != "custom":
            return None
        c = lr.get("custom") or {}
        return c if isinstance(c, dict) else {}

    @staticmethod
    def _res_rank(res: str) -> int:
        return {"SD": 0, "480p": 1, "720p": 2, "1080p": 3, "2160p": 4}.get(str(res or ""), -1)

    @staticmethod
    def _need_stream_judge(custom: Optional[dict]) -> bool:
        """自定义规则是否需要读流明细（音轨编码 / 声道 / 字幕格式）。"""
        if not custom:
            return False
        if str(custom.get("audio_codec") or "any").strip().upper() not in ("", "ANY"):
            return True
        if str(custom.get("channels") or "any").strip().lower() not in ("", "any"):
            return True
        if str(custom.get("sub_format") or "any").strip().upper() not in ("", "ANY"):
            return True
        return False

    @staticmethod
    def _audio_codec_match(req: str, stream: dict) -> bool:
        """音轨编码匹配（含品牌档：DTS / DTS-HD / DTS:X / TrueHD / Atmos / AAC…）。"""
        blob = " ".join(str(stream.get(k) or "") for k in ("codec", "profile", "title")).upper()
        blob_n = blob.replace("-", "").replace(" ", "")
        r = str(req or "").upper().replace("-", "").replace(" ", "")
        if not r:
            return True
        if r == "ATMOS":
            return "ATMOS" in blob_n
        if r in ("DTSHD", "DTSHDMA"):
            return "DTS" in blob_n and ("HD" in blob_n or "MA" in blob_n)
        if r in ("DTSX", "DTSXMA"):
            return "DTS" in blob_n and ("X" in blob_n or "XMA" in blob_n)
        if r == "DTS":
            return "DTS" in blob_n
        if r == "TRUEHD":
            return "TRUEHD" in blob_n
        if r in ("EAC3", "DDP", "DDPLUS"):
            return "EAC3" in blob_n or "EC3" in blob_n or "DDP" in blob_n or "DIGITALPLUS" in blob_n
        if r == "AC3":
            return "AC3" in blob_n
        if r == "AAC":
            return "AAC" in blob_n
        if r == "FLAC":
            return "FLAC" in blob_n
        if r in ("LPCM", "PCM"):
            return "PCM" in blob_n
        if r == "OPUS":
            return "OPUS" in blob_n
        return r in blob_n

    @staticmethod
    def _layout_match(req: str, stream: dict) -> bool:
        """声道匹配：2.0 / 5.1 / 7.1 / 5.0（layout 优先，其次 channels 数量）。"""
        want = str(req or "").strip().lower().replace("ch", "").replace(" ", "")
        layout = str(stream.get("layout") or "").lower()
        try:
            n = int(stream.get("channels") or 0)
        except (TypeError, ValueError):
            n = 0
        if not want:
            return True
        if want in ("51", "5.1"):
            return "5.1" in layout or n == 6
        if want in ("71", "7.1"):
            return "7.1" in layout or n == 8
        if want in ("20", "2.0", "2"):
            return "2.0" in layout or n == 2
        if want in ("50", "5.0"):
            return "5.0" in layout or n == 5
        return want in layout

    @staticmethod
    def _sub_format_match(req: str, stream: dict) -> bool:
        fmt = str(stream.get("codec") or "").upper()
        fmt = {"SUBRIP": "SRT", "SSA": "ASS", "PGSSUB": "PGS", "HDMV_PGS_SUBTITLE": "PGS"}.get(fmt, fmt)
        want = {"SUBRIP": "SRT", "SSA": "ASS", "PGSSUB": "PGS"}.get(str(req or "").upper(), str(req or "").upper())
        return fmt == want

    def _judge_custom_item(self, item: dict, custom: Optional[dict],
                           streams: Optional[List[dict]] = None) -> List[str]:
        """分库自定义参数判定：分辨率/帧率/动态范围/编码/码率/中字/音轨/声道/字幕格式。"""
        if custom is None:
            return []
        reasons: List[str] = []
        if str(custom.get("match_mode") or "params") == "filename":
            import re as _re
            path = str(item.get("path") or "")
            name = path.replace("\\", "/").split("/")[-1]
            if not name:
                return ["文件名未知"]
            inc = str(custom.get("file_include") or "").strip()
            if inc:
                try:
                    if not _re.search(inc, name, _re.I): reasons.append(f"文件名未匹配包含规则 {inc}")
                except _re.error:
                    if inc.lower() not in name.lower(): reasons.append(f"文件名未包含 {inc}")
            exc = str(custom.get("file_exclude") or "").strip()
            if exc:
                try:
                    if _re.search(exc, name, _re.I): reasons.append(f"文件名命中排除规则 {exc}")
                except _re.error:
                    if exc.lower() in name.lower(): reasons.append(f"文件名包含排除词 {exc}")
            ext = str(custom.get("file_ext") or "").strip().lower().lstrip(".")
            if ext and not any(name.lower().endswith("." + x.strip()) for x in ext.replace("|", ",").split(",") if x.strip()):
                reasons.append(f"扩展名不匹配 {ext}")
            rx = str(custom.get("file_regex") or "").strip()
            if rx:
                try:
                    if not _re.search(rx, name, _re.I): reasons.append("文件名未匹配正则")
                except _re.error:
                    reasons.append("文件名正则无效")
            return reasons
        req_res = str(custom.get("resolution") or "any")
        cur_res = item.get("v_res_class") or ""
        if req_res != "any" and self._res_rank(cur_res) < self._res_rank(req_res):
            reasons.append(f"分辨率 {cur_res or '未探测'} 不达标（要求 {req_res}）")
        # 帧率：目标下限
        try:
            fps_req = float(custom.get("fps") or 0)
        except (TypeError, ValueError):
            fps_req = 0
        if fps_req > 0:
            try:
                cur_fps = float(item.get("v_fps") or 0)
            except (TypeError, ValueError):
                cur_fps = 0
            if cur_fps <= 0:
                reasons.append(f"帧率未探测（要求 {fps_req:g}）")
            elif cur_fps + 0.5 < fps_req:
                reasons.append(f"帧率 {cur_fps:g} 低于 {fps_req:g}")
        # 动态范围：精确匹配（DV/Dolby Vision 归一）
        hdr_req = str(custom.get("hdr") or "any").strip()
        if hdr_req and hdr_req.lower() != "any":
            cur_hdr = str(item.get("v_hdr") or "").strip() or "SDR"

            def _norm_hdr(x: str) -> str:
                s = str(x or "").strip().lower()
                if "dolby" in s or s == "dv":
                    return "DolbyVision"
                if "hdr10" in s:
                    return "HDR10"
                if s == "hlg":
                    return "HLG"
                if s == "sdr":
                    return "SDR"
                return x

            if _norm_hdr(cur_hdr) != _norm_hdr(hdr_req):
                reasons.append(f"动态范围 {cur_hdr} 不匹配（要求 {hdr_req}）")
        # 视频编码
        codec_req = str(custom.get("codec") or "any").strip().upper()
        if codec_req not in ("", "ANY"):
            cur_codec = str(item.get("v_codec") or "").upper()
            alias = {"H265": "HEVC", "H.265": "HEVC", "H264": "H264", "H.264": "H264", "AVC": "H264"}
            if alias.get(cur_codec, cur_codec) != alias.get(codec_req, codec_req):
                reasons.append(f"视频编码 {cur_codec or '未探测'} 不是 {codec_req}")
        try:
            min_mbps = float(custom.get("min_bitrate") or 0)
        except (TypeError, ValueError):
            min_mbps = 0
        if min_mbps > 0:
            cur_bps = int(item.get("avg_bitrate") or 0)
            if cur_bps < min_mbps * 1_000_000:
                reasons.append(
                    f"码率 {cur_bps / 1_000_000:.1f} Mbps 低于 {min_mbps:g} Mbps"
                    if cur_bps else f"码率未探测（要求 ≥{min_mbps:g} Mbps）"
                )
        if custom.get("zh_sub"):
            if not int(item.get("has_zh_sub") or 0):
                reasons.append("无中文字幕")
        audio = str(custom.get("audio") or "any")
        if audio == "atmos" and not int(item.get("has_atmos") or 0):
            reasons.append("无全景声（Atmos）")
        elif audio == "51" and not int(item.get("has_51") or 0) and not int(item.get("has_atmos") or 0):
            reasons.append("无 5.1 音轨")
        elif audio == "71" and not int(item.get("has_51") or 0):
            reasons.append("无 7.1 音轨")
        # 流级判定：音轨编码 / 声道 / 字幕格式
        audio_codec_req = str(custom.get("audio_codec") or "any").strip().upper()
        channels_req = str(custom.get("channels") or "any").strip()
        sub_format_req = str(custom.get("sub_format") or "any").strip().upper()
        if audio_codec_req not in ("", "ANY") or channels_req.lower() not in ("", "any") \
                or sub_format_req not in ("", "ANY"):
            if streams is None:
                try:
                    streams = self._db.list_streams_short(
                        item.get("server_id") or "", [str(item.get("item_id") or "")],
                        ("Audio", "Subtitle")).get(str(item.get("item_id") or ""), [])
                except Exception:
                    streams = []
            aud = [s for s in (streams or []) if str(s.get("stype") or "") == "Audio"]
            subs = [s for s in (streams or []) if str(s.get("stype") or "") == "Subtitle"]
            if audio_codec_req not in ("", "ANY"):
                if not any(self._audio_codec_match(audio_codec_req, s) for s in aud):
                    reasons.append(f"无 {audio_codec_req} 音轨")
            if channels_req.lower() not in ("", "any"):
                if not any(self._layout_match(channels_req, s) for s in aud):
                    reasons.append(f"无 {channels_req} 声道音轨")
            if sub_format_req not in ("", "ANY"):
                if not any(self._sub_format_match(sub_format_req, s) for s in subs):
                    reasons.append(f"无 {sub_format_req} 字幕")
        return reasons

    def _judge_custom_series(self, eps: List[dict], custom: Optional[dict],
                             stream_map: Optional[Dict[str, List[dict]]] = None):
        """剧集自定义参数：逐集判定，返回（聚合原因, 逐集明细）。"""
        if custom is None or not eps:
            return [], []
        total = max(len([e for e in eps if e.get("episode_no") is not None]), len(eps)) or 1
        counter: Dict[str, int] = {}
        names: Dict[str, str] = {}
        details: List[dict] = []
        for e in eps:
            st = (stream_map or {}).get(str(e.get("item_id") or ""))
            rs = self._judge_custom_item(e, custom, st)
            if not rs:
                continue
            no = e.get("episode_no")
            name = e.get("title") or f"第{no or '?'}集"
            details.append({"no": no, "season": e.get("season_no"), "title": name, "missing": rs})
            key = "；".join(rs)
            counter[key] = counter.get(key, 0) + 1
            names[key] = name
        agg = [f"{k}（{n}/{total} 集，如「{names[k]}」）" for k, n in counter.items()]
        return agg, details

    def _api_wash_check(self, data: Optional[dict] = None):
        """洗版检查：电影、剧集各按所选的优先级规则组（movie_rule / tv_rule）判定，
        未显式传时回退设置页「洗版默认规则（剧/电影）」，再回退 MP 用户自定义订阅品质配置；
        开启「洗版等待」时，未到期的条目不参与判定（移入 waiting 列表，洗版页不显示）。
        返回全库不达标清单（左侧列表红点 + 右侧详情「添加订阅洗版」）。type 参数限定类型。"""
        try:
            sid, err = self._require_server_id(data or {})
            if err:
                return err
            ftype = str((data or {}).get("type") or "").strip()
            movie_rule = str((data or {}).get("movie_rule") or "").strip()
            tv_rule = str((data or {}).get("tv_rule") or "").strip()
            # 默认规则组回退：未显式传 → 用设置页选定的电影/剧集默认规则组
            if not movie_rule and self._wash_default_movie_rule:
                movie_rule = self._wash_default_movie_rule
            if not tv_rule and self._wash_default_tv_rule:
                tv_rule = self._wash_default_tv_rule
            movie_groups = parse_filter_rule(movie_rule) if movie_rule else None
            tv_groups = parse_filter_rule(tv_rule) if tv_rule else None
            cfg = load_subscribe_config()
            movie_cfg, tv_cfg = cfg.get("movie"), cfg.get("tv")
            rule_name_map: Dict[str, str] = {}
            try:
                rule_name_map = {
                    str(g.get("rule", "")): str(g.get("name") or "")
                    for g in (load_wash_rules().get("all") or [])
                }
            except Exception:
                pass
            rows = self._db.list_items(server_id=sid, size=5000)
            bad: List[dict] = []
            waiting: List[dict] = []
            # 海报代理（仪表盘 / 等待页海报墙）
            client = None
            try:
                client = self._pool.by_server_id(sid) if self._pool else None
            except Exception:
                client = None

            def _item_poster(item_id: str) -> str:
                if not client or not item_id:
                    return ""
                try:
                    return self._poster_proxy(
                        f"{client.base_url}/emby/Items/{item_id}/Images/Primary"
                        f"?maxHeight=300&maxWidth=200&api_key={client.api_key}"
                    )
                except Exception:
                    return ""

            for it in rows.get("items", []):
                it_type = it.get("type")
                if it_type not in ("Movie", "Series"):
                    continue
                if ftype and it_type != ftype:
                    continue
                eff_movie_rule = self._library_rule(it.get("library_name"), movie_rule)
                eff_tv_rule = self._library_rule(it.get("library_name"), tv_rule)
                m_groups = parse_filter_rule(eff_movie_rule) if eff_movie_rule else None
                t_groups = parse_filter_rule(eff_tv_rule) if eff_tv_rule else None
                custom_cfg = self._library_custom(it.get("library_name"))
                is_custom = custom_cfg is not None
                # 洗版等待：开启时未到期条目不参与判定，移入 waiting（洗版页不显示）
                if False:  # v1.5 停用 TMDb 上映/未完结等待；等待页只显示已订阅记录
                    try:
                        w = eval_wait(
                            it,
                            self._wash_wait_movie_days,
                            self._wash_wait_tv_days,
                            refetch=False,
                        )
                        if w.get("release_date") and (it.get("release_date") or it.get("releaseDate")) != w.get("release_date"):
                            self._db.update_release_info(
                                sid, it.get("item_id", ""),
                                w.get("release_date") or "", w.get("status") or "",
                            )
                        if w.get("waiting"):
                            waiting.append({
                                "item_id": it.get("item_id"),
                                "type": it_type,
                                "title": it.get("title"),
                                "release_date": w.get("release_date") or "",
                                "status": w.get("status") or "",
                                "days": w.get("days", 0),
                                "reason": w.get("reason") or "",
                            })
                            continue
                    except Exception as e:
                        logger.warning(f"[wash_check] 等待判定失败 {it.get('title')}: {e}")
                res = it.get("v_res_class") or ""
                reasons: List[str] = []
                ep_detail: List[dict] = []
                levels: Optional[List[dict]] = None
                closest: Optional[dict] = None
                fallback_level: Optional[int] = None
                if it_type == "Movie":
                    if is_custom:
                        _streams = None
                        if self._need_stream_judge(custom_cfg):
                            try:
                                _streams = self._db.list_streams_short(
                                    sid, [str(it.get("item_id") or "")],
                                    ("Audio", "Subtitle")).get(str(it.get("item_id") or ""), [])
                            except Exception:
                                _streams = []
                        reasons = self._judge_custom_item(it, custom_cfg, _streams)
                        if not reasons:
                            continue
                    elif m_groups is not None:
                        hit = hit_level_by_rule(it, m_groups)
                        if hit == 1:
                            continue  # 最高优先组达标，直接移出
                        levels = rule_levels_detail_item(it, m_groups)
                        closest = closest_summary(levels)
                        if hit > 1:
                            # 被次一级兜住 → 留列表，黄兜底标记；仅命中最后一条才称「兜底」
                            _last = hit == len(m_groups)
                            reasons = [f"命中「{_lvl_txt(hit)}」" +
                                       ("兜底（未达最高优先组）" if _last else "（未达最高优先组）")]
                            fallback_level = hit
                        else:
                            reasons = judge_by_rule_item(it, m_groups)[1]
                    else:
                        reasons = judge_item(it, movie_cfg)
                        if not reasons:
                            continue
                    w, h = it.get("v_width") or 0, it.get("v_height") or 0
                    if w and h:
                        res = f"{w}×{h}"
                else:  # Series
                    eps = self._db.list_series_episodes(sid, it.get("item_id", ""))
                    if is_custom:
                        _sm = None
                        if self._need_stream_judge(custom_cfg):
                            try:
                                _sm = self._db.list_streams_short(
                                    sid, [str(e.get("item_id") or "") for e in eps],
                                    ("Audio", "Subtitle"))
                            except Exception:
                                _sm = {}
                        reasons, ep_detail = self._judge_custom_series(eps, custom_cfg, _sm)
                        if not reasons:
                            continue
                        levels = None
                        closest = None
                        fallback_level = None
                    elif t_groups is not None:
                        fbs = [hit_level_by_rule(e, t_groups) for e in eps]
                        if fbs and all(x >= 1 for x in fbs):
                            # 全部单集都被某层兜住 → 未达最高优先的留列表标黄
                            deepest = max(fbs)
                            if deepest == 1:
                                continue
                            levels = rule_levels_detail_series(eps, t_groups)
                            closest = closest_summary(levels)
                            _last = deepest == len(t_groups)
                            reasons = [f"命中「{_lvl_txt(deepest)}」" +
                                       ("兜底（全部单集）" if _last else "（全部单集，未达最高优先组）")]
                            fallback_level = deepest
                            ep_detail = []
                        else:
                            reasons, ep_detail = judge_by_rule_episodes_detail(eps, t_groups)
                            if not reasons:
                                continue
                            levels = rule_levels_detail_series(eps, t_groups)
                            closest = closest_summary(levels)
                            fallback_level = None
                    else:
                        reasons = judge_episodes(eps, tv_cfg)
                        ep_detail = []
                        if not reasons:
                            continue
                    # 分辨率 chip：优先用单集流宽高（如 1920×1080），次选顶层 v_res_class
                    wh: Dict[str, int] = {}
                    for e in eps:
                        w, h = e.get("v_width") or 0, e.get("v_height") or 0
                        if w and h:
                            k = f"{w}×{h}"
                            wh[k] = wh.get(k, 0) + 1
                    if wh:
                        res = max(wh, key=lambda k: wh[k])
                    if not res:
                        res = next((e.get("v_res_class") for e in eps if e.get("v_res_class")), "")
                bad.append({
                    "item_id": it.get("item_id"),
                    "type": it_type,
                    "title": it.get("title"),
                    "poster_url": _item_poster(str(it.get("item_id") or "")),
                    "rule_name": ("分库自定义参数" if is_custom else
                                  ((rule_name_map.get(eff_movie_rule) or "电影规则组")
                                   if m_groups is not None and it_type == "Movie"
                                   else (rule_name_map.get(eff_tv_rule) or "剧集规则组")
                                   if t_groups is not None and it_type == "Series"
                                   else None)),
                    "v_res_class": res,
                    "v_hdr": it.get("v_hdr") or "",
                    "v_codec": it.get("v_codec") or "",
                    "v_fps": it.get("v_fps") or 0,
                    "avg_bitrate": it.get("avg_bitrate") or 0,
                    "container": it.get("container") or "",
                    "reasons": reasons,
                    "detail": ep_detail,
                    "levels": levels,
                    "closest": closest,
                    "fallback_level": fallback_level,
                })
            return {"success": True, "movie_cfg": movie_cfg, "tv_cfg": tv_cfg,
                    "rule_mode": movie_groups is not None or tv_groups is not None,
                    "total_bad": len(bad), "items": bad,
                    "wait_enabled": bool(self._wash_wait), "waiting": waiting}
        except Exception as e:
            logger.error(f"洗版检查失败: {e}\n{traceback.format_exc()}")
            return {"success": False, "message": str(e)}

    def _api_poster(self, data: Optional[dict] = None):
        """图片代理：后端直连 Emby 拉图（Primary 海报 / Logo 片名透明图），转 data URL 返回。
        默认拉 Primary 小海报；传 image_type=Logo 拉片名 Logo（maxWidth 默认 600）。"""
        try:
            req = data or {}
            sid_in = str(req.get("server_id") or req.get("serverSkey") or "").strip()
            item_id = str(req.get("item_id") or "").strip()
            if not sid_in or not item_id:
                return {"success": False, "message": "缺少 server_id / item_id"}
            sid, err = self._require_server_id({"server_id": sid_in})
            if err:
                return err
            client = self._pool.by_server_id(sid) if self._pool else None
            if not client:
                return {"success": False, "message": "Emby 服务未连接"}
            image_type = str(req.get("image_type") or "Primary").strip() or "Primary"
            if image_type == "Logo":
                max_w, max_h = int(req.get("max_width") or 600), int(req.get("max_height") or 0)
            else:
                max_w, max_h = int(req.get("max_width") or 140), int(req.get("max_height") or 200)
            body, ctype = client.get_image_bytes(item_id, max_width=max_w, max_height=max_h, image_type=image_type)
            if not body:
                return {"success": False, "message": "图片获取失败"}
            import base64
            data_url = "data:%s;base64,%s" % (ctype or "image/jpeg", base64.b64encode(body).decode())
            return {"success": True, "data_url": data_url}
        except Exception as e:
            logger.error(f"图片代理失败: {e}")
            return {"success": False, "message": str(e)}

    def _api_wash_rules(self, data: Optional[dict] = None):
        """读取 MP 过滤规则组与洗版优先级链（洗版页下拉选择用）。"""
        try:
            w = load_wash_rules()
            return {"success": True, "chain": w.get("chain") or [],
                    "all": w.get("all") or [], "rules": list(w.get("all") or [])}
        except Exception as e:
            logger.error(f"洗版规则组读取失败: {e}")
            return {"success": False, "message": str(e)}

    def _api_wait_list(self, data: Optional[dict] = None):
        """洗版等待：返回已添加订阅的条目（按季一条），等待洗版完成。

        不再判定 TMDb 上映/未完结；只展示本插件成功加入 MP 订阅的记录。
        """
        try:
            sid, err = self._require_server_id(data or {})
            if err:
                return err
            ftype = str((data or {}).get("type") or "").strip()
            rows = self._db.list_subscriptions(sid)
            out: List[dict] = []
            for r in rows:
                it_type = r.get("type") or ""
                if ftype and it_type != ftype:
                    continue
                season = int(r.get("season") or 0)
                eps = r.get("episodes") or []
                if it_type == "Series":
                    reason = f"已添加订阅 · S{season}" + (f" {len(eps)} 集" if eps else "")
                    if eps:
                        reason += "（" + "、".join(f"E{n}" for n in eps) + "）"
                else:
                    reason = "已添加订阅 · 全片"
                poster = ""
                try:
                    pr = self._api_poster({
                        "server_id": sid, "item_id": r.get("item_id"),
                        "image_type": "Primary", "max_width": 200, "max_height": 300,
                    })
                    if pr.get("success"):
                        poster = pr.get("data_url") or ""
                except Exception:
                    poster = ""
                out.append({
                    "item_id": r.get("item_id"),
                    "type": it_type,
                    "title": r.get("title") or "",
                    "release_date": "",
                    "status": "正在订阅洗版",
                    "days": 0,
                    "reason": reason,
                    "season": season,
                    "episodes": eps,
                    "poster": poster,
                    "updated_at": r.get("updated_at") or "",
                })
            return {"success": True, "wait_enabled": True,
                    "total": len(out), "items": out}
        except Exception as e:
            logger.error(f"洗版等待列表失败: {e}")
            return {"success": False, "message": str(e)}

    def _api_skip_subscription(self, data: Optional[dict] = None):
        """从插件洗版等待记录中移除一条（不删除 MP 订阅本身）。"""
        try:
            sid, err = self._require_server_id(data or {})
            if err:
                return err
            item_id = str((data or {}).get("item_id") or "").strip()
            if not item_id:
                return {"success": False, "message": "缺少 item_id"}
            season = int((data or {}).get("season") or 0)
            rid = ""
            for rec in self._db.list_subscriptions(sid):
                if str(rec.get("item_id") or "") == item_id and int(rec.get("season") or 0) == season:
                    rid = str(rec.get("subscribe_id") or "")
                    break
            deleted_mp = False
            if rid:
                try:
                    from app.chain.subscribe import SubscribeChain
                    deleted_mp = bool(SubscribeChain()._delete_subscription(int(rid)))
                except Exception as e:
                    logger.warning(f"[skip] 删除 MP 订阅 {rid} 失败: {e}")
            self._db.delete_subscription(sid, item_id, season)
            return {"success": True, "deleted_mp": deleted_mp,
                    "message": "已删除 MP 订阅并移出洗版等待" if deleted_mp else "已从洗版等待移除"}
        except Exception as e:
            logger.error(f"跳过洗版等待失败: {e}")
            return {"success": False, "message": str(e)}

    def _missing_seasons(self, sid: str, series_id: str,
                         tv_rule: str = "", tv_cfg: Optional[dict] = None) -> List[dict]:
        """按剧集规则/自定义参数算出每季异常集，供按季订阅。

        返回 [{season, episodes:[集号], total, start_episode}]。
        MP 只能按季订阅，start_episode 取该季最早异常集。
        """
        eps = self._db.list_series_episodes(sid, series_id)
        groups = parse_filter_rule(tv_rule) if tv_rule else None
        by_season: Dict[int, List[int]] = {}
        season_total: Dict[int, int] = {}
        for e in eps:
            try:
                season_no = int(e.get("season_no") or 0)
                episode_no = int(e.get("episode_no") or 0)
            except (TypeError, ValueError):
                continue
            if season_no <= 0 or episode_no <= 0:
                continue
            season_total[season_no] = season_total.get(season_no, 0) + 1
            bad = False
            if groups is not None:
                bad = hit_level_by_rule(e, groups) != 1
            elif tv_cfg:
                bad = bool(judge_item(e, tv_cfg))
            if bad:
                by_season.setdefault(season_no, []).append(episode_no)
        out: List[dict] = []
        for season_no in sorted(by_season):
            nums = sorted(set(by_season[season_no]))
            out.append({
                "season": season_no,
                "episodes": nums,
                "total": season_total.get(season_no) or len(nums),
                "start_episode": nums[0],
            })
        return out

    def _subscribe_row_all_seasons(self, sid: str, row: dict, rule_group: str = "") -> List[dict]:
        """按条目订阅：电影一条；剧集按异常季各一条（MP 按季订阅）。

        返回 [{season, success, message, subscribe_id}]，供批量订阅统计。
        """
        if row.get("type") != "Series":
            r = self._subscribe_one(sid, row, rule_group)
            return [{"season": None, **r}]
        tv_cfg = load_subscribe_config().get("tv")
        seasons = self._missing_seasons(sid, row.get("item_id") or "", rule_group, tv_cfg)
        if not seasons:
            return [{"season": None, "success": False, "message": "没有需要补订的季"}]
        out: List[dict] = []
        for s in seasons:
            r = self._subscribe_one(
                sid, row, rule_group,
                season=s.get("season"),
                total_episode=s.get("total"),
                start_episode=s.get("start_episode"),
                episodes=s.get("episodes") or [],
            )
            out.append({"season": s.get("season"), **r})
        return out

    def _subscribe_one(self, sid: str, row: dict, rule_group: str = "",
                       season: Optional[int] = None,
                       total_episode: Optional[int] = None,
                       start_episode: Optional[int] = None,
                       episodes: Optional[List[int]] = None) -> dict:
        """按单条启动 MP 订阅（admin）：按 MP 用户自定义订阅品质配置发起。
        剧集可指定 season / total_episode / start_episode，按「季」订阅（MP 无单集订阅）。
        rule_group 传入 MP 过滤规则表达式（空=按订阅默认品质）。返回 {success, message, subscribe_id}。"""
        try:
            cfg = load_subscribe_config()
            is_movie = row.get("type") == "Movie"
            conf = cfg.get("movie" if is_movie else "tv") or {}
            try:
                from app.chain.subscribe import SubscribeChain
                from app.schemas.types import MediaType
            except Exception as e:
                logger.error(f"订阅组件导入失败: {e}")
                return {"success": False, "message": f"订阅组件不可用：{e}"}
            title = (row.get("title") or "").strip() or "未命名"
            # 年份：当前 MP 订阅 add() 必填 year；从 Emby 取 ProductionYear，取不到回退 2000
            year_str = "2000"
            try:
                client = self._pool.by_server_id(sid) if self._pool else None
                if client:
                    it = client.fetch_item(row.get("item_id") or "") or {}
                    pv = it.get("ProductionYear")
                    if pv:
                        year_str = str(pv)
            except Exception as e:
                logger.warning(f"[subscribe] 读取年份失败: {e}")
            # MP 订阅的 filter_groups 存/显的是「规则组名」（按名解析规则），
            # 而下拉 value 绑定的是规则表达式 → 反查为组名再传给订阅
            if rule_group:
                _grp_name = ""
                for _g in (load_wash_rules().get("all") or []):
                    if str(_g.get("rule") or "") == rule_group:
                        _grp_name = str(_g.get("name") or "")
                        break
                if not _grp_name:
                    # 兼容前端直接传组名
                    for _g in (load_wash_rules().get("all") or []):
                        if str(_g.get("name") or "") == rule_group:
                            _grp_name = rule_group
                            break
                if _grp_name:
                    rule_group = _grp_name
            chain = SubscribeChain()

            def _call():
                kwargs: dict = dict(
                    mtype=MediaType.MOVIE if is_movie else MediaType.TV,
                    title=title,
                    year=year_str,
                    season=season,
                    username="admin",
                    best_version=1,
                    resolution=conf.get("resolution"),
                    quality=conf.get("quality"),
                    effect=conf.get("effect"),
                    exist_ok=True,
                )
                if not is_movie:
                    kwargs["total_episode"] = total_episode
                    if start_episode is not None:
                        kwargs["start_episode"] = start_episode
                if rule_group:
                    kwargs["filter_groups"] = [rule_group]
                return chain.add(**kwargs)

            try:
                res = _call()
            except TypeError as te:
                # 订阅链版本差异：退化为不带品质参数
                logger.warning(f"[subscribe] 品质参数不支持，降级调用: {te}")
                try:
                    res = chain.add(
                        mtype=MediaType.MOVIE if is_movie else MediaType.TV,
                        title=title,
                        year=year_str,
                        season=season,
                        total_episode=total_episode,
                        username="admin",
                        best_version=1,
                        filter_groups=[rule_group] if rule_group else None,
                        exist_ok=True,
                    )
                except Exception as e2:
                    return {"success": False, "message": f"订阅失败：{e2}"}
            rid = ""
            msg = ""
            if isinstance(res, (tuple, list)):
                rid = str(res[0] or "") if res else ""
                msg = str(res[1] or "") if len(res) > 1 else ""
            else:
                msg = str(res or "")
            if rid and rid != "None":
                try:
                    self._db.record_subscription(
                        sid, row.get("item_id") or "", title, row.get("type") or "",
                        season or 0, episodes or [], subscribe_id=rid,
                    )
                except Exception as _e:
                    logger.warning(f"[subscribe] 记录洗版等待失败: {_e}")
                self._push_log("INFO", f"已添加订阅洗版：{title}")
                return {"success": True, "message": f"已添加订阅：{title}", "subscribe_id": rid}
            return {"success": False, "message": msg or "订阅未成功（可能已存在相同订阅）"}
        except Exception as e:
            logger.error(f"一键订阅失败: {e}\n{traceback.format_exc()}")
            return {"success": False, "message": str(e)}

    def _api_subscribe(self, data: Optional[dict] = None):
        """一键订阅指定条目：电影整片；剧集按季订阅（MP 无单集订阅入口）。

        data:
          item_id, rule_group
          seasons: [{season, episodes?:[集号], total?:集数, start_episode?:集号}] 可选
          season / episodes 可选（单季）
        未显式传 seasons 时，按剧集规则/MP 品质配置自动算异常季与最早异常集。
        """
        try:
            sid, err = self._require_server_id(data or {})
            if err:
                return err
            item_id = (data or {}).get("item_id", "") or ""
            if not item_id:
                return {"success": False, "message": "缺少 item_id"}
            row = self._db.get_item(sid, item_id)
            if not row:
                return {"success": False, "message": "库中无此条目（请先扫描）"}
            rule_group = str((data or {}).get("rule_group") or "").strip()
            if not rule_group:
                _default = (self._wash_default_movie_rule if row.get("type") == "Movie"
                            else self._wash_default_tv_rule) or ""
                rule_group = self._library_subscribe_rule(row.get("library_name"), _default)
            if row.get("type") != "Series":
                return self._subscribe_one(sid, row, rule_group)

            raw = (data or {}).get("seasons") or []
            seasons: List[dict] = []
            if isinstance(raw, list):
                for x in raw:
                    if isinstance(x, dict):
                        try:
                            sn = int(x.get("season"))
                        except (TypeError, ValueError):
                            continue
                        nums = []
                        for n in (x.get("episodes") or []):
                            try:
                                nums.append(int(n))
                            except (TypeError, ValueError):
                                pass
                        total = x.get("total")
                        start = x.get("start_episode")
                        if start is None and nums:
                            start = min(nums)
                        seasons.append({"season": sn, "episodes": sorted(set(nums)),
                                        "total": total, "start_episode": start})
                    else:
                        try:
                            seasons.append({"season": int(x), "episodes": [], "total": None})
                        except (TypeError, ValueError):
                            pass
            elif (data or {}).get("season") is not None:
                try:
                    sn = int((data or {}).get("season"))
                except (TypeError, ValueError):
                    sn = 0
                nums = []
                for n in ((data or {}).get("episodes") or []):
                    try:
                        nums.append(int(n))
                    except (TypeError, ValueError):
                        pass
                seasons.append({"season": sn, "episodes": sorted(set(nums)), "total": None,
                                "start_episode": min(nums) if nums else None})

            if not seasons:
                tv_cfg = load_subscribe_config().get("tv")
                seasons = self._missing_seasons(sid, row.get("item_id") or "", rule_group, tv_cfg)
            if not seasons:
                return {"success": False, "message": "没有需要补订的季（可能已达标）"}

            ok: List[dict] = []
            failed: List[dict] = []
            for s in seasons:
                res = self._subscribe_one(
                    sid, row, rule_group,
                    season=s.get("season"),
                    total_episode=s.get("total"),
                    start_episode=s.get("start_episode"),
                    episodes=s.get("episodes") or [],
                )
                if res.get("success"):
                    ok.append({"season": s.get("season"), "subscribe_id": res.get("subscribe_id")})
                else:
                    failed.append({"season": s.get("season"), "message": res.get("message") or ""})
            title = row.get("title") or item_id
            labels = "、".join(f"S{x.get('season')}" for x in seasons)
            if ok and not failed:
                msg = f"已添加订阅：{title} {labels}"
            elif ok:
                msg = f"部分季订阅成功：{title} {labels}（失败 {len(failed)} 季）"
            else:
                msg = f"订阅失败：{title} {labels}；{failed[0].get('message') if failed else ''}"
            return {"success": bool(ok), "message": msg,
                    "season_count": len(seasons), "ok": ok, "failed": failed}
        except Exception as e:
            logger.error(f"一键订阅失败: {e}\n{traceback.format_exc()}")
            return {"success": False, "message": str(e)}

    def _api_subscribe_waiting(self, data: Optional[dict] = None):
        """一键订阅洗版等待页全部条目（洗版等待页右上角）：
        逐条按「前端显式选的 movie_rule/tv_rule → 回退设置页默认规则组 →
        回退 MP 订阅默认品质」发起订阅，返回成功/失败清单。"""
        try:
            sid, err = self._require_server_id(data or {})
            if err:
                return err
            movie_rule = str((data or {}).get("movie_rule") or "").strip()
            tv_rule = str((data or {}).get("tv_rule") or "").strip()
            if not movie_rule:
                movie_rule = self._wash_default_movie_rule or ""
            if not tv_rule:
                tv_rule = self._wash_default_tv_rule or ""
            rows = self._db.list_items(server_id=sid, size=5000)
            ok: List[dict] = []
            failed: List[dict] = []
            for it in rows.get("items", []):
                it_type = it.get("type")
                if it_type not in ("Movie", "Series"):
                    continue
                try:
                    w = eval_wait(it, self._wash_wait_movie_days, self._wash_wait_tv_days, refetch=False)
                except Exception as e:
                    logger.warning(f"[subscribe_waiting] 等待判定失败 {it.get('title')}: {e}")
                    continue
                if not w.get("waiting"):
                    continue
                rg = movie_rule if it_type == "Movie" else tv_rule
                try:
                    results = self._subscribe_row_all_seasons(sid, it, rg)
                except Exception as e:
                    failed.append({"item_id": it.get("item_id"), "title": it.get("title"),
                                   "message": str(e)})
                    continue
                good = [x for x in results if x.get("success")]
                bad = [x for x in results if not x.get("success")]
                if good:
                    ok.append({"item_id": it.get("item_id"), "title": it.get("title"),
                               "seasons": [x.get("season") for x in good]})
                if bad:
                    failed.append({"item_id": it.get("item_id"), "title": it.get("title"),
                                   "message": "；".join(str(x.get("message") or "") for x in bad)})
            return {"success": True, "total": len(ok) + len(failed),
                    "ok_count": len(ok), "failed_count": len(failed),
                    "ok": ok, "failed": failed}
        except Exception as e:
            logger.error(f"一键订阅等待失败: {e}\n{traceback.format_exc()}")
            return {"success": False, "message": str(e)}

    def _api_subscribe_items(self, data: Optional[dict] = None):
        """洗版页一键订阅：按 item_ids 清单批量订阅（右上角「一键订阅」）。
        规则组取前端当前页面选中的 movie_rule/tv_rule（未传则回退设置页默认规则组），
        逐条按 MP 订阅默认品质发起。"""
        try:
            sid, err = self._require_server_id(data or {})
            if err:
                return err
            raw = (data or {}).get("item_ids") or []
            if isinstance(raw, str):
                raw = [x for x in raw.replace("，", ",").replace(" ", "").split(",") if x]
            item_ids = [str(x) for x in raw if x]
            if not item_ids:
                return {"success": False, "message": "缺少 item_ids"}
            movie_rule = str((data or {}).get("movie_rule") or "").strip()
            tv_rule = str((data or {}).get("tv_rule") or "").strip()
            if not movie_rule:
                movie_rule = self._wash_default_movie_rule or ""
            if not tv_rule:
                tv_rule = self._wash_default_tv_rule or ""
            ok: List[dict] = []
            failed: List[dict] = []
            for iid in item_ids:
                row = self._db.get_item(sid, iid)
                if not row:
                    failed.append({"item_id": iid, "title": str(iid),
                                   "message": "库中无此条目（请先扫描）"})
                    continue
                rg = movie_rule if row.get("type") == "Movie" else tv_rule
                try:
                    results = self._subscribe_row_all_seasons(sid, row, rg)
                except Exception as e:
                    failed.append({"item_id": iid, "title": row.get("title") or iid,
                                   "message": str(e)})
                    continue
                good = [x for x in results if x.get("success")]
                bad = [x for x in results if not x.get("success")]
                if good:
                    ok.append({"item_id": iid, "title": row.get("title") or iid,
                               "seasons": [x.get("season") for x in good]})
                if bad:
                    failed.append({"item_id": iid, "title": row.get("title") or iid,
                                   "message": "；".join(str(x.get("message") or "") for x in bad)})
            return {"success": True, "total": len(ok) + len(failed),
                    "ok_count": len(ok), "failed_count": len(failed),
                    "ok": ok, "failed": failed}
        except Exception as e:
            logger.error(f"洗版一键订阅失败: {e}\n{traceback.format_exc()}")
            return {"success": False, "message": str(e)}

    def _api_queue(self, data: Optional[dict] = None):
        """洗版队列：规则评分排序（电影 + 剧按季共识缺失条目点名）。"""
        try:
            sid, err = self._require_server_id(data or {})
            if err:
                return err
            page = int((data or {}).get("page", 1) or 1)
            size = int((data or {}).get("size", 50) or 50)
            rows = self._db.list_items(server_id=sid, page=page, size=min(size, 200))
            scored = []
            for it in rows.get("items", []):
                if it.get("type") == "Episode":
                    continue  # 洗版队列只给电影/整剧，剧内异常走聚合点名
                sc = score_episode(it, self._rules)
                it["score"] = sc["score"]
                it["rule_hits"] = sc["hits"]
                it["cross_checks"] = filename_cross_check(it)
                scored.append(it)
            scored.sort(key=lambda x: x["score"], reverse=True)
            return {"success": True, "items": scored, "total": rows.get("total", 0)}
        except Exception as e:
            return {"success": False, "message": str(e)}

    def _api_multiversions(self, data: Optional[dict] = None):
        try:
            sid, err = self._require_server_id(data or {})
            if err:
                return err
            items = self._db.list_multiversions(sid)
            out = []
            for it in items:
                srcs = it.pop("multi_sources", [])
                # 评分取最优版本
                bv = best_version([it], self._rules)
                it["best_score"] = bv["best"]["score"] if bv.get("best") else 0
                out.append({"item": it, "sources": srcs})
            return {"success": True, "items": out}
        except Exception as e:
            return {"success": False, "message": str(e)}

    def _api_rules(self, data: Optional[dict] = None, method: str = "GET"):
        if method == "POST":
            rules = (data or {}).get("rules")
            if not isinstance(rules, list):
                return {"success": False, "message": "rules 需为数组"}
            self._rules = rules
            self.update_config(self._dump_config())
            self._push_log("INFO", "洗版规则已保存")
            return {"success": True, "rules": rules}
        return {"success": True, "rules": self._rules}

    def _api_servers(self, data: Optional[dict] = None, method: str = "GET"):
        if method == "POST":
            servers = (data or {}).get("servers")
            if not isinstance(servers, list):
                return {"success": False, "message": "servers 需为数组"}
            self._servers = servers
            self.update_config(self._dump_config())
            try:
                self._refresh_pool()
            except Exception:
                pass
            return {"success": True, "servers": servers}
        return {"success": True, "servers": getattr(self, "_servers", []) or []}

    def _api_clear_db(self, data: Optional[dict] = None, method: str = "POST"):
        """清除数据库：body 带 skey 仅清该服务器，否则清全部（媒体库页按钮）。"""
        try:
            skey = (data or {}).get("skey") or ""
            if skey:
                server_id = self._skey_to_server_id(skey) or skey
                n = self._db.purge_server(server_id)
                self._push_log("WARNING", f"已清除服务器 {skey} 数据库，删除 {n} 行")
            else:
                n = self._db.purge_all()
                self._push_log("WARNING", f"已清除全部数据库，删除 {n} 行")
            # 清空后压缩文件体积（WAL 截断 + VACUUM）
            try:
                self._db.shrink()
            except Exception as ve:
                logger.warning(f"[clear_db] 压缩失败: {ve}")
            logger.info(f"[clear_db] 已删除 {n} 行")
            return {"success": True, "deleted": n}
        except Exception as e:
            logger.error(f"清除数据库失败: {e}")
            return {"success": False, "message": str(e)}

    def _api_emby_libraries(self):
        """设置页媒体库多选：池内每台 Emby 的 VirtualFolders（只读，真实库路径）。"""
        try:
            out = []
            for skey in self._pool.skeys():
                c = self._pool.get(skey)
                if not c:
                    continue
                try:
                    libs = c.get_libraries() or []
                except Exception as e:
                    logger.warning(f"[Libraries] 拉取媒体库失败 {skey}: {e}")
                    libs = []
                out.append({
                    "skey": skey,
                    "server_name": c.server_name or self._pool.get_name(skey) or skey,
                    "server_url": getattr(c, "base_url", "") or "",
                    "server_id": self._skey_to_server_id(skey),
                    "libraries": libs,
                })
            return {"success": True, "data": out}
        except Exception as e:
            logger.error(f"媒体库列表失败: {e}")
            return {"success": False, "message": str(e)}

    # ============================================================
    # 配置 API（Vue 设置页）
    # ============================================================
    def _api_get_config(self):
        return {"success": True, **self._dump_config()}

    def _api_save_config(self, data: Optional[dict] = None):
        try:
            if not data:
                return {"success": False, "message": "无配置数据"}
            enabled = bool(data.get("enabled", self._enabled))
            self._load_config({
                constants.CFG_ENABLED: enabled,
                constants.CFG_SERVERS: data.get("servers", self._servers),
                constants.CFG_SELECTED_LIBRARIES: data.get("selected_libraries", self._selected_libraries),
                constants.CFG_RULES: data.get("rules", self._rules),
                constants.CFG_NOTIFY: bool(data.get("notify", self._notify)),
                constants.CFG_PAGE_SIZE: data.get("page_size", self._page_size),
                constants.CFG_SCAN_INTERVAL: data.get("scan_interval", self._scan_interval),
                constants.CFG_PROBE_PAGE_SIZE: data.get("probe_page_size", self._probe_page_size),
                constants.CFG_WEBHOOK_DELAY: data.get("webhook_delay", self._webhook_delay),
                constants.CFG_WASH_WAIT: bool(data.get("wash_wait", self._wash_wait)),
                constants.CFG_WASH_WAIT_MOVIE_DAYS: data.get("wash_wait_movie_days", self._wash_wait_movie_days),
                constants.CFG_WASH_WAIT_TV_DAYS: data.get("wash_wait_tv_days", self._wash_wait_tv_days),
                constants.CFG_WASH_DEFAULT_MOVIE_RULE: data.get("wash_default_movie_rule", self._wash_default_movie_rule),
                constants.CFG_WASH_DEFAULT_TV_RULE: data.get("wash_default_tv_rule", self._wash_default_tv_rule),
                constants.CFG_LIBRARY_RULES: data.get("library_rules", self._library_rules),
            })
            self.update_config(self._dump_config())
            try:
                self._refresh_pool()
            except Exception:
                pass
            self._push_log("INFO", "配置已保存")
            return {"success": True, "message": "配置已保存"}
        except Exception as e:
            logger.error(f"保存配置失败: {e}")
            return {"success": False, "message": str(e)}

    # ============================================================
    # 路由注册
    # ============================================================
    def get_api(self) -> List[dict]:
        return [
            {"path": "/status", "endpoint": self._api_status, "methods": ["GET"], "auth": "bear"},
            {"path": "/scan", "endpoint": self._api_scan, "methods": ["POST"], "auth": "bear"},
            {"path": "/scan_incremental", "endpoint": self._api_scan_incremental, "methods": ["POST"], "auth": "bear"},
            {"path": "/probe", "endpoint": self._api_probe, "methods": ["POST"], "auth": "bear"},
            {"path": "/stop", "endpoint": self._api_stop, "methods": ["POST"], "auth": "bear"},
            {"path": "/poster", "endpoint": self._api_poster, "methods": ["GET", "POST"], "auth": "bear"},
            {"path": "/items", "endpoint": self._api_items, "methods": ["GET", "POST"], "auth": "bear"},
            {"path": "/aggregate", "endpoint": self._api_aggregate, "methods": ["GET", "POST"], "auth": "bear"},
            {"path": "/wash_check", "endpoint": self._api_wash_check, "methods": ["GET", "POST"], "auth": "bear"},
            {"path": "/wash_rules", "endpoint": self._api_wash_rules, "methods": ["GET", "POST"], "auth": "bear"},
            {"path": "/wait_list", "endpoint": self._api_wait_list, "methods": ["GET", "POST"], "auth": "bear"},
            {"path": "/skip_subscription", "endpoint": self._api_skip_subscription, "methods": ["POST"], "auth": "bear"},
            {"path": "/subscribe", "endpoint": self._api_subscribe, "methods": ["POST"], "auth": "bear"},
            {"path": "/subscribe_waiting", "endpoint": self._api_subscribe_waiting, "methods": ["POST"], "auth": "bear"},
            {"path": "/subscribe_items", "endpoint": self._api_subscribe_items, "methods": ["POST"], "auth": "bear"},
            {"path": "/queue", "endpoint": self._api_queue, "methods": ["GET", "POST"], "auth": "bear"},
            {"path": "/multiversions", "endpoint": self._api_multiversions, "methods": ["GET", "POST"], "auth": "bear"},
            {"path": "/rules", "endpoint": self._api_rules, "methods": ["GET", "POST"], "auth": "bear"},
            {"path": "/servers", "endpoint": self._api_servers, "methods": ["GET", "POST"], "auth": "bear"},
            {"path": "/clear_db", "endpoint": self._api_clear_db, "methods": ["POST"], "auth": "bear"},
            {"path": "/emby_libraries", "endpoint": self._api_emby_libraries, "methods": ["GET"], "auth": "bear"},
            {"path": "/live_log", "endpoint": self._api_live_log, "methods": ["GET"], "auth": "bear"},
            {"path": "/config", "endpoint": self._api_get_config, "methods": ["GET"], "auth": "bear"},
            {"path": "/config", "endpoint": self._api_save_config, "methods": ["POST"], "auth": "bear"},
        ]

    # ============================================================
    # Webhook（增量入库主链路）
    # ============================================================
    def handle_webhook(self, event: Event):
        """Emby Webhook 入库事件 → 增量归一化入库。

        骨架阶段：接收事件、探测 server_id 路由、取条目详情入库；
        幂等（按 item_id upsert），聚合窗口/聚合通知后阶段完善。
        """
        if not getattr(self, "_enabled", False):
            return
        try:
            data = event.data
            if not isinstance(data, dict):
                return
            event_type = str(data.get("EventType") or data.get("event") or "")
            if "Library" not in event_type and "Item" not in event_type:
                return
            payload = data.get("Item", {}) or {}
            item_id = payload.get("Id") or data.get("Item_Id") or ""
            if not item_id:
                return
            server_id = str(data.get("ServerId") or data.get("server_id") or "")
            client = self._pool.by_server_id(server_id) if server_id else None
            if client is None:
                # 未注册：惰性刷新一次再查
                try:
                    self._refresh_pool()
                    client = self._pool.by_server_id(server_id) if server_id else None
                except Exception:
                    client = None
            if client is None:
                if not server_id:
                    return
                self._webhook_received = int(getattr(self, "_webhook_received", 0)) + 1
                self._push_log("WARNING", f"Webhook：未找到匹配的服务器（server_id={server_id}）")
                return
            # 媒体库门禁：该服务器配置过选择，则只收已勾选库的事件（未勾选→静默过滤）
            skey = self._pool.get_skey(server_id) if server_id else None
            lib_ids: List[str] = []
            if skey is not None and skey in self._selected_libraries:
                lib_ids = [str(x) for x in (self._selected_libraries.get(skey) or [])]
                if not lib_ids:
                    self._push_log("DEBUG", f"Webhook：{skey} 未勾选媒体库，事件被过滤（{item_id}）")
                    return
            parent = str(payload.get("ParentId") or "")
            if parent and lib_ids and parent not in lib_ids:
                return
            detail = client.fetch_item(item_id)
            if not detail:
                return
            if not parent:
                parent = str(detail.get("ParentId") or "")
                if parent and lib_ids and parent not in lib_ids:
                    return
            server_id = client.get_server_id() or server_id
            from .normalizer import normalize_item
            norm = normalize_item(detail, server_id)
            self._db.upsert_items([norm["item_row"]])
            self._db.replace_sources(server_id, item_id, norm["sources"])
            self._db.replace_streams(server_id, item_id, norm["streams"])
            self._webhook_received = int(getattr(self, "_webhook_received", 0)) + 1
        except Exception as e:
            logger.warning(f"Webhook 处理失败: {e}")

    # ============================================================
    # 停止
    # ============================================================
    def stop_service(self):
        logger.info("embyfileparam 停止信号")
        try:
            if getattr(self, "_stop_event", None) is not None:
                self._stop_event.set()
            th = getattr(self, "_scan_thread", None)
            if th and th.is_alive():
                th.join(timeout=3.0)
            with self._lock:
                self._is_running = False
                self._run_kind = ""
        except Exception:
            pass