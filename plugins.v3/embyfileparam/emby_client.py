"""
emby_client.py - Emby 服务器 API 封装（只读 + PlaybackInfo 探测）

单服务器客户端 + 多服务器管理器。全部接口均不产生任何写操作，
PlaybackInfo 触发 Emby 侧真实 ffprobe（IsPlayback=true 时 MediaStreams 全量返回）。

多服务器命名空间：
- 配置侧 skey = 「名_主机_端口」（_get_server_identifier，普通字符）
- 运行时 server_id = /emby/System/Info 的 Id（真实 GUID）
两者通过 __init__.py 的 _server_map 互相路由。
"""
import time
from typing import Any, Dict, List, Optional

import requests
from app.sdk.logging import logger
from app.schemas import ServiceInfo


class EmbyClient:
    """单台 Emby API 客户端。"""

    def __init__(self, base_url: str, api_key: str, service: Optional[ServiceInfo] = None,
                 user_id: Optional[str] = None, timeout: tuple = (10, 60),
                 use_proxy: bool = False):
        self.base_url = base_url.rstrip("/")
        self.api_key = api_key
        self.service = service
        self._user_id = user_id
        self.session = requests.Session()
        self.session.headers.update({
            "X-Emby-Token": api_key,
            "Content-Type": "application/json",
            "Accept": "application/json",
        })
        self.session.trust_env = use_proxy
        self.timeout = timeout

    # ---------------- 基础请求 ----------------
    def _get(self, path: str, params: Optional[dict] = None) -> Any:
        url = f"{self.base_url}{path}"
        try:
            resp = self.session.get(url, params=params, timeout=self.timeout)
            resp.raise_for_status()
            return resp.json()
        except Exception as e:
            logger.error(f"[EmbyClient] GET {url} 失败: {e}")
            return None

    def _post(self, path: str, params: Optional[dict] = None) -> Any:
        url = f"{self.base_url}{path}"
        try:
            resp = self.session.post(url, params=params, timeout=self.timeout)
            resp.raise_for_status()
            return resp.json() if resp.content else {}
        except Exception as e:
            logger.error(f"[EmbyClient] POST {url} 失败: {e}")
            return None

    def get_image_bytes(self, item_id: str, max_width: int = 0, max_height: int = 0, image_type: str = "Primary"):
        """拉取条目图片原图字节与 Content-Type（Primary 海报 / Logo 片名透明图，供插件代理）。"""
        params = {}
        if max_width:
            params["maxWidth"] = max_width
        if max_height:
            params["maxHeight"] = max_height
        url = f"{self.base_url}/Items/{item_id}/Images/{image_type}"
        try:
            resp = self.session.get(url, params=params, timeout=self.timeout)
            resp.raise_for_status()
            return resp.content, resp.headers.get("Content-Type", "image/jpeg")
        except Exception as e:
            resp = getattr(e, "response", None)
            if resp is not None and getattr(resp, "status_code", 0) == 404:
                logger.debug(f"[EmbyClient] 条目无图片 {image_type}: {item_id}")
            else:
                logger.warning(f"[EmbyClient] 拉取图片 {url} 失败: {e}")
            return None, ""

    def get_server_id(self) -> str:
        """运行时真实 ServerId（/emby/System/Info 的 Id，Webhook 报文同源 GUID）。"""
        try:
            r = self._get("/emby/System/Info")
            if r and r.get("Id"):
                return str(r.get("Id"))
        except Exception:
            pass
        return ""

    def get_server_info(self) -> Optional[dict]:
        r = self._get("/emby/System/Info")
        if r:
            # 缓存真名/系统信息，供 UI 展示（server_name 优先于 MP 注册名）
            try:
                self._server_name = str(r.get("ServerName") or "") or None
            except Exception:
                pass
        return r

    @property
    def server_name(self) -> str:
        """Emby System/Info 的 ServerName（真名），未探测到则空串。"""
        return getattr(self, "_server_name", "") or ""

    # ---------------- 用户 ----------------
    def _get_user_id(self) -> Optional[str]:
        if self._user_id:
            return self._user_id
        if self.service and self.service.instance:
            uid = getattr(self.service.instance, 'user', None)
            if uid:
                return uid
        if self.service:
            uid = getattr(self.service, 'user_id', None)
            if uid:
                return uid
        return self._get_admin_user_id()

    def _get_admin_user_id(self) -> Optional[str]:
        try:
            data = self._get("/Users") or []
            for u in data:
                policy = u.get("Policy", {})
                if policy.get("IsAdministrator"):
                    return u.get("Id")
            return data[0].get("Id") if data else None
        except Exception:
            return None

    # ---------------- 全量扫描 ----------------
    def fetch_items_page(self, start: int, limit: int,
                         include_types: tuple = ("Movie", "Series"),
                         library_ids: Optional[list] = None) -> Optional[dict]:
        """分页拉取混合类型条目（Recursive 一把梭会混入 Season/Episode，顶层只用
        Movie|Series；Episode 由 Shows/{id}/Episodes 整剧展开）。

        library_ids：非空时限定在指定媒体库内扫描。单库用 ParentId（媒体库根
        ItemId，Emby 对该参数的过滤最可靠），多库退化为 LibraryIds 逗号拼串。

        返回 {"Items": [...], "TotalRecordCount": int}，总数为该范围的条目数
        （含未列出的 Season/Episode），用于翻页终止判断。
        """
        fields = ["MediaSources", "Path", "DateCreated", "ProviderIds",
                  "SeriesId", "SeasonId", "ParentIndexNumber", "IndexNumber",
                  "SeriesName", "MediaStreams", "Overview", "ProductionYear",
                  "PremiereDate", "RunTimeTicks", "Container", "Size",
                  "SeasonNumber", "SeriesPresentationUniqueKey"]
        params: Dict[str, Any] = {
            "Recursive": "true",
            "IncludeItemTypes": ",".join(include_types),
            "Fields": ",".join(fields),
            "StartIndex": start,
            "Limit": limit,
            "SortBy": "SortName",
            "SortOrder": "Ascending",
        }
        if library_ids:
            _ids = [str(x) for x in library_ids if str(x)]
            if len(_ids) == 1:
                # 单库限定：ParentId=媒体库根 ItemId 才是 Emby 稳定生效的过滤方式
                params["ParentId"] = _ids[0]
            elif _ids:
                params["LibraryIds"] = ",".join(_ids)
        return self._get("/emby/Items", params=params)

    def fetch_series_episodes(self, series_id: str) -> List[dict]:
        """整剧拉取全部单集（Emby 该端点返回该剧全部季的全部 Episode，
        含 season 0 / 特典）。"""
        fields = ["MediaSources", "Path", "DateCreated", "ProviderIds",
                  "SeasonId", "ParentIndexNumber", "IndexNumber",
                  "MediaStreams", "RunTimeTicks", "Container", "Size"]
        data = self._get(f"/emby/Shows/{series_id}/Episodes", params={
            "Fields": ",".join(fields),
        })
        items = data.get("Items", []) if isinstance(data, dict) else (data or [])
        return list(items)

    def fetch_item(self, item_id: str) -> Optional[dict]:
        """单条目详情。"""
        params = {
            "Fields": "MediaSources,Path,DateCreated,ProviderIds,MediaStreams,"
                      "SeriesId,SeasonId,ParentIndexNumber,IndexNumber,RuntimeTicks,"
                      "SeriesName,ProductionYear"
        }
        user_id = self._get_user_id()
        if not user_id:
            return None
        return self._get(f"/Users/{user_id}/Items/{item_id}", params=params)

    # ---------------- 探测（PlaybackInfo）----------------
    def probe_playback(self, item_id: str) -> Optional[dict]:
        """触发真实 ffprobe：MediaStreams 为空条目用 PlaybackInfo 拿全量流。
        返回 {"MediaStreams": [...]} 或 None。"""
        user_id = self._get_user_id()
        if not user_id:
            return None
        return self._post(
            f"/emby/Items/{item_id}/PlaybackInfo",
            params={"UserId": user_id, "IsPlayback": "true"},
        )

    # ---------------- 媒体库（只读）----------------
    def get_libraries(self) -> List[Dict[str, Any]]:
        """媒体库列表（真实库路径）。"""
        result = []
        try:
            data = self._get("/Library/VirtualFolders")
            items = data if isinstance(data, list) else (data or {}).get("Items", []) or []
            for item in items:
                locs = item.get("Locations") or []
                path = next((str(x).strip() for x in locs if str(x or "").strip()), "")
                lib_id = str(item.get("ItemId") or item.get("Id") or "")
                if not lib_id:
                    continue
                result.append({
                    "Id": lib_id,
                    "Name": item.get("Name") or "",
                    "Type": item.get("CollectionType", "") or "unknown",
                    "Path": path,
                })
        except Exception as e:
            logger.warning(f"[Libraries] VirtualFolders 获取库列表失败: {e}")
        return result

    def ping(self) -> bool:
        """轻量连通性检查（System/Info 可回即在线）。"""
        return bool(self.get_server_info())


