"""
scanner.py - 全量扫描 / 增量同步 / 探测续跑 主流程

职责：
- scan_full：可按「选中的媒体库」限定范围，分页拉 Movie|Series → 归一化 → 入库；
  Series 再整剧展开 Episode
- scan_incremental：MinDateLastSaved 水位为主，id diff 快照兜底
- probe_pass：probe_state!='done' 的条目分批 PlaybackInfo 触发真 ffprobe 补全

多服务器：每次调用绑定单台 client（server_id GUID 入参）。
libraries：None=整库；[lib_id,...]=仅扫这些库（Emby LibraryIds 限定）。
进度/停止均通过回调注入，本模块不感知 UI。
"""
from __future__ import annotations

import time
from typing import Any, Callable, Dict, List, Optional

from app.sdk.logging import logger

from . import constants
from .normalizer import normalize_item


def scan_full(server_id: str, client, db, page_size: int = constants.DEFAULT_PAGE_SIZE,
              libraries: Optional[List[str]] = None,
              progress: Optional[Callable[[dict], None]] = None,
              stop_check: Optional[Callable[[], bool]] = None) -> Dict[str, Any]:
    """全量扫描单台 Emby：Movie + Series 分页，Series 整剧展开 Episode。

    libraries：None=整库；[库Id,...]=逐库分页（各库 TotalRecordCount 独立终止）。
    返回 {items, movies, series, episodes, ok, error}。"""
    result = {"items": 0, "movies": 0, "series": 0, "episodes": 0, "ok": False, "error": ""}
    all_item_rows: List[dict] = []
    alive_ids: set = set()
    total_done = 0
    planned_total = 0
    if libraries:
        logger.info(f"[scan_full] {server_id} 扫描范围限定 {len(libraries)} 个媒体库：{libraries}")

    def _stopped() -> bool:
        return bool(stop_check and stop_check())

    # 扫描范围：None=整库一次循环；否则逐库一个循环
    scopes: List[Optional[List[str]]] = [None] if not libraries else [None] if libraries == [None] else [[x] for x in libraries]
    if libraries and not scopes:
        scopes = [[x] for x in libraries]

    # 库 Id → 库名（媒体库页左侧按分库分组展示）
    lib_name_map: dict = {}
    if libraries:
        try:
            for lib in client.get_libraries() or []:
                _lid = str(lib.get("ItemId") or lib.get("Id") or "")
                _lname = str(lib.get("Name") or "")
                if _lid:
                    lib_name_map[_lid] = _lname
        except Exception:
            pass

    for lib_set in scopes:
        if _stopped():
            break
        lib_name = ""
        if lib_set:
            _lid = str(lib_set[0] or "")
            lib_name = lib_name_map.get(_lid, "")
        start = 0
        total = None
        scope_planned = 0
        while total is None or start < total:
            if _stopped():
                result["error"] = "已停止"
                break
            page = client.fetch_items_page(start, page_size, constants.ITEM_TYPES_FULL,
                                           library_ids=lib_set)
            if not page:
                result["error"] = f"分页拉取失败（起点 {start}）"
                break
            items = page.get("Items") or []
            total = int(page.get("TotalRecordCount") or 0)
            # 每个库只累计一次总数（每页都返回同一个 TotalRecordCount）
            if not scope_planned and total:
                scope_planned = total
                planned_total += total
            if progress:
                total_done += len(items)
                progress({"phase": "full", "done": total_done, "total": planned_total})

            for raw in items:
                if _stopped():
                    break
                it_type = raw.get("Type", "")
                it_id = str(raw.get("Id") or "")
                if not it_id:
                    continue
                alive_ids.add(it_id)
                norm = normalize_item(raw, server_id)
                norm["item_row"]["library_name"] = lib_name
                all_item_rows.append(norm["item_row"])
                db.replace_sources(server_id, it_id, norm["sources"])
                db.replace_streams(server_id, it_id, norm["streams"])
                if it_type == "Movie":
                    result["movies"] += 1
                else:
                    result["series"] += 1
                    eps = client.fetch_series_episodes(it_id)
                    if eps:
                        planned_total += len(eps)
                    for eraw in eps:
                        if _stopped():
                            break
                        eid = str(eraw.get("Id") or "")
                        if not eid:
                            continue
                        alive_ids.add(eid)
                        enorm = normalize_item(eraw, server_id)
                        enorm["item_row"]["series_id"] = it_id
                        enorm["item_row"]["library_name"] = lib_name
                        enorm["item_row"]["season_id"] = str(eraw.get("SeasonId") or "")
                        enorm["item_row"]["season_no"] = (
                            int(eraw.get("ParentIndexNumber") or 0) or None
                        )
                        enorm["item_row"]["episode_no"] = (
                            int(eraw.get("IndexNumber") or 0) or None
                        )
                        all_item_rows.append(enorm["item_row"])
                        db.replace_sources(server_id, eid, enorm["sources"])
                        db.replace_streams(server_id, eid, enorm["streams"])
                        result["episodes"] += 1
                        total_done += 1
                        if progress and result["episodes"] % 50 == 0:
                            progress({"phase": "full", "done": total_done, "total": planned_total})
            start += len(items) if items else page_size

    try:
        if all_item_rows:
            db.upsert_items(all_item_rows)
        result["items"] = len(all_item_rows)
    except Exception as e:
        logger.error(f"[scan_full] 批量入库失败: {e}")
        result["error"] = str(e)
        return result

    try:
        db.set_full_ids(server_id, sorted(alive_ids))
        db.set_watermark(server_id, "full", time.strftime("%Y-%m-%d %H:%M:%S"))
        if not _stopped():
            # 收敛清理：删除本次范围内不存在的旧条目（限定库后清掉其它库误扫数据）
            purged = db.purge_missing(server_id, alive_ids)
            if purged:
                logger.info(f"[scan_full] 收敛清理 {purged} 条不在本次扫描范围的旧条目")
    except Exception as e:
        logger.warning(f"[scan_full] sync_state 写失败: {e}")
    result["ok"] = True
    return result


