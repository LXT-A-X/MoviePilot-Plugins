"""
音频元数据读取：内嵌标签、内嵌封面、内嵌歌词，以及文件名/目录解析兜底。

mutagen 缺失时只走文件名解析，不影响插件启动。
"""
from __future__ import annotations

import os
import re
import unicodedata
from typing import Any, Dict, Optional, Tuple

try:  # pragma: no cover - 依赖由插件 pyproject 安装
    import mutagen
except Exception:  # pragma: no cover
    mutagen = None


SUPPORTED_EXTS = {
    ".flac", ".mp3", ".m4a", ".mp4", ".aac", ".adts", ".wav", ".wave", ".aiff", ".aif",
    ".ogg", ".oga", ".opus", ".wma", ".ape", ".dsf", ".dff", ".dsd", ".wv", ".tta",
    ".pcm", ".raw", ".mka",
}

# 浏览器可原生解码的容器/编码
BROWSER_PLAYABLE_EXTS = {
    ".flac", ".mp3", ".m4a", ".mp4", ".aac", ".adts", ".wav", ".wave",
    ".ogg", ".oga", ".opus", ".aif", ".aiff",
}

LOSSLESS_EXTS = {".flac", ".wav", ".wave", ".aiff", ".aif", ".ape", ".dsf", ".dff", ".dsd", ".wv", ".tta", ".pcm", ".raw"}

MIME_BY_EXT = {
    ".flac": "audio/flac",
    ".mp3": "audio/mpeg",
    ".m4a": "audio/mp4",
    ".mp4": "audio/mp4",
    ".aac": "audio/aac",
    ".adts": "audio/aac",
    ".wav": "audio/wav",
    ".wave": "audio/wav",
    ".ogg": "audio/ogg",
    ".oga": "audio/ogg",
    ".opus": "audio/ogg",
    ".aif": "audio/aiff",
    ".aiff": "audio/aiff",
    ".wma": "audio/x-ms-wma",
    ".ape": "audio/x-ape",
    ".dsf": "audio/x-dsf",
    ".dff": "audio/x-dff",
    ".dsd": "audio/x-dsd",
    ".wv": "audio/x-wavpack",
    ".tta": "audio/x-tta",
    ".pcm": "audio/L16",
    ".raw": "audio/L16",
    ".mka": "audio/x-matroska",
}

_COVER_NAMES = ("cover", "folder", "front", "album", "poster", "封面")
_BACKDROP_NAMES = ("fanart", "backdrop", "background", "artist", "背景")
_IMAGE_EXTS = (".jpg", ".jpeg", ".png", ".webp")


def is_audio(path: str) -> bool:
    return os.path.splitext(path)[1].lower() in SUPPORTED_EXTS


def ext_of(path: str) -> str:
    return os.path.splitext(path)[1].lower()


def is_browser_playable(path: str) -> bool:
    return ext_of(path) in BROWSER_PLAYABLE_EXTS


def read_metadata(path: str) -> Dict[str, Any]:
    """
    读取单个音频文件的信息；失败时返回文件名解析结果。

    :return: title/artist/album/album_artist/track_no/disc_no/year/genre/duration/
             bitrate/sample_rate/bit_depth/channels/codec/lossless/cover/cover_mime/lyrics
    """
    info: Dict[str, Any] = parse_from_filename(path)
    info.update(
        {
            "duration": 0.0,
            "bitrate": 0,
            "sample_rate": 0,
            "bit_depth": 0,
            "channels": 0,
            "codec": ext_of(path).lstrip("."),
            "lossless": ext_of(path) in LOSSLESS_EXTS,
            "cover": None,
            "cover_mime": "",
            "lyrics": "",
            "lyrics_translation": "",
        }
    )
    if mutagen is None:
        return info
    try:
        audio = mutagen.File(path)
    except Exception:
        return info
    if audio is None:
        return info

    try:
        info["duration"] = round(float(getattr(audio.info, "length", 0) or 0), 3)
        info["bitrate"] = int(getattr(audio.info, "bitrate", 0) or 0)
        info["sample_rate"] = int(getattr(audio.info, "sample_rate", 0) or 0)
        info["bit_depth"] = int(getattr(audio.info, "bits_per_sample", 0) or 0)
        info["channels"] = int(getattr(audio.info, "channels", 0) or 0)
    except Exception:
        pass

    tags = getattr(audio, "tags", None)
    if tags is not None:
        try:
            _merge_tags(info, audio, tags)
        except Exception:
            pass

    cover = _embedded_cover(audio, tags)
    if cover:
        info["cover"], info["cover_mime"] = cover
    lyrics = _embedded_lyrics(tags)
    if lyrics:
        info["lyrics"] = lyrics
    translated = _embedded_lyrics_translation(tags)
    if translated:
        info["lyrics_translation"] = translated
    return info


