"""
配置默认值与规范化。

配置来源：插件设置页（Config.vue）保存的字典，以及宿主导入的旧配置。
"""
from __future__ import annotations

import ipaddress
import os
import re
from typing import Any, Dict, List


DEFAULT_CONFIG: Dict[str, Any] = {
    "enabled": True,
    # 本地音乐根目录（容器内路径），多个目录逐行填写
    "local_dirs": [],
    # 自动扫描间隔（分钟），0 表示关闭
    "scan_interval": 0,
    # 在线补全开关
    "online_cover": True,
    "online_lyrics": True,
    "online_backdrop": True,
    # 缺失专辑/艺人信息时在线刮削歌曲元数据，并可写回文件
    "online_metadata": True,
    "metadata_writeback": False,
    # 歌词源顺序：netease 网易云、qq QQ 音乐、lrclib LRCLIB
    "lyric_sources": ["netease", "qq", "lrclib"],
    # 歌词显示
    "lyrics_font_size": 22,
    "lyrics_color": "#ffffff",
    "lyrics_translation_size": 15,
    "lyrics_translation_color": "#b9b4c7",
    # 歌词同步微调（毫秒，正数让歌词提前）
    "lyrics_offset_ms": 0,
    # 投送时的歌词同步补偿：部分音箱回报的播放位置偏慢，默认提前 1 秒
    "cast_lyrics_offset_ms": 1000,
    # 优先使用内嵌标签与内嵌封面
    "prefer_embedded": True,
    # 转码策略：auto=浏览器可播则直出；flac=统一无损；aac=统一有损
    "transcode_codec": "auto",
    "transcode_bitrate": 320,
    # 音频淡入淡出：切歌/开始播放时声音从小到大，暂停/停止时从大到小
    "fade_enabled": True,
    "fade_seconds": 1.0,
    "max_transcodes": 2,
    # 转码缓存上限（MB）
    "cache_max_mb": 2048,
    # 流地址签名有效期（秒）
    "stream_token_ttl": 604800,
    # 自定义 ffmpeg 路径，空则自动探测容器内 /usr/local/bin/ffmpeg
    "ffmpeg_path": "",
    # ---- DLNA 投送 ----
    "cast_enabled": True,
    "cast_api_base_override": "",
    "cast_discovery_enabled": True,
    "cast_discovery_interval": 120,
    "cast_scan_lan": True,
    "cast_scan_subnet": "",
    "cast_scan_http": True,
    "cast_codec": "auto",
    "cast_bitrate": 320,
    "cast_pretranscode_next": True,
    "cast_preload_count": 1,
    "cast_token_ttl": 86400,
    "cast_delete_delay_sec": 45,
    "cast_keep_cache": False,
    "cast_poll_interval": 5,
    "cast_max_transcodes": 1,
    # ---- 网易云在线音乐 ----
    # 音质：standard/higher/exhigh/lossless/hires，无会员时后端会自动降档
    "netease_quality": "exhigh",
    "media_session_enabled": True,
}


def as_str_list(value: Any) -> List[str]:
    """
    把设置页可能提交的字符串或列表统一成去重后的字符串列表。
    """
    if value is None:
        return []
    if isinstance(value, str):
        parts = value.replace("，", ",").replace("\r", "\n").replace(",", "\n").split("\n")
    elif isinstance(value, (list, tuple, set)):
        parts = []
        for item in value:
            parts.extend(as_str_list(item))
        return _dedupe(parts)
    else:
        return []
    return _dedupe(parts)


def _dedupe(values: List[str]) -> List[str]:
    out: List[str] = []
    seen = set()
    for raw in values:
        text = str(raw or "").strip().strip("`")
        if not text:
            continue
        key = text.rstrip("/\\")
        if key in seen:
            continue
        seen.add(key)
        out.append(key)
    return out


