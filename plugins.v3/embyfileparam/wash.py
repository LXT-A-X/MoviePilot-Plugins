"""
wash.py - 洗版判定：读 MP 用户自定义订阅品质配置 → 编译达标线 → 判库中条目（纯函数 + 只读配置）

用户配置入口：WEB「设定 → 订阅」的默认订阅规则（电影 / 电视剧各一套），
以及「洗版规则」。MP 把这两段配置存于 systemconfig 表，键：
- DefaultMovieSubscribeConfig（电影）
- DefaultTvSubscribeConfig（电视剧）
- BestVersionFilterRules（洗版触发规则，本轮仅作参考）

结构（V3）：{quality, resolution, effect, include, exclude, best_version,
search_imdbid, sites, save_path}。quality/resolution 可能为字符串或数组，
本模块统一归一为列表后再判定。

达标语义：分辨率 ≥ 配置最低档；来源在配置列表内即达标。缺配置维度不判。
"""
from __future__ import annotations

import json
import os
import re
from typing import Any, Dict, List, Optional, Tuple

from app.sdk.logging import logger

CFG_MOVIE = "DefaultMovieSubscribeConfig"
CFG_TV = "DefaultTvSubscribeConfig"
CFG_WASH_RULES = "BestVersionFilterRules"        # 旧宿主兼容（单条链表达式）
CFG_USER_GROUPS = "UserFilterRuleGroups"         # 过滤规则组定义 {name, rule_string}
CFG_WASH_GROUPS = "BestVersionFilterRuleGroups"  # 洗版优先级链（有序组名，首组最优先）


def load_subscribe_config() -> Dict[str, Optional[dict]]:
    """读 MP 用户自定义订阅品质配置（只读，缺省回 None 交给判定方跳过该维度）。

    返回 {"movie": {...} | None, "tv": {...} | None}。
    """
    out: Dict[str, Optional[dict]] = {"movie": None, "tv": None, "wash_rules": None}
    try:
        from app.db.systemconfig_oper import SystemConfigOper
        oper = SystemConfigOper()
        for key, dst in ((CFG_MOVIE, "movie"), (CFG_TV, "tv")):
            try:
                v = oper.get(key)
                if isinstance(v, dict) and v:
                    out[dst] = v
            except Exception as e:
                logger.warning(f"[wash] 读取 {key} 失败: {e}")
        try:
            wr = oper.get(CFG_WASH_RULES)
            if isinstance(wr, list) and wr:
                out["wash_rules"] = wr
        except Exception as e:
            logger.warning(f"[wash] 读取 {CFG_WASH_RULES} 失败: {e}")
    except Exception as e:
        logger.warning(f"[wash] SystemConfigOper 不可用: {e}")
    return out


def _as_list(v) -> List[str]:
    """配置值 → 非空字符串列表（兼容字符串 / 数组）。"""
    if not v:
        return []
    if isinstance(v, str):
        return [s.strip() for s in re.split(r"[,，/|]", v) if s.strip()]
    if isinstance(v, (list, tuple)):
        return [str(s).strip() for s in v if str(s).strip()]
    return [str(v)]


def _res_num(cls: str) -> int:
    """分辨率档 → 高度数值（2160p/4K→2160，其余同理；无法解析回 0）。"""
    c = str(cls or "").strip().lower().replace(" ", "")
    m = re.match(r"^(\d+)\s*[pik]?$", c)
    if m:
        h = int(m.group(1))
        return 2160 if h >= 2000 else 1920 if h >= 900 else 1080 if h >= 600 else 0
    if re.match(r"^(4k|2160p?|uhd)$", c):
        return 2160
    if re.match(r"^(1080p?|2k|fhd)$", c):
        return 1080
    if re.match(r"^(720p?|hd)$", c):
        return 720
    if re.match(r"^(480p?|sd)$", c):
        return 480
    return 0


