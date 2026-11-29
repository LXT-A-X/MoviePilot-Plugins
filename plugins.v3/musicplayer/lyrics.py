"""
歌词：外挂同名 LRC、内嵌歌词、LRCLIB 在线补全。

返回值统一为 {lyrics, synced, source}，前端负责逐行渲染。
"""
from __future__ import annotations

import base64
import difflib
import html
import json
import os
import re
from typing import Any, Dict, Optional

import requests

try:
    import yaml
except Exception:  # pragma: no cover
    yaml = None

try:
    from app.sdk.logging import logger
except Exception:  # pragma: no cover
    import logging

    logger = logging.getLogger(__name__)

_TIMEOUT = (6, 12)
_UA = {"User-Agent": "MoviePilot-MusicPlayer/1.0.0"}
_LRC_TIME = re.compile(r"\[\d{1,3}:\d{1,2}(?:[.:]\d{1,3})?\]")
_LYRIC_SUFFIXES = (".lrc", ".txt", ".lyricsfile.yaml", ".lyricsfile.yml", ".lyrics.yaml")
_YAML_TEXT_KEYS = ("lyrics", "lyric", "lrc", "text", "content", "lines", "raw", "body")


def _norm_name(value: str) -> str:
    """归一化文件名：去掉空白、横线、下划线、点号，统一大小写，便于模糊匹配。"""
    return re.sub(r"[\s\-_.·]+", "", str(value or "")).casefold()


def _find_lyric_files(directory: str) -> Dict[str, str]:
    """返回归一化文件名 -> 实际文件名，只保留疑似歌词文件。"""
    mapping: Dict[str, str] = {}
    try:
        entries = os.listdir(directory)
    except OSError:
        return mapping
    for name in entries:
        lower = name.lower()
        if not lower.endswith(_LYRIC_SUFFIXES):
            continue
        base = name
        for suffix in _LYRIC_SUFFIXES:
            if lower.endswith(suffix):
                base = name[: len(name) - len(suffix)]
                break
        mapping.setdefault(_norm_name(base), name)
    return mapping


def _read_text(path: str) -> str:
    for encoding in ("utf-8-sig", "utf-8", "gb18030"):
        try:
            with open(path, "r", encoding=encoding, errors="strict") as handle:
                return handle.read().strip()
        except (OSError, UnicodeDecodeError):
            continue
    try:
        with open(path, "r", encoding="utf-8", errors="replace") as handle:
            return handle.read().strip()
    except OSError:
        return ""


