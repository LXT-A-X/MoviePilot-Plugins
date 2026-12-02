"""
aggregator.py - 季内聚合与偏离点名（纯函数，无 IO）

聚合红线（PRD 拍板口径）：
- 季内每字段独立取众数；avg_bitrate 取中位数（偏离判据 < 中位数×0.5）
- v_fps 取众数；其余技术字段取众数
- 每字段独立点名不合并；偏离集合连续段合并（episode_no - ROW_NUMBER 同差值分组）
- 季内 < 4 集豁免（不判异常）
- season_no 0/NULL（SP/特典）隔离，不做同质比较
- 行级永不合并；跨季换源不算异常
- 多版本条目：先按 item 汇总取最优版本（见 __init__._best_version）再参与季内统计
"""
from __future__ import annotations

from collections import Counter
from statistics import median
from typing import Any, Dict, List, Optional

# 逐字段参与聚合的键（值型）
_DISCRETE_FIELDS = (
    "v_codec", "v_profile", "v_res_class", "v_hdr", "v_bitdepth",
    "v_width", "v_height",
)
_BITRATE_FIELD = "avg_bitrate"
_FPS_FIELD = "v_fps"
_FLAG_FIELDS = ("has_51", "has_atmos", "has_zh_sub", "has_zh_audio")

_FIELD_ZH = {
    "v_codec": "视频编码",
    "v_profile": "编码档位",
    "v_res_class": "分辨率",
    "v_hdr": "HDR",
    "v_bitdepth": "色深",
    "avg_bitrate": "平均码率",
    "v_fps": "帧率",
    "has_51": "5.1声道",
    "has_atmos": "全景声",
    "has_zh_sub": "中文字幕",
    "has_zh_audio": "中文音轨",
}


def _mode(values: List[Any]) -> Any:
    cnt = Counter(values)
    if not cnt:
        return ""
    # 并列取首个出现者：保持稳定
    best = None
    best_n = -1
    for v in values:
        n = cnt[v]
        if n > best_n:
            best_n = n
            best = v
    return best


def _ep_attr(ep: Dict[str, Any], key: str) -> Any:
    return ep.get(key)


def season_needs_aggregate(eps: List[Dict[str, Any]]) -> bool:
    """季内 < 4 集豁免。"""
    return len(eps) >= 4


def _merge_ranges(episodes_no: List[int]) -> List[str]:
    """集号连续段合并 → ["E07-E09", "E12"]。"""
    if not episodes_no:
        return []
    s = sorted(set(episodes_no))
    ranges: List[str] = []
    start = prev = s[0]
    for n in s[1:]:
        if n == prev + 1:
            prev = n
            continue
        ranges.append(f"E{start}" if start == prev else f"E{start}-E{prev}")
        start = prev = n
    ranges.append(f"E{start}" if start == prev else f"E{start}-E{prev}")
    return ranges