_SRC_REGEX = (
    ("bluray", r"\bblu[- ]?ray\b|\bbd[ _-]?remux\b|蓝光原盘"),
    ("bluray_remux", r"\b(remux|remuxed|红盘?|无损)\b"),
    ("bdrip", r"\bbd[- ]?rip\b|\bbr[- ]?rip\b"),
    ("webdl", r"\bweb[- ]?dl\b|\bweb\b(?=.*\b(dl|download)\b)|\bwebhd\b"),
    ("webrip", r"\bwebrip\b"),
    ("hdtv", r"\bhdtv\b"),
    ("dvdrip", r"\bdvd[- ]?rip\b"),
)
_SRC_ORDER = ("bluray", "bluray_remux", "bdrip", "webdl", "webrip", "hdtv", "dvdrip")


def detect_source(path: str) -> str:
    """从文件路径识别洗版来源档位（强至弱：蓝光原盘 > REMUX > BDRip > WEB-DL > WEBRip > HDTV > DVDRip）。"""
    if not path:
        return ""
    base = str(os.path.basename(str(path))).lower()
    hit = ""
    for tag, rx in _SRC_REGEX:
        if re.search(rx, base):
            hit = tag
    if not hit:
        return ""
    # 档位归一：BLURAY（原盘）与 REMUX 是不同档；其余按标识直出
    name_map = {
        "bluray": "BLU-RAY",
        "bluray_remux": "REMUX",
        "bdrip": "BDRip",
        "webdl": "WEB-DL",
        "webrip": "WEBRip",
        "hdtv": "HDTV",
        "dvdrip": "DVDRip",
    }
    return name_map.get(hit, "")


_QUALITY_PREF_DICT = {
    "blu-RAY".lower(): 6, "bluray": 6, "remux": 5, "bdrip": 4, "brrip": 4,
    "web-dl": 3, "webdl": 3, "webrip": 2, "hdtv": 1, "dvdrip": 0,
}


def _quality_level(q: str) -> int:
    return _QUALITY_PREF_DICT.get(str(q or "").strip().lower(), -1)


def judge_item(item: Dict[str, Any], cfg: Optional[dict]) -> List[str]:
    """单条目达标判定：返回不达标原因列表；空列表 = 满足当前配置。

    判定维度（配置缺项不判）：
    - resolution：条目 v_res_class ≥ 配置最低档
    - quality：条目来源在配置列表内（或比配置均强）
    """
    reasons: List[str] = []
    if not cfg or not isinstance(cfg, dict):
        return reasons

    # ── 分辨率 ──
    res_req = _as_list(cfg.get("resolution"))
    if res_req:
        req_levels = [n for n in (_res_num(r) for r in res_req) if n]
        if req_levels:
            cur = _res_num(item.get("v_res_class") or "")
            if not cur or cur < min(req_levels):
                reasons.append(
                    f"分辨率 {item.get('v_res_class') or '未探测'} 不达标"
                    f"（要求 {'/'.join(res_req)}）"
                )

    # ── 来源（quality）──
    quality_req = _as_list(cfg.get("quality"))
    if quality_req:
        path = item.get("path") or ""
        src = detect_source(path)
        if src:
            req_lv = max(
                (_quality_level(q) for q in quality_req if _quality_level(q) >= 0),
                default=-2,
            )
            cur_lv = _quality_level(src)
            if req_lv >= 0 and cur_lv < req_lv:
                reasons.append(
                    f"来源 {src} 不达标（要求 {'/'.join(quality_req)}）"
                )
            elif req_lv == -1:
                # 配置里来源写的是无法识别的自由串：严格按命中判定
                if path and not any(
                    str(q).strip().lower().replace("-", "") in str(path).lower()
                    for q in quality_req
                ):
                    reasons.append(f"来源未匹配要求（{'/'.join(quality_req)}）")
        elif path:
            reasons.append(f"来源无法识别（要求 {'/'.join(quality_req)}）")

    return reasons


