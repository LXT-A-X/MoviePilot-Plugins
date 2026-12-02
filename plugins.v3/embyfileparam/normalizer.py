"""
normalizer.py - Emby 原始条目 → 行级技术参数归一化（纯函数，无 IO）

归一化红线（PRD 拍板口径）：
- RunTimeTicks / 10_000_000 = 秒
- avg_bitrate = Size * 8 / runtime_sec（不信 Emby 的 BitRate）
- H264 Level ÷ 10（41 → 4.1）；HEVC Level ÷ 30（150 → 5.0）
- HDR：BitDepth>=10 且 smpte2084 → HDR10；arib-std-b67 → HLG；
        ExtendedVideoSubType=DoVi → DolbyVision；否则 SDR
- 语言：ISO639-2 同时认 chi / zho（中文），其余映射为三字母代码
- 分辨率：按 Height 归 2160p/1080p/720p/480p/SD
- 多 MediaSource：取 Height 最高者口径（绝不取 [0]）
"""
from __future__ import annotations

from typing import Any, Dict, List, Optional, Tuple

from . import constants

# Emby 语言代码 → ISO639-2 三字母（中文需同时认 chi/zho）
_LANG_MAP = {
    "zh": "chi", "cn": "chi", "chi": "chi", "zho": "chi", "yue": "chi",
    "cmn": "chi", "wuu": "chi",
    "en": "eng", "eng": "eng",
    "ja": "jpn", "jpn": "jpn",
    "ko": "kor", "kor": "kor",
    "fr": "fra", "fra": "fra",
    "de": "deu", "deu": "deu",
    "es": "spa", "spa": "spa",
    "ru": "rus", "rus": "rus",
    "it": "ita", "ita": "ita",
    "pt": "por", "por": "por",
    "th": "tha", "tha": "tha",
    "vi": "vie", "vie": "vie",
    "id": "ind", "ind": "ind",
    "ar": "ara", "ara": "ara",
    "tr": "tur", "tur": "tur",
}

_ZH_LANGS = {"chi", "zho", "cmn", "yue", "wuu"}


def map_lang(code: str) -> str:
    """语言代码归一为 ISO639-2 三字母（中文统一 chi）。"""
    if not code:
        return ""
    c = str(code).strip().lower().split("-")[0]
    return _LANG_MAP.get(c, c)


def is_zh_lang(code: str) -> bool:
    """是否中文（语言名/字幕标题/文件路径均可判定）。

    兼容：三字母代码（chi/zho）、Emby 全称（Chinese Simplified/Traditional、
    Mandarin）、以及标题/路径中的中文化标记（简体/繁体/chs/cht/zh-hans 等）。
    """
    if not code:
        return False
    c = str(code).strip().lower().replace("_", "-")
    for key in ("chinese", "mandarin", "chinese simplified", "chinese traditional",
                "简中", "繁中", "中文", "简体", "繁体", "普通话", "国语",
                "zh-hans", "zh-hant", "zh-cn", "zh-tw", "zh-chs", "zh-cht",
                "zhs", "zht", "chs", "cht", "hans", "hant"):
        if key in c:
            return True
    return map_lang(code) in _ZH_LANGS


def norm_runtime(ticks) -> int:
    """RunTimeTicks（100ns 单位）→ 秒。"""
    try:
        t = float(ticks or 0)
        return int(t / 10_000_000)
    except (TypeError, ValueError):
        return 0


def norm_avg_bitrate(size: int, runtime_sec: int) -> int:
    """平均码率 bps = Size(字节) * 8 / 时长(秒)。时长缺失返回 0。"""
    size = int(size or 0)
    if size <= 0 or runtime_sec <= 0:
        return 0
    return int(size * 8 / runtime_sec)


def norm_level(codec: str, raw_level) -> str:
    """视频 Level 归一为字符串。
    H264 原始 level 41 → "4.1"（÷10）；HEVC/H265 150 → "5.0"（÷30）；
    其他保留原样。个别服务器升档（42 → 4.2）正确。"""
    if raw_level in (None, ""):
        return ""
    try:
        lv = float(raw_level)
    except (TypeError, ValueError):
        return str(raw_level)
    codec = str(codec or "").lower()
    if codec in ("h264", "avc", "x264", "h264avc"):
        return f"{lv / 10:g}"
    if codec in ("hevc", "h265", "x265", "hevcavc", "h266", "vvc"):
        return f"{lv / 30:g}"
    # 字符串形式的 41.0 也按 h264 口径？—— 仅当值在常见 h264 档区间
    if codec == "" and lv > 20:
        return f"{lv / 10:g}"
    return f"{lv:g}"


