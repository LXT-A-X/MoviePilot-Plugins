"""wait.py - 洗版等待模块

通过宿主 TMDb 识别电影 / 剧集的「最后发布日期」：
- 电影：release_date（上映日）
- 剧集：last_air_date（最后一集播出日），并按 status 判定完结 / 未完结

用户配置等待天数（电影 / 剧集分开），发布日期 + 等待天数 未到的条目
标记为「洗版等待中（剩 N 天）」，不参与洗版检查不达标判定。

参考宿主参考插件 subscribeassistantenhanced 的完结判定（status 字段）：
Ended / Canceled 判定为完结；Returning Series / In Production 判定为未完结。
"""
from __future__ import annotations

import json
import re
from datetime import date, datetime, timedelta
from typing import Any, Dict, List, Optional, Tuple

from app.sdk.logging import logger

# 完结状态：TMDb TV status
_STATUS_ENDED = {"ended", "canceled"}
_STATUS_ONGOING = {"returning series", "in production", "planned", "pilot"}

_TMDB_API = None  # 懒加载 TmdbApi（宿主 SDK，避免 import 副作用）


def _tmdb_api():
    """懒加载宿主 TMDb API 单例；失败返回 None（由调用方兜底不等待）。"""
    global _TMDB_API
    if _TMDB_API is not None:
        return _TMDB_API
    try:
        from app.modules.themoviedb.tmdbapi import TmdbApi  # type: ignore
        _TMDB_API = TmdbApi()
        return _TMDB_API
    except Exception as e:
        logger.warning(f"[wait] TMDb SDK 加载失败: {e}")
        _TMDB_API = None
        return None


def _dt(s: str) -> Optional[date]:
    """'2024-05-01' → date；解析失败返回 None。"""
    if not s:
        return None
    m = re.match(r"(\d{4})-(\d{1,2})-(\d{1,2})", str(s))
    if not m:
        return None
    try:
        return date(int(m.group(1)), int(m.group(2)), int(m.group(3)))
    except ValueError:
        return None


def _today() -> date:
    return date.today()


def pending_days(release: Optional[date], wait_days: int) -> int:
    """发布日期已到（或缺失）返回 0；未到返回剩余等待天数。"""
    if not release or wait_days <= 0:
        return 0
    target = release + timedelta(days=wait_days)
    d = (target - _today()).days
    return d if d > 0 else 0


def is_ended(status: str) -> bool:
    """剧集是否完结（TMDb status）。未完结/未知 → False。"""
    return str(status or "").strip().lower() in _STATUS_ENDED


def fetch_release_info(
    tmdbid: Optional[str] = None, title: str = "", year: str = ""
) -> Tuple[Optional[date], Optional[str], str, Optional[str]]:
    """查 TMDb 拿最后发布日期、完结状态与下一集播出日。

    参考宿主参考插件 subscribeassistantenhanced 完结信号（E）：
    status=Ended/Canceled 判定完结；其余状态视为未完结。
    next_episode_to_air 存在 = 确凿仍在播（即使 status 滞后），
    用于 status 缺失/滞后时兜底「未完结」判定。

    返回 (release_date, status, source, next_air_date)：
    - release_date：电影 release_date / 剧集 last_air_date（都没有返回 None）
    - status：TMDb 原始状态（Ended / Returning Series…），查不到为 None
    - source：'tmdbid' / 'search' / ''
    - next_air_date：剧集下一集播出日（字符串，无则 ''）
    """
    api = _tmdb_api()
    if not api:
        return None, None, "", ""
    # 类型判定：有 tmdbid 优先；否则标题 + 年份搜索。
    info: Optional[dict] = None
    mtype = None
    try:
        from app.schemas.types import MediaType  # type: ignore
    except Exception:
        mtype = None

    if tmdbid:
        try:
            tid = int(tmdbid)
        except (TypeError, ValueError):
            tid = 0
        if tid > 0:
            # 电影 / 剧集都试：先 MOVIE 再 TV，取第一个有 date 的
            for mt in (MediaType.MOVIE, MediaType.TV):
                try:
                    _info = api.get_info(mtype=mt, tmdbid=tid)
                except Exception as e:
                    logger.warning(f"[wait] get_info tmdbid={tid} {mt} 失败: {e}")
                    _info = None
                if _info and (_info.get("release_date") or _info.get("last_air_date") or _info.get("status")):
                    info, mtype = _info, mt
                    break
    if not info and title:
        # 搜索兜底：按标题 + 年份
        try:
            from app.schemas.types import MediaType as _MT
            for mt in (_MT.MOVIE, _MT.TV):
                try:
                    if mt == _MT.MOVIE:
                        hits = api.search_movies(title=title, year=year or "")
                    else:
                        hits = api.search_tvs(title=title, year=year or "")
                except Exception as e:
                    logger.warning(f"[wait] search {mt} {title} 失败: {e}")
                    hits = []
                if hits:
                    info, mtype = hits[0], mt
                    break
        except Exception:
            pass
    if not info:
        return None, None, "", ""

    rd = info.get("release_date")
    # 剧集用 last_air_date 优先（最后分集播出日）
    if mtype is not None and getattr(mtype, "name", "") == "TV":
        rd = info.get("last_air_date") or rd
    d = _dt(rd)
    status = str(info.get("status") or "")
    # 下一集播出日：next_episode_to_air 存在 = 仍在播（未完结兜底信号）
    _nxt = info.get("next_episode_to_air") or {}
    next_air = ""
    if isinstance(_nxt, dict):
        next_air = str(_nxt.get("air_date") or "")
    return d, status or None, "tmdbid" if tmdbid else "search", next_air