def judge_episodes(eps: List[Dict[str, Any]], cfg: Optional[dict]) -> List[str]:
    """剧集判定：逐集判定，按原因聚合计数（剧没有自身流参数，以单集为准）。"""
    if not eps:
        return []
    total = max(len([e for e in eps if e.get("episode_no") is not None]), len(eps)) or 1
    counter: Dict[str, int] = {}
    names: Dict[str, str] = {}
    for e in eps:
        for r in judge_item(e, cfg):
            counter[r] = counter.get(r, 0) + 1
            names[r] = e.get("title") or f"第{e.get('episode_no') or '?'}集"
    return [
        f"{r}（{n}/{total} 集，如「{names[r]}」）"
        for r, n in counter.items()
    ]


# ============================================================
# 优先级规则组判定（MP「设定→订阅→洗版/过滤规则组」）
#   - rule_string 语法：'>' 拆优先级层（自左优先）；'!'/'( )'/'&'/'|' 布尔表达式；
#     原子为标签词（4K/1080P/720P/480P、BLU/REMUX/WEB/TV/DVD、CN、HDR/DV 等）
#   - 数据源：UserFilterRuleGroups（组定义 {name, rule_string}）
#             BestVersionFilterRuleGroups（洗版优先级链：有序组名，首组最优先）
# ============================================================

_SRC_RULE_TAG = {
    "BLU-RAY": "BLU", "BDRip": "BLU", "REMUX": "REMUX",
    "WEB-DL": "WEB", "WEBRip": "WEB", "HDTV": "TV", "DVDRip": "DVD",
}
_ATOM_ALIAS = {
    "2160P": "4K", "UHD": "4K", "FHD": "1080P",
    "HDR10": "HDR", "HLG": "HDR", "DOLBYVISION": "DV", "DOVI": "DV",
}
_ATOM_RE = re.compile(r"[A-Za-z0-9][A-Za-z0-9._-]*")


def _split_chain(rule) -> List[str]:
    """按顶层 '>' 拆优先级层（括号内不拆），丢弃空段。"""
    if not rule:
        return []
    segments: List[str] = []
    depth = 0
    cur: List[str] = []
    for ch in str(rule):
        if ch == "(":
            depth += 1
        elif ch == ")":
            depth = max(0, depth - 1)
        if ch == ">" and depth == 0:
            segments.append("".join(cur))
            cur = []
        else:
            cur.append(ch)
    segments.append("".join(cur))
    return [s.strip() for s in segments if s.strip()]


def parse_filter_rule(rule) -> List[str]:
    """洗版优先级规则表达式 -> 优先级层（自左优先）。"""
    return _split_chain(rule)


def _tokenize(expr: str) -> List[str]:
    toks: List[str] = []
    i, n = 0, len(expr or "")
    while i < n:
        c = expr[i]
        if c.isspace():
            i += 1
            continue
        if c in "!&|()":
            toks.append(c)
            i += 1
            continue
        m = _ATOM_RE.match(expr, i)
        if m:
            toks.append(m.group(0))
            i = m.end()
            continue
        i += 1  # 未知字符跳过
    return toks


def _eval_or(toks, tags, i):
    left, i = _eval_and(toks, tags, i)
    while i < len(toks) and toks[i] == "|":
        right, i = _eval_and(toks, tags, i + 1)
        left = left or right
    return left, i


def _eval_and(toks, tags, i):
    left, i = _eval_unary(toks, tags, i)
    while i < len(toks) and toks[i] == "&":
        right, i = _eval_unary(toks, tags, i + 1)
        left = left and right
    return left, i


def _eval_unary(toks, tags, i):
    if i >= len(toks):
        return False, i
    if toks[i] == "!":
        v, i = _eval_unary(toks, tags, i + 1)
        return (not v), i
    if toks[i] == "(":
        v, i = _eval_or(toks, tags, i + 1)
        if i < len(toks) and toks[i] == ")":
            i += 1
        return v, i
    tok = _ATOM_ALIAS.get(toks[i].upper(), toks[i].upper())
    return tok in tags, i + 1