def _merge_tags(info: Dict[str, Any], audio: Any, tags: Any) -> None:
    names = type(audio).__name__.lower()
    if names in ("mp3", "dsf", "wave") or hasattr(tags, "getall"):
        _merge_id3(info, tags)
        return
    if names in ("mp4",):
        _merge_mp4(info, tags)
        return
    if hasattr(tags, "get") and not hasattr(tags, "getall"):
        _merge_text_tags(info, tags)


def _first_text(tags: Any, keys: Tuple[str, ...]) -> str:
    for key in keys:
        try:
            value = tags.get(key)
        except Exception:
            value = None
        if value is None:
            continue
        text = getattr(value, "text", None)
        if text:
            joined = " ".join(str(part) for part in text if str(part).strip()).strip()
            if joined:
                return joined
        if isinstance(value, (list, tuple)):
            if not value:
                continue
            value = value[0]
        text = str(value).strip()
        if text:
            return text
    return ""


def _to_int(value: Any) -> int:
    match = re.search(r"\d+", str(value or ""))
    return int(match.group(0)) if match else 0


def _merge_text_tags(info: Dict[str, Any], tags: Any) -> None:
    info["title"] = info.get("title") or _first_text(tags, ("title", "TITLE"))
    info["artist"] = info.get("artist") or _first_text(tags, ("artist", "ARTIST"))
    info["album"] = info.get("album") or _first_text(tags, ("album", "ALBUM"))
    info["album_artist"] = info.get("album_artist") or _first_text(
        tags, ("albumartist", "album artist", "ALBUMARTIST", "ALBUM ARTIST")
    )
    info["genre"] = info.get("genre") or _first_text(tags, ("genre", "GENRE"))
    year = _to_int(_first_text(tags, ("date", "year", "DATE", "YEAR")))
    if year:
        info["year"] = year
    track_no = _to_int(_first_text(tags, ("tracknumber", "track", "track_no", "TRACKNUMBER")))
    if track_no:
        info["track_no"] = track_no
    disc_no = _to_int(_first_text(tags, ("discnumber", "disc", "disk", "DISCNUMBER")))
    if disc_no:
        info["disc_no"] = disc_no


def _merge_id3(info: Dict[str, Any], tags: Any) -> None:
    mapping = {
        "title": ("TIT2",),
        "artist": ("TPE1",),
        "album": ("TALB",),
        "album_artist": ("TPE2", "TXXX:ALBUMARTIST", "TXXX:Album Artist"),
        "genre": ("TCON",),
        "year": ("TDRC", "TYER"),
        "track_no": ("TRCK",),
        "disc_no": ("TPOS",),
    }
    for field, keys in mapping.items():
        if info.get(field) and field not in ("year", "track_no", "disc_no"):
            continue
        value = _first_text(tags, keys)
        if not value:
            continue
        if field in ("year", "track_no", "disc_no"):
            number = _to_int(value)
            if number:
                info[field] = number
        else:
            info[field] = value


def _merge_mp4(info: Dict[str, Any], tags: Any) -> None:
    mapping = {
        "title": ("\xa9nam",),
        "artist": ("\xa9ART",),
        "album": ("\xa9alb",),
        "album_artist": ("aART",),
        "genre": ("\xa9gen",),
        "year": ("\xa9day",),
    }
    for field, keys in mapping.items():
        value = _first_text(tags, keys)
        if not value:
            continue
        if field == "year":
            number = _to_int(value)
            if number:
                info["year"] = number
        elif not info.get(field):
            info[field] = value
    for key, field in (("trkn", "track_no"), ("disk", "disc_no")):
        try:
            value = tags.get(key)
            if value and value[0]:
                info[field] = int(value[0][0])
        except Exception:
            pass