def aggregate_season(eps: List[Dict[str, Any]], season_no) -> Dict[str, Any]:
    """单季聚合：返回共识值 + 每字段偏离点名清单。"""
    eps = [e for e in eps if e.get("type") == "Episode"]
    eps = [e for e in eps if (e.get("season_no") or 0) == (season_no or 0)]
    result: Dict[str, Any] = {
        "season_no": season_no,
        "total": len(eps),
        "exempt": not season_needs_aggregate(eps),
        "consensus": {},
        "deviations": {},   # {field: {consensus, reason, episodes:[{no,value,short}]}}
    }
    if len(eps) < 4:
        return result

    by_ep = {e.get("episode_no"): e for e in eps if e.get("episode_no") is not None}

    # ── 离散字段：众数 ──
    for f in _DISCRETE_FIELDS:
        vals = [_ep_attr(e, f) for e in eps]
        con = _mode(vals)
        result["consensus"][f] = con
        dev = [e for e in eps if _ep_attr(e, f) != con and _ep_attr(e, f)]
        if dev:
            result["deviations"][f] = {
                "consensus": con,
                "reason": f"{_FIELD_ZH.get(f, f)}≠众数({con})",
                "episodes": [
                    {"no": e.get("episode_no"), "value": _ep_attr(e, f)}
                    for e in dev
                ],
                "ranges": _merge_ranges([e.get("episode_no") for e in dev]),
            }

    # ── 码率：中位数，判据 < 中位数×0.5 ──
    bitrates = [int(_ep_attr(e, _BITRATE_FIELD) or 0) for e in eps if _ep_attr(e, _BITRATE_FIELD)]
    if bitrates:
        med = median(bitrates)
        result["consensus"][_BITRATE_FIELD] = int(med)
        low = [e for e in eps if (int(_ep_attr(e, _BITRATE_FIELD) or 0) < med * 0.5) and _ep_attr(e, _BITRATE_FIELD)]
        if low:
            result["deviations"][_BITRATE_FIELD] = {
                "consensus": int(med),
                "reason": "码率低于中位数一半",
                "episodes": [
                    {"no": e.get("episode_no"), "value": int(_ep_attr(e, _BITRATE_FIELD) or 0)}
                    for e in low
                ],
                "ranges": _merge_ranges([e.get("episode_no") for e in low]),
            }

    # ── 帧率：众数（0=未探测，不参与统计，避免拉低众数）──
    fps_vals = [round(float(_ep_attr(e, _FPS_FIELD) or 0), 3) for e in eps]
    fps_probed = [v for v in fps_vals if v > 0]
    fps_con = _mode(fps_probed) or ""
    result["consensus"][_FPS_FIELD] = fps_con
    dev = [e for e in eps if round(float(_ep_attr(e, _FPS_FIELD) or 0), 3) != fps_con and _ep_attr(e, _FPS_FIELD)]
    if dev:
        result["deviations"][_FPS_FIELD] = {
            "consensus": fps_con,
            "reason": f"帧率≠众数({fps_con})",
            "episodes": [{"no": e.get("episode_no"), "value": _ep_attr(e, _FPS_FIELD)} for e in dev],
            "ranges": _merge_ranges([e.get("episode_no") for e in dev]),
        }

    # ── 标志字段（0/1）：众数 ──
    for f in _FLAG_FIELDS:
        vals = [_ep_attr(e, f) for e in eps]
        con = _mode(vals)
        result["consensus"][f] = con
        dev = [e for e in eps if _ep_attr(e, f) != con]
        if dev:
            result["deviations"][f] = {
                "consensus": con,
                "reason": f"{_FIELD_ZH.get(f, f)}≠多数({con})",
                "episodes": [{"no": e.get("episode_no"), "value": _ep_attr(e, f)} for e in dev],
                "ranges": _merge_ranges([e.get("episode_no") for e in dev]),
            }
    return result


def aggregate_series(eps: List[Dict[str, Any]]) -> Dict[str, Any]:
    """整剧按 season_no 分组聚合（SP/特典 = 0/NULL 隔离独立季）。

    每季附带 episodes 逐集明细（按集号升序），供前端逐集展示参数。
    """
    groups: Dict[str, List[Dict[str, Any]]] = {}
    for e in eps:
        sn = e.get("season_no") or 0
        groups.setdefault(str(sn), []).append(e)
    out = []
    for sn in sorted(groups, key=lambda x: (x != "0", x)):
        a = aggregate_season(groups[sn], groups[sn][0].get("season_no") or 0)
        a["episodes"] = _ep_rows(groups[sn])
        out.append(a)
    return {"seasons": out}


# 逐集明细透传字段（items 表列名 + audio/subtitle 流摘要 + versions 多版本，前端逐集展示用）
_EP_FIELDS = (
    "item_id", "episode_no", "title", "runtime_sec", "v_codec", "v_profile", "v_level", "v_width", "v_height",
    "v_res_class", "v_hdr", "v_fps", "v_bitdepth", "avg_bitrate",
    "v_pixfmt", "v_color_primaries", "v_color_transfer", "v_color_space",
    "v_interlaced", "v_ref_frames", "container", "size",
    "has_51", "has_atmos", "has_zh_sub", "has_zh_audio",
    "versions", "audio", "subtitle", "path",
)


def _ep_rows(eps: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """该季每集精简参数行：按集号升序、同集号去重（多版本/重复行只留首行）。"""
    rows: List[Dict[str, Any]] = []
    seen = set()
    for e in sorted(eps, key=lambda x: (x.get("episode_no") is None, x.get("episode_no") or 0)):
        no = e.get("episode_no")
        if no is None or no in seen:
            continue
        seen.add(no)
        rows.append({f: e.get(f) for f in _EP_FIELDS})
    return rows


def series_consensus_overview(groups: Dict[str, Any]) -> Dict[str, Any]:
    """整剧汇总视图（系列页顶部展示）：全季共识 + 异常季数。"""
    seasons = groups.get("seasons", [])
    abnormal = [s for s in seasons if s.get("deviations") and not s.get("exempt")]
    return {
        "season_count": len(seasons),
        "abnormal_count": len(abnormal),
        "abnormal_seasons": [s["season_no"] for s in abnormal],
    }