def eval_rule_expr(expr: str, tags: set) -> Tuple[bool, List[str]]:
    """求值单层表达式（! & | ()，原子为标签词）。返回 (命中, 缺失/冲突说明)。"""
    toks = _tokenize(expr or "")
    if not toks:
        return True, []
    matched, _ = _eval_or(toks, tags, 0)
    if matched:
        return True, []
    missing: List[str] = []
    for idx, tok in enumerate(toks):
        if tok in "!&|()":
            continue
        neg = idx > 0 and toks[idx - 1] == "!"
        has = _ATOM_ALIAS.get(tok.upper(), tok.upper()) in tags
        if not neg and not has and f"缺 {tok}" not in missing:
            missing.append(f"缺 {tok}")
        elif neg and has and f"不应 {tok}" not in missing:
            missing.append(f"不应 {tok}")
    return False, missing


def res_str(item: Dict[str, Any]) -> str:
    """v_res_class 归一化字符串（小写、去空格）。"""
    return str(item.get("v_res_class") or "").strip().lower().replace(" ", "")


def item_rule_tags(item: Dict[str, Any]) -> set:
    """条目（Movie/Series/Episode）可判定的规则标签集合。
    MP 兼容别名：2160p→4K、1080p→1080P、720p→720P、480p→480P、
    BLU-RAY/BDRip→BLU、WEB-DL/WEBRip→WEB、HDTV→TV、DVDRip→DVD；
    has_zh_sub→CN；动态范围非 SDR→HDR（Dolby Vision 额外→DV）。
    """
    tags: set = set()
    path_s = str(item.get("path") or "")
    fn = os.path.basename(path_s).lower().replace(" ", "")
    w = int(item.get("v_width") or 0)
    h = int(item.get("v_height") or 0)
    if w and h:
        # 按水平像素定档（K 制），兼容宽银幕（2.35/2.39:1，高仅 1608/800 仍算 4K/1080P）：
        #   4K：3840×2160、DCI 4096×2160、宽银幕 3840×1608/1632 → 宽 ≥3820
        #   1080P：1920×1080、DCI 2048×1080、宽银幕 1920×800 → 宽 ≥1900
        #   （2560×1440、3440×1440 等 21:9/1440p 宽不足 3820，不会误判为 4K）
        #   720P：1280×720（宽银幕 1280×534）→ 宽 ≥1260
        #   480P：854×480 / 720×480 → 宽 ≥680
        #   各档放宽 20px 容差：压制裁边后宽度可能比标准值略小（如 1918×1038 仍算 1080P）
        if w >= 3820:
            tags.add("4K")
        elif w >= 1900:
            tags.add("1080P")
        elif w >= 1260:
            tags.add("720P")
        elif w >= 680:
            tags.add("480P")
    else:
        # 无流实测时：优先文件名识别（如 xxx.2160p.WEB-DL.中字.mkv），再退 v_res_class 旧值
        if any(k in fn for k in ("2160p", "4k", "uhd", "2160")):
            tags.add("4K")
        elif any(k in fn for k in ("1080p", "fhd", "1080")):
            tags.add("1080P")
        elif any(k in fn for k in ("720p", "720")):
            tags.add("720P")
        elif any(k in fn for k in ("480p", "480", "sd")):
            tags.add("480P")
        elif "2160" in res_str(item) or "4k" in res_str(item) or res_str(item).startswith("uhd"):
            tags.add("4K")
        elif "1080" in res_str(item):
            tags.add("1080P")
        elif "720" in res_str(item):
            tags.add("720P")
        elif "480" in res_str(item):
            tags.add("480P")
    src = detect_source(path_s)
    if src in _SRC_RULE_TAG:
        tags.add(_SRC_RULE_TAG[src])
    if item.get("has_zh_sub"):
        tags.add("CN")
    hdr = str(item.get("v_hdr") or "").strip().lower()
    if hdr and hdr != "sdr":
        tags.add("HDR")
        if "dolby" in hdr or "dv" in hdr:
            tags.add("DV")
    if not hdr:
        if re.search(r"(^|[^a-z])dv([^a-z]|$)|dolby.vision|dovi", fn):
            tags.add("HDR")
            tags.add("DV")
        elif re.search(r"hdr10|hlg|\bhdr\b", fn):
            tags.add("HDR")
    if not item.get("has_zh_sub"):
        if re.search(r"中字|简中|繁中|chinese|\bchs\b|\bzh\b|简体|繁体", fn):
            tags.add("CN")
    return tags