def _embedded_cover(audio: Any, tags: Any) -> Optional[Tuple[bytes, str]]:
    pictures = getattr(audio, "pictures", None)
    if pictures:
        try:
            return bytes(pictures[0].data), str(pictures[0].mime or "image/jpeg")
        except Exception:
            pass
    if tags is None:
        return None
    if hasattr(tags, "getall"):
        try:
            apics = tags.getall("APIC")
            if apics:
                return bytes(apics[0].data), str(apics[0].mime or "image/jpeg")
        except Exception:
            pass
    try:
        covr = tags.get("covr")
        if covr:
            raw = bytes(covr[0])
            return raw, "image/png" if raw[:8] == b"\x89PNG\r\n\x1a\n" else "image/jpeg"
    except Exception:
        pass
    try:
        cover = tags.get("Cover Art (Front)")
        if cover is not None:
            raw = bytes(cover)
            if b"\x00" in raw:
                raw = raw.split(b"\x00", 1)[1]
            return raw, "image/png" if raw[:8] == b"\x89PNG\r\n\x1a\n" else "image/jpeg"
    except Exception:
        pass
    return None


def _embedded_lyrics(tags: Any) -> str:
    if tags is None:
        return ""
    if hasattr(tags, "getall"):
        try:
            frames = tags.getall("USLT")
            if frames and frames[0].text:
                return str(frames[0].text).strip()
        except Exception:
            pass
    for key in ("lyrics", "LYRICS", "\xa9lyr", "Lyrics", "UNSYNCEDLYRICS", "WM/Lyrics"):
        try:
            value = tags.get(key)
        except Exception:
            value = None
        if not value:
            continue
        if isinstance(value, (list, tuple)):
            value = value[0]
        text = str(value).strip()
        if text:
            return text
    return ""


def _embedded_lyrics_translation(tags: Any) -> str:
    """读取写回时保存的翻译歌词（独立标签，避免与主歌词混排）。"""
    if tags is None:
        return ""
    if hasattr(tags, "getall"):
        try:
            for frame in tags.getall("TXXX"):
                desc = str(getattr(frame, "desc", "") or "").strip().lower().replace("-", "_")
                if desc != "lyrics_translation":
                    continue
                text = " ".join(str(part) for part in frame.text if str(part).strip()).strip()
                if text:
                    return text
        except Exception:
            pass
    for key in (
        "----:com.apple.iTunes:LYRICS_TRANSLATION",
        "LYRICS_TRANSLATION",
        "lyrics_translation",
        "Lyrics-Translation",
        "WM/Lyrics_Translation",
    ):
        try:
            value = tags.get(key)
        except Exception:
            value = None
        if not value:
            continue
        if isinstance(value, (list, tuple)):
            value = value[0]
        if isinstance(value, bytes):
            try:
                value = value.decode("utf-8", "ignore")
            except Exception:
                continue
        text = str(value).strip()
        if text:
            return text
    return ""


def parse_from_filename(path: str) -> Dict[str, Any]:
    """
    目录/文件名兜底：识别曲号与「艺人 - 歌名」。

    目录层级约定：.../<专辑艺人>/<专辑>/<曲目>。
    """
    result: Dict[str, Any] = {
        "title": "",
        "artist": "",
        "album": "",
        "album_artist": "",
        "track_no": 0,
        "disc_no": 0,
        "year": 0,
        "genre": "",
    }
    directory = os.path.dirname(path)
    stem = os.path.splitext(os.path.basename(path))[0]

    track_no = 0
    match = re.match(r"^\s*(\d{1,3})\s*[-._\s]\s*(.+)$", stem)
    if match:
        track_no = int(match.group(1))
        stem = match.group(2).strip()
    stem = re.sub(r"^\s*CD\s*\d+\s*[-._]?\s*", "", stem, flags=re.IGNORECASE)

    artist = ""
    title = stem
    for separator in (" - ", " – ", " — ", "-"):
        if separator in stem:
            left, right = stem.split(separator, 1)
            if left.strip() and right.strip():
                artist, title = left.strip(), right.strip()
                break

    result["title"] = title.strip()
    result["artist"] = artist
    result["track_no"] = track_no

    parent = os.path.basename(directory)
    grand = os.path.basename(os.path.dirname(directory))
    if parent:
        result["album"] = parent
    if grand and grand != parent:
        result["album_artist"] = grand
    if artist:
        result["album_artist"] = result["album_artist"] or artist
    return result