def normalize(raw: Any) -> Dict[str, Any]:
    """
    合并默认值并做类型收敛，非法值回落到默认。
    """
    config = dict(DEFAULT_CONFIG)
    if isinstance(raw, dict):
        config.update({key: value for key, value in raw.items() if value is not None})

    config["enabled"] = bool(config.get("enabled"))
    config["local_dirs"] = as_str_list(config.get("local_dirs"))
    config["scan_interval"] = _clamp_int(config.get("scan_interval"), 0, 1440, 0)
    config["online_cover"] = bool(config.get("online_cover"))
    config["online_lyrics"] = bool(config.get("online_lyrics"))
    config["online_backdrop"] = bool(config.get("online_backdrop"))
    config["online_metadata"] = bool(config.get("online_metadata"))
    config["metadata_writeback"] = bool(config.get("metadata_writeback"))
    valid_sources = {"netease", "qq", "lrclib"}
    raw_sources = config.get("lyric_sources")
    if isinstance(raw_sources, str):
        raw_sources = re.split(r"[,，\s]+", raw_sources)
    if not isinstance(raw_sources, (list, tuple)):
        raw_sources = list(DEFAULT_CONFIG["lyric_sources"])
    config["lyric_sources"] = [
        item for item in dict.fromkeys(str(value).strip().lower() for value in raw_sources)
        if item in valid_sources
    ] or list(DEFAULT_CONFIG["lyric_sources"])
    config["lyrics_font_size"] = _clamp_int(config.get("lyrics_font_size"), 12, 40, 22)
    config["lyrics_translation_size"] = _clamp_int(config.get("lyrics_translation_size"), 10, 32, 15)
    config["lyrics_color"] = _normalize_color(config.get("lyrics_color"), "#ffffff")
    config["lyrics_translation_color"] = _normalize_color(config.get("lyrics_translation_color"), "#b9b4c7")
    config["lyrics_offset_ms"] = _clamp_int(config.get("lyrics_offset_ms"), -10000, 10000, 0)
    config["cast_lyrics_offset_ms"] = _clamp_int(config.get("cast_lyrics_offset_ms"), -10000, 10000, 1000)
    config["prefer_embedded"] = bool(config.get("prefer_embedded"))

    if config.get("transcode_codec") not in ("auto", "flac", "aac"):
        config["transcode_codec"] = "auto"
    config["transcode_bitrate"] = _clamp_int(config.get("transcode_bitrate"), 64, 1024, 320)
    config["fade_enabled"] = bool(config.get("fade_enabled"))
    config["fade_seconds"] = _clamp_float(config.get("fade_seconds"), 0.2, 5.0, 1.0)
    config["max_transcodes"] = _clamp_int(config.get("max_transcodes"), 1, 8, 2)
    config["cache_max_mb"] = _clamp_int(config.get("cache_max_mb"), 128, 102400, 2048)
    config["stream_token_ttl"] = _clamp_int(config.get("stream_token_ttl"), 60, 604800, 604800)
    config["ffmpeg_path"] = str(config.get("ffmpeg_path") or "").strip().strip("`")

    # ---- DLNA 投送 ----
    config["cast_enabled"] = bool(config.get("cast_enabled"))
    config["cast_api_base_override"] = str(config.get("cast_api_base_override") or "").strip().rstrip("/")
    config["cast_discovery_enabled"] = bool(config.get("cast_discovery_enabled"))
    config["cast_discovery_interval"] = _clamp_int(config.get("cast_discovery_interval"), 30, 3600, 120)
    config["cast_scan_lan"] = bool(config.get("cast_scan_lan"))
    config["cast_scan_subnet"] = _normalize_scan_subnet(config.get("cast_scan_subnet"))
    config["cast_scan_http"] = bool(config.get("cast_scan_http"))
    if config.get("cast_codec") not in ("auto", "mp3", "aac", "adts", "flac", "wav"):
        config["cast_codec"] = "auto"
    config["cast_bitrate"] = _clamp_int(config.get("cast_bitrate"), 64, 320, 320)
    config["cast_pretranscode_next"] = bool(config.get("cast_pretranscode_next"))
    config["cast_preload_count"] = _clamp_int(config.get("cast_preload_count"), 0, 3, 1)
    config["cast_token_ttl"] = _clamp_int(config.get("cast_token_ttl"), 3600, 604800, 86400)
    config["cast_delete_delay_sec"] = _clamp_int(config.get("cast_delete_delay_sec"), 0, 600, 45)
    config["cast_keep_cache"] = bool(config.get("cast_keep_cache"))
    config["cast_poll_interval"] = _clamp_int(config.get("cast_poll_interval"), 1, 30, 5)
    config["cast_max_transcodes"] = _clamp_int(config.get("cast_max_transcodes"), 1, 2, 1)
    config["media_session_enabled"] = bool(config.get("media_session_enabled"))
    if config.get("netease_quality") not in ("standard", "higher", "exhigh", "lossless", "hires"):
        config["netease_quality"] = "exhigh"
    return config


def _normalize_scan_subnet(value: Any) -> str:
    """空串=自动推导；只接受 RFC1918 IPv4，且掩码不宽于 /24。"""
    text = str(value or "").strip()
    if not text:
        return ""
    try:
        net = ipaddress.ip_network(text, strict=False)
    except ValueError:
        return ""
    if not net.is_private or net.version != 4:
        return ""
    if net.prefixlen < 24:
        net = ipaddress.ip_network(f"{net.network_address}/24", strict=False)
    return str(net)


def _normalize_color(value: Any, default: str) -> str:
    text = str(value or "").strip()
    return text if re.fullmatch(r"#[0-9a-fA-F]{6}", text) else default


def _clamp_int(value: Any, low: int, high: int, default: int) -> int:
    try:
        number = int(value)
    except (TypeError, ValueError):
        return default
    return max(low, min(high, number))


def _clamp_float(value: Any, low: float, high: float, default: float) -> float:
    try:
        number = float(value)
    except (TypeError, ValueError):
        return default
    return max(low, min(high, number))
