"""
封面与背景：外挂图片、在线补图（iTunes / TheAudioDB），统一落盘缓存。

缓存文件放在插件数据目录，返回给前端的是缓存键（同源 /cover 接口读取）。
"""
from __future__ import annotations

import hashlib
import os
import re
from typing import Any, Dict, Optional

import requests

try:
    from app.sdk.logging import logger
except Exception:  # pragma: no cover
    import logging

    logger = logging.getLogger(__name__)

from . import metadata

_TIMEOUT = (6, 12)
# 艺人头像要批量按需抓取，单次超时压短，避免离线时整页图片请求长时间挂起
_ARTIST_TIMEOUT = (4, 8)
_UA = {"User-Agent": "MoviePilot-MusicPlayer/1.0.0"}


def _ext_from_mime(mime: str, data: bytes) -> str:
    if data[:8] == b"\x89PNG\r\n\x1a\n" or "png" in (mime or ""):
        return ".png"
    if data[:4] == b"RIFF":
        return ".webp"
    return ".jpg"


def save_image(cache_dir: str, key: str, data: bytes, mime: str = "image/jpeg") -> str:
    """
    把图片写入缓存目录并返回可复用的缓存键。

    :param key: 业务键（专辑键或艺人键）
    :param data: 图片字节
    """
    ext = _ext_from_mime(mime, data)
    # 用图片内容哈希，避免同一专辑换图时复用旧缓存
    digest = hashlib.sha1(data).hexdigest()[:20]
    target_dir = os.path.join(cache_dir, "images")
    os.makedirs(target_dir, exist_ok=True)
    path = os.path.join(target_dir, f"{digest}{ext}")
    if not os.path.isfile(path):
        with open(path, "wb") as handle:
            handle.write(data)
    return f"images/{digest}{ext}"


def image_path(cache_dir: str, cache_key: str) -> Optional[str]:
    if not cache_key:
        return None
    path = os.path.join(cache_dir, cache_key)
    return path if os.path.isfile(path) else None


def import_local_image(cache_dir: str, key: str, image_path: str) -> Optional[str]:
    """
    把外挂图片复制进缓存目录（避免容器路径失效后封面丢失）。
    """
    try:
        with open(image_path, "rb") as handle:
            data = handle.read()
    except OSError:
        return None
    if not data:
        return None
    return save_image(cache_dir, key, data, "image/png" if image_path.lower().endswith(".png") else "image/jpeg")


def fetch_itunes_cover(album: str, artist: str) -> Optional[bytes]:
    """
    用 iTunes Search API 补专辑封面（免密钥）。
    """
    term = " ".join(part for part in (artist, album) if part).strip()
    if not term:
        return None
    try:
        response = requests.get(
            "https://itunes.apple.com/search",
            params={"term": term, "entity": "album", "limit": 5, "country": "CN"},
            timeout=_TIMEOUT,
            headers=_UA,
        )
        response.raise_for_status()
        results = (response.json() or {}).get("results") or []
    except Exception as err:
        logger.debug(f"iTunes 封面查询失败：{err}")
        return None
    for item in results:
        # 校验专辑名，避免直接取第一条导致封面配错
        collection = str(item.get("collectionName") or "")
        if album and collection and not _name_matches(album, collection):
            continue
        url = str(item.get("artworkUrl100") or "")
        if not url:
            continue
        url = url.replace("100x100bb", "800x800bb").replace("100x100", "800x800")
        data = _download(url)
        if data:
            return data
    return None