def scan_incremental(server_id: str, client, db,
                     libraries: Optional[List[str]] = None,
                     progress: Optional[Callable[[dict], None]] = None,
                     stop_check: Optional[Callable[[], bool]] = None) -> Dict[str, Any]:
    """增量同步：MinDateLastSaved 水位主入口 + id diff 兜底。

    骨架阶段复用全量分页 + 快照差值（真正水位过滤待 client 支持
    MinDateLastSaved 参数后续接入）。"""
    return scan_full(server_id, client, db, page_size=constants.DEFAULT_PAGE_SIZE,
                     libraries=libraries, progress=progress, stop_check=stop_check)


def probe_pass(server_id: str, client, db, page_size: int = constants.DEFAULT_PROBE_PAGE_SIZE,
               progress: Optional[Callable[[dict], None]] = None,
               stop_check: Optional[Callable[[], bool]] = None,
               sleep_between: float = 0.05,
               item_ids: Optional[list] = None,
               series_id: str = "",
               include_failed: bool = True) -> Dict[str, Any]:
    """PlaybackInfo 探测续跑：对 probe_state!='done' 条目分批触发真 ffprobe。

    item_ids：仅探测指定条目（右栏「探测参数」）；series_id：仅探测该剧全部单集
    （右栏「探测本剧单集」）。限流 sleep 0.05~0.1s；断点续跑靠 probe_state 标记。

    include_failed=False（扫描后自动探测用）：跳过 probe_state='failed' 的条目，
    避免 Emby 侧 PlaybackInfo 稳定 500 的条目被自动循环无限重拾刷屏；
    手动探测（默认 True）仍可对失败条目主动重试。
    返回 {probed, success, failed, ok}。"""
    from .db import get_db as _get_db
    db = db or _get_db()
    states = "('', 'pending')" if not include_failed else "('', 'pending', 'failed')"
    where = ["server_id=?", f"probe_state IN {states}"]
    # 剧集顶层无媒体文件，PlaybackInfo 稳定 500，永不探测
    where.append("type != 'Series'")
    params: list = [server_id]
    if series_id:
        # series_id 可能匹配单集行的 series_id 或条目自身（兜底）
        where.append("(series_id=? OR item_id=?)")
        params += [series_id, series_id]
    if item_ids:
        where.append("item_id IN (%s)" % ",".join("?" * len(item_ids)))
        params += [str(x) for x in item_ids]
    rows = db._fetchall(
        "SELECT item_id, type, title, series_id, season_no, episode_no "
        "FROM items WHERE " + " AND ".join(where) + " LIMIT ?",
        tuple(params) + (page_size,),
    )
    result = {"probed": 0, "success": 0, "failed": 0, "ok": True}
    for r in rows:
        if stop_check and stop_check():
            result["ok"] = False
            break
        item_id = r["item_id"]
        info = client.probe_playback(item_id)
        if progress:
            progress({"phase": "probe", "item": r["title"] or item_id})
        # PlaybackInfo 的 MediaStreams 在各 MediaSource 内（每个版本自带一组流）。
        # 兼容部分 Emby 把流挂在顶级：视为单版本（src_idx=0）。
        srcs: List[dict] = []
        if info:
            top_streams = info.get("MediaStreams")
            mss = info.get("MediaSources") or []
            if top_streams:
                src0 = mss[0] if mss else {}
                srcs.append({
                    "Id": item_id,
                    "Path": src0.get("Path") or "",
                    "Container": src0.get("Container") or "",
                    "Size": src0.get("Size") or 0,
                    "Name": r["title"] or "",
                    "RunTimeTicks": src0.get("RunTimeTicks") or 0,
                    "MediaStreams": top_streams,
                })
            else:
                for s in mss:
                    if s.get("MediaStreams"):
                        srcs.append(s)
        if not srcs:
            db._exec(
                "UPDATE items SET probe_state='failed' WHERE server_id=? AND item_id=?",
                (server_id, item_id),
            )
            result["failed"] += 1
        else:
            raw_shell = _fake_raw_from_streams(item_id, r["type"], r["title"], srcs, ep=r)
            try:
                norm = normalize_item(raw_shell, server_id)
                norm["item_row"]["probe_state"] = "done"
                db.upsert_item(norm["item_row"])
                db.replace_streams(server_id, item_id, norm["streams"])
                result["success"] += 1
            except Exception as e:
                logger.warning(f"[probe_pass] 回写探测结果失败 {item_id}: {e}")
                db._exec(
                    "UPDATE items SET probe_state='failed' WHERE server_id=? AND item_id=?",
                    (server_id, item_id),
                )
                result["failed"] += 1
        time.sleep(sleep_between)
    result["probed"] = result["success"] + result["failed"]
    return result