class EmbyServicePool:
    """多 Emby 服务器统一管理。

    key 逻辑：
    - skey：配置侧「名_主机_端口」（双命名空间之一，见 __init__._get_server_identifier）
    - server_id：运行时真实 GUID（/emby/System/Info 的 Id）
    """

    def __init__(self) -> None:
        self._clients: Dict[str, EmbyClient] = {}      # skey -> client
        self._server_ids: Dict[str, str] = {}          # skey -> server_id(GUID)
        self._skey_of: Dict[str, str] = {}             # server_id -> skey
        self._snames: Dict[str, str] = {}              # skey -> 显示名

    def register(self, skey: str, client: EmbyClient, server_id: str = "", name: str = "") -> None:
        self._clients[skey] = client
        if name:
            self._snames[skey] = name
        if server_id:
            self._server_ids[skey] = server_id
            self._skey_of[server_id] = skey

    def clear(self) -> None:
        self._clients.clear()
        self._server_ids.clear()
        self._skey_of.clear()
        self._snames.clear()

    def skeys(self) -> List[str]:
        return list(self._clients.keys())

    def get(self, skey: str) -> Optional[EmbyClient]:
        return self._clients.get(skey)

    def get_name(self, skey: str) -> str:
        return self._snames.get(skey, "")

    def get_skey(self, server_id: str) -> Optional[str]:
        return self._skey_of.get(server_id)

    def by_server_id(self, server_id: str) -> Optional[EmbyClient]:
        skey = self._skey_of.get(server_id)
        return self._clients.get(skey) if skey else None

    def get_server_id(self, skey: str) -> str:
        return self._server_ids.get(skey, "")

    def server_id_info(self) -> List[dict]:
        return [
            {"skey": k, "server_id": v, "online": True}
            for k, v in self._server_ids.items()
        ]


def build_client(base_url: str, api_key: str, user_id: str = "") -> EmbyClient:
    """按配置创建客户端（不探测，探测由调用方决定时机）。"""
    return EmbyClient(
        base_url=base_url,
        api_key=api_key,
        user_id=user_id or None,
    )