def hit_level_by_rule(item: Dict[str, Any], groups: List[str]) -> int:
    """返回该条目命中的最高优先层序号（1 起）；全部未中回 0。"""
    tags = item_rule_tags(item)
    for i, grp in enumerate(groups):
        ok, _ = eval_rule_expr(grp, tags)
        if ok:
            return i + 1
    return 0


def judge_by_rule_item(item: Dict[str, Any], groups: List[str]) -> Tuple[bool, List[str]]:
    """按优先级规则组判定单条：命中任一优先层即达标（取首个命中的最高层）。
    返回 (ok, reasons)；不达标时 reasons 列出每层缺失条件。
    """
    if not groups:
        return True, []
    tags = item_rule_tags(item)
    reasons: List[str] = []
    for grp in groups:
        ok, missing = eval_rule_expr(grp, tags)
        if ok:
            return True, []
        reasons.append(
            f"「{grp}」未命中：{('、'.join(missing)) if missing else '条件均不满足'}"
        )
    return False, reasons


def _item_cur(item: Dict[str, Any]) -> Dict[str, str]:
    """条目当前实际参数（弹窗对比明细展示用）。"""
    w = int(item.get("v_width") or 0)
    h = int(item.get("v_height") or 0)
    if w and h:
        res = f"{w}×{h}"
    else:
        res = str(item.get("v_res_class") or "").strip() or "未探测"
    src = detect_source(item.get("path") or "") or "未识别"
    hdr = str(item.get("v_hdr") or "").strip() or "SDR"
    cn = "有中字" if item.get("has_zh_sub") else "无中字"
    return {"res": res, "src": src, "hdr": hdr, "cn": cn}


_ATOM_CUR_FIELD = {
    "4K": "res", "1080P": "res", "720P": "res", "480P": "res",
    "BLU": "src", "REMUX": "src", "WEB": "src", "TV": "src", "DVD": "src",
    "CN": "cn", "HDR": "hdr", "DV": "hdr",
}


def _analyze_atoms(expr: str, tags: set) -> Tuple[bool, List[Tuple[str, str]]]:
    """逐原子判定：返回 (命中, [(原子, 缺|不应)])，用于两排对比明细。"""
    toks = _tokenize(expr or "")
    matched, _ = _eval_or(toks, tags, 0)
    if matched:
        return True, []
    out: List[Tuple[str, str]] = []
    i = 0
    while i < len(toks):
        t = toks[i]
        if t in "!&|()":
            i += 1
            continue
        neg = i > 0 and toks[i - 1] == "!"
        a = _ATOM_ALIAS.get(t.upper(), t.upper())
        has = a in tags
        if not neg and not has:
            out.append((t, "缺"))
        elif neg and has:
            out.append((t, "不应"))
        i += 1
    return False, out


def _atom_current(atom: str, cur: Dict[str, str], kw: str = "缺") -> str:
    """单原子差异说明：缺 4K（当前 1080P）/ 不应 BLU（当前 BLU-RAY）。"""
    a = _ATOM_ALIAS.get(str(atom).upper(), str(atom).upper())
    f = _ATOM_CUR_FIELD.get(a)
    if f is None:
        return f"{kw} {atom}"
    v = cur.get(f) or ""
    if a == "CN":
        return f"{kw} CN（{v}）"
    return f"{kw} {a}（当前 {v}）"