def fetch_netease_cover(album: str, artist: str) -> Optional[bytes]:
    """
    用网易云音乐接口补专辑封面（国内可访问）。
    """
    keyword = " ".join(part for part in (album, artist) if part).strip()
    if not keyword:
        return None
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36",
        "Referer": "https://music.163.com/",
    }
    try:
        response = requests.get(
            "https://music.163.com/api/search/get/web",
            params={"s": keyword, "type": 10, "limit": 5},
            timeout=_TIMEOUT,
            headers=headers,
        )
        response.raise_for_status()
        albums = ((response.json() or {}).get("result") or {}).get("albums") or []
    except Exception as err:
        logger.debug(f"网易云封面查询失败：{err}")
        return None
    for item in albums[:5]:
        name = str(item.get("name") or "")
        if album and name and not _name_matches(album, name):
            continue
        url = str(item.get("picUrl") or "")
        if not url:
            continue
        data = _download(f"{url}?param=800y800")
        if data:
            return data
    return None


def fetch_artist_image(artist: str) -> Optional[bytes]:
    """
    在线抓取艺人头像：网易云 → TheAudioDB → iTunes 专辑封面兜底。

    :param artist: 艺人名
    """
    name = str(artist or "").strip()
    if not name:
        return None
    # 1) 网易云歌手搜索（type=100），中文/日文歌手命中率高
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36",
        "Referer": "https://music.163.com/",
    }
    try:
        response = requests.get(
            "https://music.163.com/api/search/get/web",
            params={"s": name, "type": 100, "limit": 5},
            timeout=_ARTIST_TIMEOUT,
            headers=headers,
        )
        response.raise_for_status()
        artists = ((response.json() or {}).get("result") or {}).get("artists") or []
    except Exception as err:
        logger.debug(f"网易云歌手搜索失败：{err}")
        artists = []
    for item in artists[:5]:
        candidate = str(item.get("name") or "")
        if candidate and not _name_matches(name, candidate):
            continue
        for field, size in (("picUrl", "500y500"), ("img1v1Url", "500y500")):
            url = str(item.get(field) or "").strip()
            if not url:
                continue
            url = url.replace("http://", "https://")
            sep = "&" if "?" in url else "?"
            data = _download(f"{url}{sep}param={size}")
            if data:
                return data
    # 2) TheAudioDB 艺人缩略图（欧美歌手覆盖较好）
    try:
        response = requests.get(
            "https://www.theaudiodb.com/api/v1/json/2/search.php",
            params={"s": name},
            timeout=_ARTIST_TIMEOUT,
            headers=_UA,
        )
        response.raise_for_status()
        rows = (response.json() or {}).get("artists") or []
    except Exception as err:
        logger.debug(f"TheAudioDB 歌手查询失败：{err}")
        rows = []
    for item in rows:
        candidate = str(item.get("strArtist") or "")
        if candidate and not _name_matches(name, candidate):
            continue
        for field in ("strArtistThumb", "strArtistFanart", "strArtistFanart2"):
            url = str(item.get(field) or "").strip()
            if url:
                data = _download(url)
                if data:
                    return data
    # 3) iTunes 歌手 → 首张专辑封面兜底
    try:
        response = requests.get(
            "https://itunes.apple.com/search",
            params={"term": name, "entity": "musicArtist", "limit": 3, "country": "CN"},
            timeout=_ARTIST_TIMEOUT,
            headers=_UA,
        )
        response.raise_for_status()
        found = (response.json() or {}).get("results") or []
    except Exception as err:
        logger.debug(f"iTunes 歌手查询失败：{err}")
        found = []
    for item in found:
        candidate = str(item.get("artistName") or "")
        if candidate and not _name_matches(name, candidate):
            continue
        artist_id = item.get("artistId")
        if not artist_id:
            continue
        try:
            lookup = requests.get(
                "https://itunes.apple.com/lookup",
                params={"id": artist_id, "entity": "album", "limit": 1},
                timeout=_ARTIST_TIMEOUT,
                headers=_UA,
            )
            lookup.raise_for_status()
            albums = (lookup.json() or {}).get("results") or []
        except Exception as err:
            logger.debug(f"iTunes 歌手专辑查询失败：{err}")
            continue
        for album in albums:
            if album.get("collectionType") == "Album" or album.get("artistId") == artist_id:
                url = str(album.get("artworkUrl100") or "")
                if url:
                    url = url.replace("100x100bb", "600x600bb").replace("100x100", "600x600")
                    data = _download(url)
                    if data:
                        return data
    return None