def _time_to_lrc(value: Any) -> str:
    try:
        if isinstance(value, str) and ":" in value:
            match = re.match(r"(\d+):(\d+(?:[.:]\d+)?)", value.strip())
            if match:
                minutes = int(match.group(1))
                seconds = float(match.group(2).replace(":", "."))
                return f"[{minutes:02d}:{seconds:05.2f}]"
        number = float(value)
    except (TypeError, ValueError):
        return ""
    if number > 10000:
        number /= 1000.0
    minutes = int(number // 60)
    seconds = number - minutes * 60
    return f"[{minutes:02d}:{seconds:05.2f}]"


def _extract_yaml_lyrics(data: Any) -> str:
    """从 YAML/JSON 结构里抽取歌词；支持字符串、行列表和带时间的对象。"""
    if isinstance(data, str):
        return data.strip()
    if isinstance(data, list):
        if data and all(isinstance(item, str) for item in data):
            return "\n".join(item.strip() for item in data if item.strip())
        lines = []
        for item in data:
            if isinstance(item, dict):
                time_value = None
                for key in ("time", "start", "startTime", "start_time", "timestamp", "ts", "offset", "from"):
                    if key in item:
                        time_value = item.get(key)
                        break
                text_value = ""
                for key in ("text", "content", "line", "lyric", "value", "word", "words"):
                    if key in item:
                        text_value = item.get(key)
                        break
                if isinstance(text_value, list):
                    text_value = "".join(str(part.get("word", part) if isinstance(part, dict) else part) for part in text_value)
                text_value = str(text_value or "").strip()
                if text_value:
                    stamp = _time_to_lrc(time_value) if time_value is not None else ""
                    lines.append(f"{stamp}{text_value}")
            elif isinstance(item, (list, tuple)) and len(item) >= 2:
                stamp = _time_to_lrc(item[0])
                text_value = str(item[1]).strip()
                if text_value:
                    lines.append(f"{stamp}{text_value}")
        return "\n".join(lines).strip()
    if isinstance(data, dict):
        for key in _YAML_TEXT_KEYS:
            if key in data:
                result = _extract_yaml_lyrics(data[key])
                if result:
                    return result
        for value in data.values():
            if isinstance(value, (dict, list)):
                result = _extract_yaml_lyrics(value)
                if result:
                    return result
    return ""


def _parse_lyrics_yaml(text: str) -> str:
    """从 .lyricsfile.yaml 中取出歌词正文；优先用 PyYAML，缺失时退回轻量解析。"""
    if not text:
        return ""
    if yaml is not None:
        try:
            payload = yaml.safe_load(text)
            result = _extract_yaml_lyrics(payload)
            if result:
                return result
        except Exception:
            pass
    try:
        payload = json.loads(text)
        result = _extract_yaml_lyrics(payload)
        if result:
            return result
    except Exception:
        pass

    lines = text.splitlines()
    # 兜底：按「- time: ... / text: ...」逐条拼 LRC
    current_time = None
    collected = []
    for raw in lines:
        stripped = raw.strip()
        if not stripped:
            continue
        match_time = re.match(r"^-?\s*(?:time|start|startTime|start_time|timestamp|ts)\s*:\s*(.+)$", stripped)
        if match_time:
            current_time = match_time.group(1).strip().strip("'\"")
            continue
        match_text = re.match(r"^-?\s*(?:text|content|line|lyric|value|word)\s*:\s*(.+)$", stripped)
        if match_text and current_time is not None:
            text_value = match_text.group(1).strip().strip("'\"")
            stamp = _time_to_lrc(current_time)
            collected.append(f"{stamp}{text_value}" if text_value else "")
            current_time = None
    if collected:
        return "\n".join(item for item in collected if item).strip()

    # 最后兜底：直接找带 [mm:ss] 的行
    timed = [line for line in lines if _LRC_TIME.search(line)]
    return "\n".join(timed).strip()


def load_lyrics_file(path: str) -> str:
    """读取歌词文件；YAML 结构会先抽取歌词正文。"""
    text = _read_text(path)
    if not text:
        return ""
    lower = path.lower()
    if lower.endswith((".lyricsfile.yaml", ".lyricsfile.yml", ".lyrics.yaml")):
        return _parse_lyrics_yaml(text)
    return text


def _find_local_lyrics(directory: str, stem: str, title: str = "", artist: str = "") -> tuple:
    if not directory or not os.path.isdir(directory):
        return "", ""
    mapping = _find_lyric_files(directory)
    if not mapping:
        return "", ""
    keys: list = []
    for name in (stem, title, f"{artist} - {title}" if artist and title else "", f"{title} - {artist}" if artist and title else ""):
        if not name:
            continue
        normalized = _norm_name(name)
        if normalized and normalized not in keys:
            keys.append(normalized)
    for key in keys:
        actual = mapping.get(key)
        if not actual:
            continue
        path = os.path.join(directory, actual)
        text = load_lyrics_file(path)
        if text:
            return text, path
    # 精确未命中时：文件名包含「歌名」或「艺人+歌名」也算
    for key in keys:
        if len(key) < 2:
            continue
        for normalized, actual in mapping.items():
            if key in normalized or normalized in key:
                path = os.path.join(directory, actual)
                text = load_lyrics_file(path)
                if text:
                    return text, path
    return "", ""


def find_local_lyrics(directory: str, stem: str, title: str = "", artist: str = "") -> str:
    """在同目录查找同名歌词，兼容 .lrc / .txt / .lyricsfile.yaml。"""
    text, _path = _find_local_lyrics(directory, stem, title, artist)
    return text


def find_local_lyrics_detail(directory: str, stem: str, title: str = "", artist: str = "") -> Dict[str, str]:
    """返回本地歌词正文与命中的文件路径，便于界面显示来源。"""
    text, path = _find_local_lyrics(directory, stem, title, artist)
    return {"lyrics": text, "source": "sidecar" if text else "", "path": path}


def is_synced(text: str) -> bool:
    return bool(text and _LRC_TIME.search(text))


def fetch_lrclib(title: str, artist: str, album: str = "", duration: float = 0) -> Dict[str, Any]:
    """
    从 LRCLIB 获取歌词，优先带时间轴的版本。
    """
    if not title:
        return {}
    params = {"track_name": title, "artist_name": artist or ""}
    if album:
        params["album_name"] = album
    if duration:
        params["duration"] = int(round(duration))
    try:
        response = requests.get(
            "https://lrclib.net/api/get",
            params=params,
            timeout=_TIMEOUT,
            headers=_UA,
        )
        if response.status_code == 200:
            data = response.json() or {}
            synced = str(data.get("syncedLyrics") or "").strip()
            plain = str(data.get("plainLyrics") or "").strip()
            if synced:
                return {"lyrics": synced, "synced": True, "source": "lrclib"}
            if plain:
                return {"lyrics": plain, "synced": False, "source": "lrclib"}
    except Exception as err:
        logger.debug(f"LRCLIB 精确查询失败：{err}")

    try:
        response = requests.get(
            "https://lrclib.net/api/search",
            params={"track_name": title, "artist_name": artist or ""},
            timeout=_TIMEOUT,
            headers=_UA,
        )
        if response.status_code == 200:
            items = response.json() or []
            for item in items[:10]:
                synced = str(item.get("syncedLyrics") or "").strip()
                if synced:
                    return {"lyrics": synced, "synced": True, "source": "lrclib"}
            for item in items[:10]:
                plain = str(item.get("plainLyrics") or "").strip()
                if plain:
                    return {"lyrics": plain, "synced": False, "source": "lrclib"}
    except Exception as err:
        logger.debug(f"LRCLIB 搜索失败：{err}")
    return {}


def search_song_candidates(term: str, limit: int = 10, source: str = "all") -> list:
    """
    搜索歌曲候选，用于手动匹配（封面 + 歌词一起换）。
    """
    items = []
    seen = set()

    def push(title: str, artist: str, album: str, cover_url: str, source: str, title_zh: str = "") -> None:
        key = f"{_normalize(title)}|{_normalize(artist)}"
        if not title or key in seen:
            return
        seen.add(key)
        items.append(
            {
                "title": title,
                "title_zh": title_zh,
                "artist": artist,
                "album": album,
                "cover_url": cover_url,
                "source": source,
            }
        )

    if not term:
        return items
    source = (source or "all").lower()
    if source in ("all", "netease"):
        _search_netease_songs(term, limit, push)
    if source in ("all", "itunes"):
        _search_itunes_songs(term, limit, push)
    if source in ("all", "qq"):
        _search_qq_songs(term, limit, push)
    return items


def _search_netease_songs(term: str, limit: int, push) -> None:
    try:
        response = requests.get(
            "https://music.163.com/api/search/get/web",
            params={"s": term, "type": 1, "limit": limit},
            timeout=_TIMEOUT,
            headers={
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36",
                "Referer": "https://music.163.com/",
            },
        )
        songs = ((response.json() or {}).get("result") or {}).get("songs") or []
    except Exception as err:
        logger.debug(f"网易云歌曲候选搜索失败：{err}")
        return
    # 搜索接口经常不返回 album.picUrl；同时批量取详情补海报与中文译名
    detail_map = {}
    ids = [song.get("id") for song in songs if song.get("id")]
    if ids:
        try:
            detail = requests.get(
                "https://music.163.com/api/song/detail",
                params={"ids": "[" + ",".join(str(item) for item in ids) + "]"},
                timeout=_TIMEOUT,
                headers={
                    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36",
                    "Referer": "https://music.163.com/",
                },
            )
            for row in (detail.json() or {}).get("songs") or []:
                pic = str((row.get("album") or {}).get("picUrl") or "").strip()
                names = [
                    str(item or "").strip()
                    for item in (row.get("transNames") or [])
                    if str(item or "").strip()
                ]
                if not names:
                    single = str(row.get("transName") or "").strip()
                    if single:
                        names = [single]
                detail_map[str(row.get("id"))] = {
                    "cover": pic,
                    "title_zh": names[0] if names else "",
                }
        except Exception as err:
            logger.debug(f"网易云候选详情补全失败：{err}")
    for song in songs:
        album_info = song.get("album") or {}
        artists = song.get("artists") or []
        detail = detail_map.get(str(song.get("id")), {})
        cover = str(album_info.get("picUrl") or "").strip() or str(detail.get("cover") or "")
        if cover:
            cover = cover.replace("http://", "https://")
            if "?" not in cover:
                cover += "?param=400y400"
        title_zh = ""
        for key in ("transNames", "tns"):
            names = song.get(key) or []
            if isinstance(names, list) and names:
                title_zh = str(names[0] or "").strip()
                break
        if not title_zh:
            title_zh = str(detail.get("title_zh") or "")
        push(
            str(song.get("name") or ""),
            " / ".join(str(item.get("name") or "") for item in artists if item.get("name")),
            str(album_info.get("name") or ""),
            cover,
            "netease",
            title_zh,
        )


def _search_itunes_songs(term: str, limit: int, push) -> None:
    try:
        response = requests.get(
            "https://itunes.apple.com/search",
            params={"term": term, "entity": "song", "limit": limit, "country": "CN"},
            timeout=_TIMEOUT,
            headers=_UA,
        )
        for item in (response.json() or {}).get("results") or []:
            cover = str(item.get("artworkUrl100") or "")
            if cover:
                cover = cover.replace("100x100bb", "400x400bb").replace("100x100", "400x400")
            push(
                str(item.get("trackName") or ""),
                str(item.get("artistName") or ""),
                str(item.get("collectionName") or ""),
                cover,
                "itunes",
            )
    except Exception as err:
        logger.debug(f"iTunes 歌曲候选搜索失败：{err}")


def _search_qq_songs(term: str, limit: int, push) -> None:
    try:
        response = requests.get(
            "https://c.y.qq.com/soso/fcgi-bin/client_search_cp",
            params={"format": "json", "n": limit, "p": 1, "w": term},
            timeout=_TIMEOUT,
            headers={
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36",
                "Referer": "https://y.qq.com/",
            },
        )
        text = response.text.strip()
        if text.startswith("callback"):
            text = text[text.find("(") + 1: text.rfind(")")]
        data = json.loads(text)
        for song in ((data.get("data") or {}).get("song") or {}).get("list") or []:
            singers = song.get("singer") or []
            album_mid = str(song.get("albummid") or "")
            cover = f"https://y.gtimg.cn/music/photo_new/T002R300x300M000{album_mid}.jpg" if album_mid else ""
            push(
                str(song.get("songname") or ""),
                " / ".join(str(item.get("name") or "") for item in singers if item.get("name")),
                str(song.get("albumname") or ""),
                cover,
                "qq",
            )
    except Exception as err:
        logger.debug(f"QQ 音乐歌曲候选搜索失败：{err}")


def _text_similarity(left: str, right: str) -> float:
    """标题/艺人相似度：完全一致最高，互相包含次之，其余按编辑距离比例。"""
    a = _normalize(left)
    b = _normalize(right)
    if not a or not b:
        return 0.0
    if a == b:
        return 1.0
    if a in b or b in a:
        return 0.92
    return difflib.SequenceMatcher(None, a, b).ratio()


def fetch_netease_lyrics(title: str, artist: str) -> Dict[str, Any]:
    """
    从网易云音乐搜索并获取歌词（国内网络可用）。
    候选按标题/艺人相似度评分，避免同名翻唱、现场版等版本错配。
    """
    if not title:
        return {}
    keyword = f"{title} {artist}".strip()
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36",
        "Referer": "https://music.163.com/",
    }
    try:
        response = requests.get(
            "https://music.163.com/api/search/get/web",
            params={"s": keyword, "type": 1, "limit": 8},
            timeout=_TIMEOUT,
            headers=headers,
        )
        response.raise_for_status()
        songs = ((response.json() or {}).get("result") or {}).get("songs") or []
    except Exception as err:
        logger.debug(f"网易云歌词搜索失败：{err}")
        return {}
    candidates = []
    for song in songs[:8]:
        name = str(song.get("name") or "")
        artists = song.get("artists") or song.get("ar") or []
        if isinstance(artists, dict):
            artists = [artists]
        artist_text = " / ".join(
            str(item.get("name") or "") for item in artists
            if isinstance(item, dict) and item.get("name")
        )
        title_score = _text_similarity(title, name)
        artist_score = _text_similarity(artist, artist_text) if artist else 0.0
        # 标题必须足够接近；艺人差异明显时不采用同名候选
        if title_score < 0.55:
            continue
        if artist and artist_score < 0.35:
            continue
        duration = int(song.get("duration") or song.get("dt") or 0) / 1000
        score = title_score * 0.7 + artist_score * 0.3
        candidates.append((score, song, artist_text, duration))
    if not candidates:
        return {}
    candidates.sort(key=lambda item: item[0], reverse=True)
    for score, song, artist_text, duration in candidates:
        if score < 0.5:
            break
        song_id = song.get("id")
        if not song_id:
            continue
        try:
            detail = requests.get(
                "https://music.163.com/api/song/lyric",
                params={"id": song_id, "lv": 1, "kv": 1, "tv": -1},
                timeout=_TIMEOUT,
                headers=headers,
            )
            detail.raise_for_status()
            payload = detail.json() or {}
        except Exception:
            continue
        text = str((payload.get("lrc") or {}).get("lyric") or "").strip()
        translated = str((payload.get("tlyric") or {}).get("lyric") or "").strip()
        if text and "暂无歌词" not in text:
            return {
                "lyrics": text,
                "translated": translated,
                "synced": is_synced(text),
                "source": "netease",
                "source_song_id": str(song_id),
                "matched_title": str(song.get("name") or ""),
                "matched_artist": artist_text,
                "matched_duration": round(duration, 3),
                "match_score": round(score, 3),
            }
    return {}