def video_hdr(stream: Dict[str, Any]) -> str:
    """HDR 类型判定：DolbyVision / HDR10 / HLG / SDR。
    优先级：DolbyVision 扩展 > (BitDepth>=10 且 smpte2084) > arib-std-b67 > SDR。"""
    sub = str(stream.get("ExtendedVideoSubType") or "").lower()
    if sub and "dv" in sub or "dolby" in sub:
        return "DolbyVision"
    depth = int(stream.get("BitDepth") or 0)
    if depth >= 10:
        transfer = str(stream.get("ColorTransfer") or stream.get("colorTransfer") or "").lower()
        primaries = str(stream.get("ColorPrimaries") or stream.get("colorPrimaries") or "").lower()
        if "smpte2084" in transfer or "2084" in transfer:
            return "HDR10"
        if "arib-std-b67" in transfer or "hdr10plus" in primaries:
            return "HLG"
    return "SDR"


def res_class_by_height(height) -> str:
    """按 Height 归分辨率档（取最近档）→ 2160p/1080p/720p/480p/SD。"""
    try:
        h = int(height or 0)
    except (TypeError, ValueError):
        return ""
    if h <= 0:
        return ""
    from .constants import RES_TABLE
    for thresh, cls in RES_TABLE:
        if h >= thresh:
            return cls
    return "SD"


def _norm_video_stream(stream: Dict[str, Any]) -> Dict[str, Any]:
    """视频流 → 视频主口径参数字典（用于条目行冗余）。"""
    level_raw = stream.get("Level", stream.get("level", ""))
    codec = stream.get("Codec", "") or ""
    fps = stream.get("FrameRate",
                 stream.get("VideoFrameRate",
                            stream.get("AvgFrameRate",
                                       stream.get("AverageFrameRate",
                                                  stream.get("RealFrameRate", 0))))) or 0
    try:
        fps = float(fps)
    except (TypeError, ValueError):
        fps = 0.0
    return {
        "codec": codec,
        "profile": stream.get("Profile", "") or "",
        "level": norm_level(codec, level_raw),
        "width": int(stream.get("Width", 0) or 0),
        "height": int(stream.get("Height", 0) or 0),
        "fps": round(fps, 3),
        "bitdepth": int(stream.get("BitDepth", 0) or 0),
        "pixfmt": stream.get("PixelFormat", "") or "",
        "hdr": video_hdr(stream),
        "color_primaries": stream.get("ColorPrimaries", "") or stream.get("Primaries", "") or "",
        "color_transfer": stream.get("ColorTransfer", "") or stream.get("TransferCharacteristics", "") or "",
        "color_space": stream.get("ColorSpace", "") or stream.get("MatrixCoefficients", "") or "",
        "interlaced": 1 if (stream.get("IsInterlaced") or stream.get("Interlaced")) else 0,
        "ref_frames": int(stream.get("RefFrames", 0) or 0),
    }


def _pick_best_video(streams: List[Dict[str, Any]]) -> Optional[Dict[str, Any]]:
    """多源合并口径：取 Height 最高的视频流（不取 [0]）。"""
    cands = [s for s in streams if s.get("Type") == "Video"]
    if not cands:
        return None
    return max(cands, key=lambda s: int(s.get("Height", 0) or 0))


def _stream_title(st: Dict[str, Any]) -> str:
    """流标题：附件/内嵌图优先真实文件名（Emby 的 Path/FileName），其它流优先显示标题。"""
    fname = str(st.get("FileName") or "")
    title = str(st.get("Title") or "")
    disp = str(st.get("DisplayTitle") or "")
    path_name = str(st.get("Path") or "").replace("\\", "/").split("/")[-1]
    if (st.get("Type") or "") in ("Attachment", "EmbeddedImage"):
        return path_name or fname or disp or title
    return title or fname or disp or path_name


def _audio_flags(streams: List[Dict[str, Any]]) -> Dict[str, int]:
    """音轨/字幕标志：has_51（≥5.1 声道） / has_atmos / has_zh_sub / has_zh_audio。"""
    flags = {"has_51": 0, "has_atmos": 0, "has_zh_sub": 0, "has_zh_audio": 0}
    for s in streams:
        t = s.get("Type")
        if t == "Audio":
            ch = int(s.get("Channels", 0) or 0)
            if ch >= 6:
                flags["has_51"] = 1
            codec = str(s.get("Codec", "")).lower()
            title = str(s.get("Title", "") or "").lower()
            if "atmos" in title or "atmos" in codec:
                flags["has_atmos"] = 1
            # 无 Language 标签时（如外挂音轨未写明语言），回退标题/路径判定；
            # 多音轨 = 存在即算：只要任一条判为中文即 has_zh_audio=1
            audio_src = f"{s.get('Language') or ''} {s.get('Title') or ''} {s.get('Path') or ''}"
            if is_zh_lang(audio_src):
                flags["has_zh_audio"] = 1
        elif t == "Subtitle":
            # 无 Language 标签时（如外挂 ASS 未写明语言），回退标题/路径判定
            sub_src = f"{s.get('Language') or ''} {s.get('Title') or ''} {s.get('Path') or ''}"
            if is_zh_lang(sub_src):
                flags["has_zh_sub"] = 1
    return flags