def write_tags(
    path: str,
    title: str = "",
    artist: str = "",
    album: str = "",
    album_artist: str = "",
    cover: Optional[bytes] = None,
    cover_mime: str = "image/jpeg",
    lyrics: str = "",
    lyrics_translation: str = "",
) -> Tuple[bool, str]:
    """
    把匹配结果写回音频文件标签（可选写回封面、歌词与翻译）。

    :return: (是否成功, 失败/警告原因)
    """
    if mutagen is None:
        return False, "未安装 mutagen"
    try:
        audio = mutagen.File(path)
    except Exception as err:
        return False, f"读取文件失败：{err}"
    if audio is None:
        return False, "无法识别的音频格式"
    try:
        _write_text_tags(audio, title, artist, album, album_artist)
        lyrics_written = True
        if lyrics:
            lyrics_written = _write_lyrics(audio, lyrics)
        if lyrics_translation:
            _write_lyrics_translation(audio, lyrics_translation)
        if cover:
            _write_cover(audio, cover, cover_mime)
        audio.save()
    except Exception as err:
        return False, str(err)
    return True, "" if lyrics_written else "当前格式不支持写入歌词"


def _write_lyrics(audio, text: str) -> bool:
    """把歌词写进音频标签；不支持时返回 False。"""
    text = str(text or "").strip()
    if not text:
        return True
    name = type(audio).__name__.lower()
    if name == "mp4":
        audio["\xa9lyr"] = [text]
        return True
    tags = getattr(audio, "tags", None)
    if tags is None:
        return False
    if name in ("mp3", "dsf", "wave") or hasattr(tags, "getall"):
        from mutagen.id3 import USLT

        tags.setall("USLT", [USLT(encoding=3, lang="chi", desc="", text=text)])
        return True
    if name in ("apev2file", "monkeysaudio"):
        tags["Lyrics"] = text
        return True
    if name == "asf":
        try:
            audio["WM/Lyrics"] = text
            return True
        except Exception:
            return False
    tags["LYRICS"] = text
    return True


def _write_lyrics_translation(audio, text: str) -> bool:
    """把翻译歌词写进独立标签；不支持时返回 False。"""
    text = str(text or "").strip()
    if not text:
        return True
    name = type(audio).__name__.lower()
    if name == "mp4":
        from mutagen.mp4 import MP4FreeForm

        audio["----:com.apple.iTunes:LYRICS_TRANSLATION"] = [MP4FreeForm(text.encode("utf-8"))]
        return True
    tags = getattr(audio, "tags", None)
    if tags is None:
        return False
    if name in ("mp3", "dsf", "wave") or hasattr(tags, "getall"):
        from mutagen.id3 import TXXX

        tags.delall("TXXX:LYRICS_TRANSLATION")
        tags.add(TXXX(encoding=3, desc="LYRICS_TRANSLATION", text=[text]))
        return True
    if name in ("apev2file", "monkeysaudio"):
        tags["Lyrics-Translation"] = text
        return True
    if name == "asf":
        try:
            audio["WM/Lyrics_Translation"] = text
            return True
        except Exception:
            return False
    tags["LYRICS_TRANSLATION"] = text
    return True