def rule_levels_detail_item(item: Dict[str, Any], groups: List[str]) -> List[dict]:
    """电影/单集：逐优先层明细 [{level, expr, ok, cur(当前参数), missing(raw), missing_cv(带当前值)}]。"""
    tags = item_rule_tags(item)
    cur = _item_cur(item)
    levels: List[dict] = []
    for i, grp in enumerate(groups):
        ok, atoms = _analyze_atoms(grp, tags)
        levels.append({
            "level": i + 1, "expr": grp, "ok": ok,
            "cur": cur,
            "missing_raw": [f"{kw} {a}" for a, kw in atoms],
            "missing": [f"{kw} {a}" for a, kw in atoms],
            "missing_cv": [_atom_current(a, cur, kw) for a, kw in atoms],
        })
    return levels


def rule_levels_detail_series(eps: List[Dict[str, Any]], groups: List[str]) -> List[dict]:
    """剧集：逐优先层判定汇总 [{level, expr, ok_count, total, cur(样例), missing, missing_cv}]。"""
    total = len(eps)
    levels: List[dict] = []
    for i, grp in enumerate(groups):
        ok_eps = 0
        union_atoms: List[Tuple[str, str]] = []
        sample: Optional[Dict[str, str]] = None
        for e in eps:
            tags = item_rule_tags(e)
            ok, atoms = _analyze_atoms(grp, tags)
            if ok:
                ok_eps += 1
                continue
            if sample is None:
                sample = _item_cur(e)
            for at in atoms:
                if at not in union_atoms:
                    union_atoms.append(at)
        sd = sample or {"res": "未探测", "src": "未识别", "hdr": "SDR", "cn": "无中字"}
        levels.append({
            "level": i + 1, "expr": grp,
            "ok_count": ok_eps, "total": total,
            "cur": sd,
            "missing_raw": [f"{kw} {a}" for a, kw in union_atoms],
            "missing": [f"{kw} {a}" for a, kw in union_atoms],
            "missing_cv": [_atom_current(a, sd, kw) for a, kw in union_atoms],
        })
    return levels


def closest_summary(levels: List[dict]) -> Optional[dict]:
    """最高命中线：未命中层中缺失条件最少、且优先级最高的一层。
    返回 {level, expr, text}；text 已含剧集集数说明。"""
    if not levels:
        return None
    cand = [
        l for l in levels
        if not (l.get("ok") or (l.get("ok_count") or 0) >= (l.get("total") or 1))
    ]
    if not cand:
        return None
    best = min(cand, key=lambda l: (len(l.get("missing_raw") or []), int(l.get("level") or 0)))
    missing = "、".join((best.get("missing_raw") or []) or ["条件均不满足"])
    if "total" in best:
        fail = int(best.get("total") or 0) - int(best.get("ok_count") or 0)
        text = f"接近{best['level']}［{best['expr']}］：{missing}（{fail}/{best['total']} 集）"
    else:
        text = f"接近{best['level']}［{best['expr']}］：{missing}"
    return {"level": best["level"], "expr": best["expr"], "text": text,
            "missing_raw": best.get("missing_raw") or []}


def judge_by_rule_episodes(eps: List[Dict[str, Any]], groups: List[str]) -> List[str]:
    """剧集按优先级规则组逐集判定（剧自身无流参数，以单集为准），按原因聚合计数。"""
    agg, _ = judge_by_rule_episodes_detail(eps, groups)
    return agg


