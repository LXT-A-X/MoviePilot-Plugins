"""
rules.py - 洗版筛选规则（field/op/value/weight 加权评分，纯函数）

规则示例：
{"field": "v_res_class", "op": "in", "value": ["2160p", "1080p"], "weight": 10, "name": "高清优先", "enabled": true}
{"field": "avg_bitrate", "op": "ge", "value": 8000000, "weight": 15, "name": "高码率", "enabled": true}
{"field": "has_atmos", "op": "eq", "value": 1, "weight": 8, "name": "全景声", "enabled": true}
{"field": "hdr_flags", "op": "not_in", "value": [], "weight": 0, "name": "禁SDR", "enabled": false}

评分：score = SUM(matched.weight)，淘汰阈值/排序由前端按 score 定。
"""
from __future__ import annotations

import re
from typing import Any, Dict, List, Optional

_SUPPORTED_OPS = ("in", "not_in", "eq", "ne", "ge", "le", "contains", "regex", "gt", "lt")


def _num(v) -> Optional[float]:
    try:
        return float(v)
    except (TypeError, ValueError):
        return None


def match_rule(ep: Dict[str, Any], rule: Dict[str, Any]) -> bool:
    """单条规则匹配判定。未启用规则恒 False。"""
    if not rule.get("enabled", True):
        return False
    field = rule.get("field", "")
    op = rule.get("op", "eq")
    value = rule.get("value")
    if op not in _SUPPORTED_OPS:
        return False

    actual = ep.get(field)
    # 视频主口径字段：hdr_flags 合并 has_atmos 到 hdr 字段不适用，单独处理
    if field == "v_hdr" and not actual:
        actual = ep.get("v_hdr", "SDR")

    if op == "in":
        return actual in (value or [])
    if op == "not_in":
        return actual not in (value or [])
    if op == "eq":
        return str(actual) == str(value)
    if op == "ne":
        return str(actual) != str(value)
    if op in ("ge", "le", "gt", "lt"):
        a = _num(actual)
        v = _num(value)
        if a is None or v is None:
            return False
        return {"ge": a >= v, "le": a <= v, "gt": a > v, "lt": a < v}[op]
    if op == "contains":
        return str(value or "") in str(actual or "")
    if op == "regex":
        try:
            return bool(re.search(str(value or ""), str(actual or "")))
        except re.error:
            return False
    return False


def score_episode(ep: Dict[str, Any], rules: List[Dict[str, Any]]) -> Dict[str, Any]:
    """对单个条目应用规则集 → {"score": int, "hits": [{name, field, op, value, weight}]}。"""
    score = 0
    hits = []
    for rule in rules or []:
        if match_rule(ep, rule):
            w = int(rule.get("weight", 0) or 0)
            score += w
            hits.append({
                "name": rule.get("name", ""),
                "field": rule.get("field", ""),
                "op": rule.get("op", ""),
                "value": rule.get("value"),
                "weight": w,
            })
    return {"score": score, "hits": hits}


def best_version(items: List[Dict[str, Any]], rules: List[Dict[str, Any]]) -> Dict[str, Any]:
    """多版本条目：按规则评分取最优版本（PRD：反查清单汇总后取最优版本再统计）。
    返回 {best: item, others: [item], ties: bool}。"""
    if not items:
        return {"best": None, "others": [], "ties": False}
    rated = []
    for it in items:
        r = score_episode(it, rules)
        rated.append((r["score"], it))
    rated.sort(key=lambda x: x[0], reverse=True)
    best_score = rated[0][0]
    best = rated[0][1]
    others = [it for s, it in rated[1:] if s < best_score]
    return {"best": best, "others": others, "ties": len(rated) > 1 and rated[1][0] == best_score}


def filename_cross_check(item: Dict[str, Any]) -> List[str]:
    """文件名交叉校验：从 path basename 提取分辨率/编码/HDR 与行级冗余比对，
    返回不符清单（如文件名标 4K 但 Height 只有 1080 时提醒）。纯辅助，不参与评分。"""
    import os
    from .normalizer import res_class_by_height
    path = item.get("path") or ""
    if not path:
        return []
    base = os.path.basename(path).lower()
    flags: List[str] = []
    # 分辨率交叉
    height = item.get("v_height") or 0
    cls = res_class_by_height(height)
    if cls:
        for tag, real in (("4k", "2160p"), ("1080", "1080p"), ("720", "720p"), ("480", "480p")):
            if tag in base and cls != real and height > 0:
                flags.append(f"文件名标注 {tag} 但实际为 {cls}")
                break
    # HDR 交叉
    if "hdr" in base and item.get("v_hdr") in ("SDR", ""):
        flags.append("文件名含 HDR 但流信息为 SDR")
    if item.get("v_hdr") in ("HDR10", "DolbyVision", "HLG") and "hdr" not in base and "dv" not in base:
        flags.append(f"流为 {item.get('v_hdr')} 但文件名未标注")
    return flags


def default_rules() -> List[Dict[str, Any]]:
    """默认规则集（首次安装打底）。"""
    return [
        {"name": "分辨率不低于1080p", "field": "v_res_class", "op": "in",
         "value": ["2160p", "1080p"], "weight": 20, "enabled": True},
        {"name": "4K 加分", "field": "v_res_class", "op": "eq",
         "value": "2160p", "weight": 30, "enabled": True},
        {"name": "全景声加分", "field": "has_atmos", "op": "eq",
         "value": 1, "weight": 10, "enabled": True},
        {"name": "中文字幕加分", "field": "has_zh_sub", "op": "eq",
         "value": 1, "weight": 5, "enabled": True},
        {"name": "HEVC 加分", "field": "v_codec", "op": "in",
         "value": ["hevc", "h265"], "weight": 8, "enabled": True},
    ]