def fetch_theaudiodb_backdrop(artist: str, album: str = "") -> Optional[str]:
    """
    用 TheAudioDB 查询艺人背景图，返回图片 URL。
    """
    if not artist:
        return None
    try:
        response = requests.get(
            "https://www.theaudiodb.com/api/v1/json/2/search.php",
            params={"s": artist},
            timeout=_TIMEOUT,
            headers=_UA,
        )
        response.raise_for_status()
        artists = (response.json() or {}).get("artists") or []
    except Exception as err:
        logger.debug(f"TheAudioDB 背景查询失败：{err}")
        return None
    for item in artists:
        for key in ("strArtistFanart", "strArtistFanart2", "strArtistFanart3", "strArtistThumb"):
            url = str(item.get(key) or "").strip()
            if url:
                return url
    return None


def download_image(url: str) -> Optional[bytes]:
    return _download(url)


def _download(url: str) -> Optional[bytes]:
    if not url or not url.startswith("http"):
        return None
    try:
        response = requests.get(url, timeout=_TIMEOUT, headers=_UA)
        response.raise_for_status()
        if len(response.content) < 1024:
            return None
        return response.content
    except Exception as err:
        logger.debug(f"图片下载失败 {url}：{err}")
        return None


def search_cover_candidates(term: str, limit: int = 12) -> list:
    """
    搜索候选封面（iTunes + 网易云），返回 [{url,title,artist,source}]。
    """
    results = []
    seen = set()

    def push(url: str, title: str, artist: str, source: str) -> None:
        if not url or url in seen:
            return
        seen.add(url)
        results.append({"url": url, "title": title, "artist": artist, "source": source})

    if not term:
        return results
    try:
        response = requests.get(
            "https://itunes.apple.com/search",
            params={"term": term, "entity": "album", "limit": limit, "country": "CN"},
            timeout=_TIMEOUT,
            headers=_UA,
        )
        for item in (response.json() or {}).get("results") or []:
            url = str(item.get("artworkUrl100") or "")
            if url:
                url = url.replace("100x100bb", "600x600bb").replace("100x100", "600x600")
                push(url, str(item.get("collectionName") or ""), str(item.get("artistName") or ""), "itunes")
    except Exception as err:
        logger.debug(f"iTunes 候选搜索失败：{err}")
    try:
        response = requests.get(
            "https://music.163.com/api/search/get/web",
            params={"s": term, "type": 10, "limit": limit},
            timeout=_TIMEOUT,
            headers={
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36",
                "Referer": "https://music.163.com/",
            },
        )
        for item in ((response.json() or {}).get("result") or {}).get("albums") or []:
            url = str(item.get("picUrl") or "")
            if url:
                artist = str((item.get("artist") or {}).get("name") or "")
                push(f"{url}?param=600y600", str(item.get("name") or ""), artist, "netease")
    except Exception as err:
        logger.debug(f"网易云候选搜索失败：{err}")
    return results


def _name_matches(target: str, candidate: str) -> bool:
    """
    专辑名宽松匹配：忽略空白与常见符号，允许包含关系。
    """
    def norm(text: str) -> str:
        return re.sub(r"[\s\-_（）()\[\]【】·.,，。]+", "", text or "").lower()

    left, right = norm(target), norm(candidate)
    if not left or not right:
        return False
    return left in right or right in left


def cache_key_for_image(url: str) -> str:
    return f"url:{hashlib.sha1(url.encode('utf-8')).hexdigest()}"


def safe_name(value: str) -> str:
    return re.sub(r"[^a-zA-Z0-9_-]+", "_", value or "")[:60]