def _write_text_tags(audio, title: str, artist: str, album: str, album_artist: str) -> None:
    name = type(audio).__name__.lower()
    if name == "mp4":
        if title:
            audio["\xa9nam"] = [title]
        if artist:
            audio["\xa9ART"] = [artist]
        if album:
            audio["\xa9alb"] = [album]
        if album_artist:
            audio["aART"] = [album_artist]
        return
    tags = getattr(audio, "tags", None)
    if tags is None:
        return
    if name in ("mp3", "dsf", "wave") or hasattr(tags, "getall"):
        from mutagen.id3 import TALB, TIT2, TPE1, TPE2

        if title:
            tags.setall("TIT2", [TIT2(encoding=3, text=[title])])
        if artist:
            tags.setall("TPE1", [TPE1(encoding=3, text=[artist])])
        if album:
            tags.setall("TALB", [TALB(encoding=3, text=[album])])
        if album_artist:
            tags.setall("TPE2", [TPE2(encoding=3, text=[album_artist])])
        return
    if name in ("apev2file", "monkeysaudio"):
        if title:
            tags["Title"] = title
        if artist:
            tags["Artist"] = artist
        if album:
            tags["Album"] = album
        if album_artist:
            tags["Album Artist"] = album_artist
        return
    # FLAC / Ogg / Opus 等 Vorbis comments
    if title:
        tags["title"] = title
    if artist:
        tags["artist"] = artist
    if album:
        tags["album"] = album
    if album_artist:
        tags["albumartist"] = album_artist


def _write_cover(audio, data: bytes, mime: str) -> None:
    name = type(audio).__name__.lower()
    if hasattr(audio, "pictures"):
        from mutagen.flac import Picture

        picture = Picture()
        picture.data = data
        picture.type = 3
        picture.mime = mime
        audio.clear_pictures()
        audio.add_picture(picture)
        return
    if name == "mp4":
        from mutagen.mp4 import MP4Cover

        image_format = MP4Cover.FORMAT_PNG if "png" in mime else MP4Cover.FORMAT_JPEG
        audio["covr"] = [MP4Cover(data, imageformat=image_format)]
        return
    tags = getattr(audio, "tags", None)
    if tags is None:
        return
    if hasattr(tags, "getall"):
        from mutagen.id3 import APIC

        tags.delall("APIC")
        tags.add(APIC(encoding=3, mime=mime, type=3, desc="Cover", data=data))
        return
    if name in ("apev2file", "monkeysaudio"):
        from mutagen.apev2 import APEBinaryValue

        ext = "png" if "png" in mime else "jpg"
        tags["Cover Art (Front)"] = APEBinaryValue(f"cover.{ext}".encode() + b"\x00" + data)


def find_sidecar_image(directory: str, names: Tuple[str, ...] = _COVER_NAMES) -> Optional[str]:
    """
    在目录里按优先级查找外挂封面/背景图。
    """
    if not directory or not os.path.isdir(directory):
        return None
    try:
        entries = {name.lower(): name for name in os.listdir(directory)}
    except OSError:
        return None
    for wanted in names:
        for ext in _IMAGE_EXTS:
            actual = entries.get(f"{wanted}{ext}")
            if actual:
                return os.path.join(directory, actual)
    return None


def find_backdrop(directory: str) -> Optional[str]:
    return find_sidecar_image(directory, _BACKDROP_NAMES)


def make_album_key(album: str, album_artist: str, fallback: str) -> str:
    """
    专辑归组键：专辑名 + 专辑艺人，缺失时用目录路径。
    """
    def norm(text: str) -> str:
        return re.sub(r"\s+", " ", (text or "").strip().lower())

    title = norm(album)
    artist = norm(album_artist)
    if title:
        return f"{artist}|{title}"
    return f"dir|{fallback}"


def make_artist_key(artist: str, album_artist: str) -> str:
    """
    艺人归组键：优先曲目艺人，缺失时才用专辑艺人。

    统一全角/半角与零宽字符，避免同一个艺人因为标签写法不同被拆成两个。
    """
    value = (artist or album_artist or "").strip()
    value = unicodedata.normalize("NFKC", value)
    value = re.sub(r"[\u200b-\u200f\u2060\ufeff]", "", value)
    return re.sub(r"\s+", " ", value).strip().lower()