def _fake_raw_from_streams(item_id: str, it_type: str, title: str,
                           srcs: List[dict],
                           ep: Optional[dict] = None) -> dict:
    """PlaybackInfo 只返回 MediaStreams，无完整条目字段；
    按源组装最小 raw 交给 normalizer 收敛视频口径/音轨标志。
    srcs 为 MediaSources 列表（每个版本一组流，缺省取首个的 Size 等给行级计算）。
    ep 为库中原行（series_id/season_no/episode_no）——探测 upsert 会整行覆盖，
    必须把季集元数据带回 raw，否则探测后单集丢失剧归属、聚合查询不到。"""
    ep = ep or {}
    srcs = srcs or []
    first = srcs[0] if srcs else {}
    run_ticks = 0
    for s in srcs:
        if s.get("RunTimeTicks"):
            run_ticks = int(s.get("RunTimeTicks") or 0)
            break
    if not run_ticks:
        run_ticks = int(first.get("RunTimeTicks") or 0)
    max_size = max((int(s.get("Size", 0) or 0) for s in srcs), default=0)

    def _rget(row, key):
        """兼容 sqlite3.Row 与 dict 的行取值。"""
        try:
            return row[key]
        except Exception:
            return None

    series_id = str(_rget(ep, "series_id") or "")
    season_no = _rget(ep, "season_no")
    episode_no = _rget(ep, "episode_no")
    return {
        "Id": item_id,
        "Type": it_type,
        "Name": title or "",
        "SeriesId": series_id,
        "ParentIndexNumber": int(season_no) if season_no else None,
        "IndexNumber": int(episode_no) if episode_no else None,
        "MediaSources": [
            {
                "Id": str(s.get("Id") or "") or item_id,
                "Path": s.get("Path") or "",
                "Container": s.get("Container") or "",
                "Size": s.get("Size") or 0,
                "Name": s.get("Name") or title or "",
                "MediaStreams": s.get("MediaStreams") or [],
            }
            for s in srcs
        ],
        "ProviderIds": {},
        "RunTimeTicks": run_ticks,
        "Size": max_size,
        "Container": first.get("Container") or "",
    }