def judge_by_rule_episodes_detail(eps: List[Dict[str, Any]], groups: List[str]) -> Tuple[List[str], List[dict]]:
    """逐集判定，返回（聚合原因, 逐集明细[{no,title,missing}]），供前端展开查看各集。"""
    if not eps or not groups:
        return [], []
    total = max(len([e for e in eps if e.get("episode_no") is not None]), len(eps)) or 1
    counter: Dict[str, int] = {}
    names: Dict[str, str] = {}
    details: List[dict] = []
    for e in eps:
        ok, rs = judge_by_rule_item(e, groups)
        if ok:
            continue
        no = e.get("episode_no")
        t = e.get("title") or f"第{no or '?'}集"
        details.append({"no": no, "season": e.get("season_no"), "title": t, "missing": list(rs)})
        key = "；".join(rs)
        counter[key] = counter.get(key, 0) + 1
        names[key] = t
    agg = [
        f"{k}（{n}/{total} 集，如「{names[k]}」）"
        for k, n in counter.items()
    ]
    return agg, details


def _legacy_wash_rules(oper) -> List[dict]:
    """旧宿主兼容：BestVersionFilterRules（单条链表达式 / JSON 数组 / dict 数组）。"""
    try:
        v = oper.get(CFG_WASH_RULES)
    except Exception as e:
        logger.warning(f"[wash] 读取 {CFG_WASH_RULES} 失败: {e}")
        return []
    if isinstance(v, str):
        s = v.strip()
        if s.startswith("["):
            try:
                v = json.loads(s)
            except Exception:
                v = [s]
        else:
            v = [s]
    if isinstance(v, dict):
        v = [v]
    if not isinstance(v, list):
        return []
    out: List[dict] = []
    for i, item in enumerate(v):
        if isinstance(item, dict):
            rule = ""
            for k in ("rule", "expr", "expression", "value", "filter"):
                if item.get(k):
                    rule = str(item[k]).strip()
                    break
            name = str(item.get("name") or item.get("title") or "").strip() or f"规则{i + 1}"
        elif isinstance(item, str):
            rule = item.strip()
            name = f"规则{i + 1}"
        else:
            continue
        if rule:
            out.append({"name": name, "rule": rule})
    return out


def load_wash_rules() -> Dict[str, List[dict]]:
    """读 MP 过滤规则组与洗版优先级链（只读）。

    返回 {"chain": [{"name","rule"}], "all": [{"name","rule"}]}：
    - chain：按 BestVersionFilterRuleGroups 有序组名构成的洗版优先级链（首组最优先）；
      未配置洗版链时回退为全部规则组顺序。
    - all：UserFilterRuleGroups 中带表达式（rule_string）的全部规则组。
    """
    out: Dict[str, List[dict]] = {"chain": [], "all": []}
    try:
        from app.db.systemconfig_oper import SystemConfigOper
        oper = SystemConfigOper()
    except Exception as e:
        logger.warning(f"[wash] SystemConfigOper 不可用: {e}")
        return out
    # 1) 规则组定义（名称 -> 表达式）
    groups: Dict[str, str] = {}
    try:
        v = oper.get(CFG_USER_GROUPS)
        if isinstance(v, list):
            for g in v:
                if isinstance(g, dict) and g.get("name"):
                    rule = str(g.get("rule_string") or "").strip()
                    if rule:
                        groups[str(g["name"])] = rule
    except Exception as e:
        logger.warning(f"[wash] 读取 {CFG_USER_GROUPS} 失败: {e}")
    if groups:
        out["all"] = [{"name": n, "rule": r} for n, r in groups.items()]
        # 2) 洗版优先级链（有序组名）
        chain_names: List[str] = []
        try:
            v = oper.get(CFG_WASH_GROUPS)
            if isinstance(v, list):
                chain_names = [str(x) for x in v if str(x)]
        except Exception as e:
            logger.warning(f"[wash] 读取 {CFG_WASH_GROUPS} 失败: {e}")
        if chain_names:
            out["chain"] = [
                {"name": n, "rule": groups[n]} for n in chain_names if n in groups
            ]
        if not out["chain"]:
            out["chain"] = list(out["all"])
        return out
    # 3) 旧宿主兼容：BestVersionFilterRules
    out["chain"] = _legacy_wash_rules(oper)
    out["all"] = list(out["chain"])
    return out