def fetch_qq_lyrics(title: str, artist: str) -> Dict[str, Any]:
    """
    从 QQ 音乐搜索并获取歌词（国内网络可用）。
    """
    if not title:
        return {}
    keyword = f"{title} {artist}".strip()
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36",
        "Referer": "https://y.qq.com/",
    }
    try:
        response = requests.get(
            "https://c.y.qq.com/soso/fcgi-bin/client_search_cp",
            params={"format": "json", "n": 8, "p": 1, "w": keyword},
            timeout=_TIMEOUT,
            headers=headers,
        )
        response.raise_for_status()
        text = response.text.strip()
        if text.startswith("callback"):
            text = text[text.find("(") + 1: text.rfind(")")]
        data = json.loads(text)
        songs = ((data.get("data") or {}).get("song") or {}).get("list") or []
    except Exception as err:
        logger.debug(f"QQ 音乐歌词搜索失败：{err}")
        return {}
    target = _normalize(title)
    for song in songs[:8]:
        name = _normalize(str(song.get("songname") or ""))
        if target and name and target not in name and name not in target:
            continue
        mid = song.get("songmid")
        if not mid:
            continue
        try:
            detail = requests.get(
                "https://c.y.qq.com/lyric/fcgi-bin/fcg_query_lyric_new.fcg",
                params={"format": "json", "nobase64": 1, "songmid": mid},
                timeout=_TIMEOUT,
                headers=headers,
            )
            detail.raise_for_status()
            payload = json.loads(detail.text.strip())
        except Exception:
            continue
        lyric = html.unescape(str(payload.get("lyric") or "")).strip()
        translated = html.unescape(str(payload.get("trans") or "")).strip()
        if lyric:
            return {
                "lyrics": lyric,
                "translated": translated,
                "synced": is_synced(lyric),
                "source": "qq",
            }
    return {}


def _normalize(text: str) -> str:
    return re.sub(r"\s+", "", str(text or "")).lower()


def parse_lrc(text: str) -> list:
    """
    解析 LRC 为 [{time, text}]，供后端调试或前端二次处理。
    """
    if not text:
        return []
    lines = []
    for raw in text.replace("\r", "").split("\n"):
        matches = re.findall(r"\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?\]", raw)
        if not matches:
            continue
        content = re.sub(r"\[[^\]]*\]", "", raw).strip()
        if not content:
            continue
        for minute, second, fraction in matches:
            value = int(minute) * 60 + int(second)
            if fraction:
                value += int(fraction) / (100 if len(fraction) == 2 else 1000)
            lines.append({"time": round(value, 2), "text": content})
    lines.sort(key=lambda item: item["time"])
    return lines