def normalize_item(raw: Dict[str, Any], server_id: str) -> Dict[str, Any]:
    """Emby 条目 → {item_row, sources, streams, video_overview}。

    采集口径：全量替换（每次扫描把该条目按最新快照重写，避免残留旧源/旧流）。
    """
    item_id = str(raw.get("Id") or "")
    item_type = raw.get("Type", "") or ""
    ms = raw.get("MediaSources") or []

    max_size = 0
    src_idx = -1
    for i, s in enumerate(ms):
        size = int(s.get("Size", 0) or 0)
        if size > max_size:
            max_size = size
            src_idx = i
    # 主源：按 Size 最大（容量口径，等价反味最大文件）；空列表用 0 号占位
    main_src = None
    if ms:
        main_src = ms[src_idx if src_idx >= 0 else 0]

    # 多源分别收敛 video 口径，取 Height 最高者（多版本条目指标以最优版本为准）
    best_video: Optional[Dict[str, Any]] = None
    for s in ms:
        vstreams = s.get("MediaStreams") or raw.get("MediaStreams") or []
        v = _pick_best_video(vstreams)
        if v and (best_video is None
                  or int(v.get("Height", 0) or 0) > int(best_video.get("Height", 0) or 0)):
            best_video = v

    # 合并全部源的全部流（flags 需要全量看，避免漏某项匹配）
    all_streams: List[Dict[str, Any]] = []
    for s in ms:
        all_streams.extend(s.get("MediaStreams") or [])
    if not all_streams:
        all_streams.extend(raw.get("MediaStreams") or [])

    runtime_sec = norm_runtime(raw.get("RunTimeTicks"))
    vs = _norm_video_stream(best_video) if best_video else {}
    flags = _audio_flags(all_streams)

    provider_ids = raw.get("ProviderIds") or {}
    item_row = {
        "server_id": server_id,
        "item_id": item_id,
        "type": item_type,
        "title": raw.get("Name") or ("未命名" if not raw.get("Name") else ""),
        "year": int(raw.get("ProductionYear", 0) or 0),
        "series_id": str(raw.get("SeriesId") or "") if raw.get("SeriesId") else "",
        "season_id": str(raw.get("SeasonId") or "") if raw.get("SeasonId") else "",
        "season_no": int(raw.get("ParentIndexNumber", raw.get("SeasonNumber")) or 0) or None,
        "episode_no": int(raw.get("IndexNumber", raw.get("EpisodeNumber")) or 0) or None,
        "library_name": raw.get("LibraryName", "") or "",
        "path": str(main_src.get("Path") if main_src else raw.get("Path") or ""),
        "container": (main_src.get("Container") if main_src else raw.get("Container") or "") or "",
        "size": int(main_src.get("Size", 0) or 0) if main_src else int(raw.get("Size", 0) or 0),
        "runtime_sec": runtime_sec,
        "date_created": raw.get("DateCreated", "") or "",
        "provider_ids": _json_dumps(provider_ids),
        "v_codec": vs.get("codec", ""),
        "v_profile": vs.get("profile", ""),
        "v_level": vs.get("level", ""),
        "v_width": int(vs.get("width", 0) or 0),
        "v_height": int(vs.get("height", 0) or 0),
        "v_res_class": res_class_by_height(vs.get("height", 0)),
        "v_fps": float(vs.get("fps", 0) or 0),
        "v_bitdepth": int(vs.get("bitdepth", 0) or 0),
        "v_pixfmt": vs.get("pixfmt", ""),
        "v_hdr": vs.get("hdr", ""),
        "v_color_primaries": vs.get("color_primaries", ""),
        "v_color_transfer": vs.get("color_transfer", ""),
        "v_color_space": vs.get("color_space", ""),
        "v_interlaced": int(vs.get("interlaced", 0) or 0),
        "v_ref_frames": int(vs.get("ref_frames", 0) or 0),
        "avg_bitrate": norm_avg_bitrate(max_size, runtime_sec),
        "has_51": flags["has_51"],
        "has_atmos": flags["has_atmos"],
        "has_zh_sub": flags["has_zh_sub"],
        "has_zh_audio": flags["has_zh_audio"],
        "probe_state": "",
    }

    sources = []
    for i, s in enumerate(ms):
        sources.append({
            "server_id": server_id,
            "item_id": item_id,
            "src_idx": i,
            "source_id": str(s.get("Id") or ""),
            "path": str(s.get("Path") or ""),
            "container": str(s.get("Container") or ""),
            "size": int(s.get("Size", 0) or 0),
            "name": str(s.get("Name") or ""),
        })

    streams = []
    for i, s in enumerate(ms):
        for j, st in enumerate(s.get("MediaStreams") or []):
            streams.append({
                "server_id": server_id,
                "item_id": item_id,
                "src_idx": i,
                "stream_idx": j,
                "stype": st.get("Type", "") or "",
                "codec": st.get("Codec", "") or "",
                "profile": st.get("Profile", "") or "",
                "language": map_lang(st.get("Language", "") or ""),
                "title": _stream_title(st),
                "channels": int(st.get("Channels", 0) or 0),
                "layout": st.get("Layout", "") or "",
                "sample_rate": int(st.get("SampleRate", 0) or 0),
                "bitrate": int(st.get("BitRate", 0) or 0),
                "bitdepth": int(st.get("BitDepth", 0) or 0),
                "is_default": 1 if st.get("IsDefault") else 0,
                "is_external": 1 if st.get("IsExternal") else 0,
                "is_text": 1 if st.get("IsTextSubtitleStream") or
                    str(st.get("DeliverNormalization") or "").lower() == "none"
                    and st.get("Type") == "Subtitle" else 0,
                "is_forced": 1 if st.get("IsForced") else 0,
                "is_hearing_impaired": 1 if st.get("IsHearingImpaired") else 0,
                # 视频深字段（电影视频明细卡片）
                "level": int(st.get("Level", 0) or 0),
                "width": int(st.get("Width", 0) or 0),
                "height": int(st.get("Height", 0) or 0),
                "aspect_ratio": st.get("AspectRatio", "") or "",
                "interlaced": 1 if st.get("IsInterlaced") else 0,
                "color_primaries": st.get("ColorPrimaries", "") or "",
                "color_space": st.get("ColorSpace", "") or "",
                "color_transfer": st.get("ColorTransfer", "") or "",
                "ref_frames": int(st.get("RefFrames", 0) or 0),
                "pix_fmt": st.get("PixelFormat", "") or "",
            })
    # 无 MediaSources 时的兜底流（单源缺省 0）
    if not ms:
        for j, st in enumerate(raw.get("MediaStreams") or []):
            streams.append({
                "server_id": server_id,
                "item_id": item_id,
                "src_idx": 0,
                "stream_idx": j,
                "stype": st.get("Type", "") or "",
                "codec": st.get("Codec", "") or "",
                "profile": st.get("Profile", "") or "",
                "language": map_lang(st.get("Language", "") or ""),
                "title": _stream_title(st),
                "channels": int(st.get("Channels", 0) or 0),
                "layout": st.get("Layout", "") or "",
                "sample_rate": int(st.get("SampleRate", 0) or 0),
                "bitrate": int(st.get("BitRate", 0) or 0),
                "bitdepth": int(st.get("BitDepth", 0) or 0),
                "is_default": 1 if st.get("IsDefault") else 0,
                "is_external": 1 if st.get("IsExternal") else 0,
                "is_text": 1 if st.get("IsTextSubtitleStream") else 0,
                "is_forced": 1 if st.get("IsForced") else 0,
                "is_hearing_impaired": 1 if st.get("IsHearingImpaired") else 0,
                "level": int(st.get("Level", 0) or 0),
                "width": int(st.get("Width", 0) or 0),
                "height": int(st.get("Height", 0) or 0),
                "aspect_ratio": st.get("AspectRatio", "") or "",
                "interlaced": 1 if st.get("IsInterlaced") else 0,
                "color_primaries": st.get("ColorPrimaries", "") or "",
                "color_space": st.get("ColorSpace", "") or "",
                "color_transfer": st.get("ColorTransfer", "") or "",
                "ref_frames": int(st.get("RefFrames", 0) or 0),
                "pix_fmt": st.get("PixelFormat", "") or "",
            })

    return {
        "item_row": item_row,
        "sources": sources,
        "streams": streams,
    }


def _json_dumps(obj) -> str:
    import json
    try:
        return json.dumps(obj, ensure_ascii=False, sort_keys=True)
    except Exception:
        return ""


def normalize_episode_meta(raw: Dict[str, Any]) -> Dict[str, Any]:
    """Episode 展开时的归属信息（从单集 raw 提取 Series/Season 指针）。"""
    return {
        "series_id": str(raw.get("SeriesId") or ""),
        "series_name": raw.get("SeriesName", "") or "",
        "season_no": int(raw.get("ParentIndexNumber") or 0) or None,
        "episode_no": int(raw.get("IndexNumber") or 0) or None,
    }