def eval_wait(
    item: Dict[str, Any],
    wait_movie_days: int,
    wait_tv_days: int,
    *,
    refetch: bool = False,
) -> Dict[str, Any]:
    """单条目洗版等待判定。

    入参 item 需含：type（Movie/Series）、title、（可选）tmdb_id、release_date、release_status。
    返回 {waiting, days, release_date, status, title, reason}：
    - waiting=True：洗版等待中（应排除出洗版检查）
    - reason：等待原因（'等待上映后 N 天' / '未完结，等待最后一集'）
    """
    it_type = str(item.get("type") or "")
    title = str(item.get("title") or "")
    if it_type not in ("Movie", "Series"):
        return {"waiting": False, "reason": ""}

    rd = item.get("release_date") or item.get("releaseDate") or ""
    status = item.get("release_status") or ""
    next_air = item.get("next_air_date") or ""
    # Series 即使已有日期缓存，status 缺失时也强制补查一次（兜底在播判定）
    need_fetch = refetch or not rd or (it_type == "Series" and not status)
    if need_fetch:
        tmdbid = ""
        try:
            pids = json.loads(item.get("provider_ids") or "{}")
            tmdbid = str(pids.get("Tmdb") or pids.get("tmdb") or "")
        except Exception:
            pids = {}
            tmdbid = str(item.get("tmdb_id") or item.get("tmdbid") or "")
        if not tmdbid:
            tmdbid = str(item.get("tmdb_id") or item.get("tmdbid") or "")
        year = str(item.get("production_year") or item.get("year") or "")
        f_rd, f_status, _src, f_next = fetch_release_info(tmdbid=tmdbid or None, title=title, year=year)
        if f_rd or f_status or f_next:
            rd = f_rd.isoformat() if f_rd else rd
            status = f_status or status
            next_air = f_next or next_air
            # 回写（供调用方持久化到 db）
            item["release_date"] = rd
            item["release_status"] = status
            item["next_air_date"] = next_air

    rel = _dt(rd)
    if it_type == "Movie":
        days = pending_days(rel, wait_movie_days)
        if days > 0:
            return {"waiting": True, "days": days, "release_date": rd, "status": status,
                    "title": title, "reason": f"上映后等待 {wait_movie_days} 天再洗版"}
        return {"waiting": False, "days": 0, "release_date": rd, "status": status, "title": title, "reason": ""}

    # Series：未完结（In Production/Returning Series…或仍有下一集待播）→ 等待最后一集；
    # 完结（Ended/Canceled）→ 按最后播出日 + 等待天数。
    # 参考 subscribeassistantenhanced 完结信号（E）：Ended/Canceled 才算完结；
    # next_episode_to_air 存在视为确凿未完结（即使 status 缺失/滞后也兜底等待）。
    next_air_date = _dt(next_air)
    if next_air_date is not None:
        return {"waiting": True, "days": -1, "release_date": rd, "status": status,
                "next_air_date": next_air, "title": title,
                "reason": "剧集仍在播出（有下一集待播），等待完结后再洗版"}
    if status and not is_ended(status):
        return {"waiting": True, "days": -1, "release_date": rd, "status": status,
                "title": title, "reason": "剧集未完结，等待最后一集播出"}
    days = pending_days(rel, wait_tv_days)
    if days > 0:
        return {"waiting": True, "days": days, "release_date": rd, "status": status,
                "title": title, "reason": f"完结后等待 {wait_tv_days} 天再洗版"}
    return {"waiting": False, "days": 0, "release_date": rd, "status": status, "title": title, "reason": ""}