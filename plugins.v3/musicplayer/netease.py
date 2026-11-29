"""
网易云音乐：扫码/短信登录、搜索、每日推荐、歌单、我喜欢与播放地址。

统一走 music.163.com 的明文 /api 接口，登录态保存在插件的 kv 里，
不保存账号密码；前端只拿到昵称、头像和 uid。
"""
from __future__ import annotations

import base64
import binascii
import io
import json
import os
import time
from typing import Any, Dict, Iterable, List, Optional, Tuple

import requests

try:  # pragma: no cover - 宿主环境里由 MoviePilot 提供
    from app.sdk.logging import logger
except Exception:  # pragma: no cover
    import logging

    logger = logging.getLogger(__name__)

BASE = "https://music.163.com"
TIMEOUT = (6, 15)
DESKTOP_UA = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
)
MOBILE_UA = (
    "Mozilla/5.0 (Linux; Android 12; SM-G991B) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/91.0.4472.120 Mobile Safari/537.36 "
    "NeteaseMusic/9.2.70"
)

LEVELS: List[Tuple[str, str]] = [
    ("standard", "标准"),
    ("higher", "较高"),
    ("exhigh", "极高"),
    ("lossless", "无损"),
    ("hires", "Hi-Res"),
]
LEVEL_LABEL = dict(LEVELS)
LEVEL_ORDER = [item[0] for item in LEVELS]
LEVEL_RANK = {name: index for index, name in enumerate(LEVEL_ORDER)}

# ---- weapi 加密（纯 Python AES-128-CBC，避免额外加密库依赖） ----
_NONCE = b"0CoJUm6Qyw8W8jud"
_IV = b"0102030405060708"
_PUBKEY = 0x010001
_MODULUS = int(
    "00e0b509f6259df8642dbc35662901477df22677ec152b5ff68ace615bb7"
    "b725152b3ab17a876aea8a5aa76d2e417629ec4ee341f56135fccf695280"
    "104e0312ecbda92557c93870114af6c9d05c4f7f0c3685b7a46bee255932"
    "575cce10b424d813cfe4875d3e82047b97ddef52741d546b8e289dc6935b"
    "3ece0462db0a22b8e7",
    16,
)
_SBOX = bytes.fromhex(
    "637c777bf26b6fc53001672bfed7ab76ca82c97dfa5947f0add4a2af9ca472c0"
    "b7fd9326363ff7cc34a5e5f171d8311504c723c31896059a071280e2eb27b275"
    "09832c1a1b6e5aa0523bd6b329e32f8453d100ed20fcb15b6acbbe394a4c58cf"
    "d0efaafb434d338545f9027f503c9fa851a3408f929d38f5bcb6da2110fff3d2"
    "cd0c13ec5f974417c4a77e3d645d197360814fdc222a908846eeb814de5e0bdb"
    "e0323a0a4906245cc2d3ac629195e479e7c8376d8dd54ea96c56f4ea657aae08"
    "ba78252e1ca6b4c6e8dd741f4bbd8b8a703eb5664803f60e613557b986c11d9e"
    "e1f8981169d98e949b1e87e9ce5528df8ca1890dbfe6426841992d0fb054bb16"
)
_RCON = [0x01, 0x02, 0x04, 0x08, 0x10, 0x20, 0x40, 0x80, 0x1B, 0x36]


def _xtime(value: int) -> int:
    value <<= 1
    if value & 0x100:
        value = (value ^ 0x11B) & 0xFF
    return value


def _expand_key(key: bytes) -> List[bytes]:
    if len(key) != 16:
        raise ValueError("AES-128 需要 16 字节密钥")
    words = [list(key[index : index + 4]) for index in range(0, 16, 4)]
    for index in range(4, 44):
        temp = list(words[index - 1])
        if index % 4 == 0:
            temp = temp[1:] + temp[:1]
            temp = [_SBOX[byte] for byte in temp]
            temp[0] ^= _RCON[index // 4 - 1]
        words.append([words[index - 4][pos] ^ temp[pos] for pos in range(4)])
    return [bytes(sum(words[index : index + 4], [])) for index in range(0, 44, 4)]


def _encrypt_block(block: bytes, round_keys: List[bytes]) -> bytes:
    state = [byte ^ round_keys[0][index] for index, byte in enumerate(block)]
    for round_index in range(1, 11):
        state = [_SBOX[byte] for byte in state]
        # ShiftRows（按列存储：state[r + 4c]）
        shifted = [0] * 16
        for row in range(4):
            for col in range(4):
                shifted[row + 4 * col] = state[row + 4 * ((col + row) % 4)]
        state = shifted
        if round_index != 10:
            mixed = [0] * 16
            for col in range(4):
                a = state[4 * col : 4 * col + 4]
                total = a[0] ^ a[1] ^ a[2] ^ a[3]
                mixed[4 * col] = a[0] ^ total ^ _xtime(a[0] ^ a[1])
                mixed[4 * col + 1] = a[1] ^ total ^ _xtime(a[1] ^ a[2])
                mixed[4 * col + 2] = a[2] ^ total ^ _xtime(a[2] ^ a[3])
                mixed[4 * col + 3] = a[3] ^ total ^ _xtime(a[3] ^ a[0])
            state = mixed
        state = [byte ^ round_keys[round_index][index] for index, byte in enumerate(state)]
    return bytes(state)


def _aes_cbc_encrypt(data: bytes, key: bytes, iv: bytes = _IV) -> bytes:
    round_keys = _expand_key(key)
    pad = 16 - len(data) % 16
    data = data + bytes([pad] * pad)
    result = bytearray()
    previous = iv
    for offset in range(0, len(data), 16):
        block = bytes(a ^ b for a, b in zip(data[offset : offset + 16], previous))
        previous = _encrypt_block(block, round_keys)
        result.extend(previous)
    return bytes(result)


def weapi_encrypt(payload: Dict[str, Any]) -> Dict[str, str]:
    """把参数加密成网易云 weapi 需要的 params / encSecKey。"""
    raw = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    secret = binascii.hexlify(os.urandom(16))[:16]
    first = base64.b64encode(_aes_cbc_encrypt(raw, _NONCE))
    params = base64.b64encode(_aes_cbc_encrypt(first, secret)).decode("ascii")
    encrypted = pow(int(binascii.hexlify(secret[::-1]), 16), _PUBKEY, _MODULUS)
    return {"params": params, "encSecKey": format(encrypted, "x").zfill(256)}


def normalize_level(value: Any) -> str:
    text = str(value or "").strip().lower()
    return text if text in LEVEL_RANK else "exhigh"


def qr_svg(text: str) -> str:
    """用纯 Python 的 qrcode 生成 SVG 二维码，避免依赖 Pillow。"""
    if not text:
        return ""
    try:
        import qrcode
        import qrcode.image.svg
    except Exception:
        return ""
    try:
        image = qrcode.make(text, image_factory=qrcode.image.svg.SvgPathImage, box_size=10, border=3)
        buffer = io.BytesIO()
        image.save(buffer)
        return buffer.getvalue().decode("utf-8", "ignore")
    except Exception:
        return ""


class NeteaseClient:
    """一个轻量的网易云 API 客户端，线程内复用 Session 与登录 Cookie。"""

    def __init__(self, db: Any) -> None:
        self._db = db
        self._session = requests.Session()
        self._session.headers.update(
            {
                "User-Agent": DESKTOP_UA,
                "Referer": "https://music.163.com/",
                "Accept": "application/json, text/plain, */*",
            }
        )
        self._csrf = ""
        self._url_cache: Dict[Tuple[str, str], Tuple[float, Dict[str, Any]]] = {}
        self._liked_cache: Tuple[float, List[str]] = (0.0, [])
        self._load_cookies()

    # ------------------------------------------------------------------ Cookie
    def _load_cookies(self) -> None:
        raw = self._db.get_kv("netease_cookies") if self._db else {}
        if not isinstance(raw, dict):
            raw = {}
        for name, value in raw.items():
            try:
                self._session.cookies.set(str(name), str(value), domain="music.163.com")
            except Exception:
                continue
        self._csrf = str(raw.get("__csrf") or "")

    def _save_cookies(self) -> None:
        data: Dict[str, str] = {}
        for cookie in self._session.cookies:
            name = str(cookie.name or "")
            if name and (not cookie.domain or "music.163.com" in str(cookie.domain)):
                data[name] = str(cookie.value or "")
        if self._db:
            self._db.set_kv("netease_cookies", data)
        self._csrf = data.get("__csrf", "")

    def logged_in(self) -> bool:
        names = {str(cookie.name) for cookie in self._session.cookies}
        return bool(names & {"MUSIC_U", "MUSIC_A"})

    def logout(self) -> None:
        self._session.cookies.clear()
        self._csrf = ""
        self._liked_cache = (0.0, [])
        if self._db:
            self._db.set_kv("netease_cookies", {})
            self._db.set_kv("netease_profile", {})

    def profile(self) -> Dict[str, Any]:
        cached = self._db.get_kv("netease_profile") if self._db else {}
        return cached if isinstance(cached, dict) else {}

    def _save_profile(self, profile: Dict[str, Any]) -> None:
        if self._db and profile:
            self._db.set_kv("netease_profile", profile)

    # ------------------------------------------------------------------ 请求
    def _request(
        self,
        method: str,
        path: str,
        params: Optional[Dict[str, Any]] = None,
        data: Optional[Dict[str, Any]] = None,
        mobile: bool = False,
    ) -> Dict[str, Any]:
        url = path if path.startswith("http") else BASE + path
        query = dict(params or {})
        form = dict(data or {})
        if self._csrf:
            query.setdefault("csrf_token", self._csrf)
            form.setdefault("csrf_token", self._csrf)
        headers = {"User-Agent": MOBILE_UA} if mobile else {}
        response = self._session.request(
            method.upper(),
            url,
            params=query or None,
            data=form or None,
            headers=headers,
            timeout=TIMEOUT,
        )
        response.raise_for_status()
        if not response.content:
            return {}
        return response.json() or {}

    # ------------------------------------------------------------------ 登录
    def _weapi(self, path: str, payload: Dict[str, Any]) -> Dict[str, Any]:
        """走网页版 weapi 加密接口，规避扫码时的设备环境风控。"""
        response = self._session.post(
            BASE + path,
            data=weapi_encrypt(payload),
            headers={
                "User-Agent": DESKTOP_UA,
                "Referer": "https://music.163.com/",
                "Origin": "https://music.163.com",
                "Content-Type": "application/x-www-form-urlencoded",
            },
            timeout=TIMEOUT,
        )
        response.raise_for_status()
        return response.json() or {}

    def qr_key(self) -> Dict[str, Any]:
        payload: Dict[str, Any] = {}
        # 优先网页版二维码：扫码时不会被判定为异常设备
        try:
            self._session.cookies.set("os", "pc", domain="music.163.com")
            self._session.cookies.set("appver", "2.10.11.201538", domain="music.163.com")
            payload = self._weapi("/weapi/login/qrcode/unikey", {"type": 1})
        except Exception as err:
            logger.debug(f"网页版二维码获取失败，回退客户端接口：{err}")
            payload = {}
        key = str(payload.get("unikey") or "")
        if not key:
            # 回退到旧客户端接口
            self._session.cookies.set("os", "android", domain="music.163.com")
            self._session.cookies.set("appver", "9.2.70", domain="music.163.com")
            payload = self._request("POST", "/api/login/qrcode/unikey", data={"type": 1}, mobile=True)
            key = str(payload.get("unikey") or "")
        if not key:
            return {}
        url = f"https://music.163.com/login?codekey={key}"
        return {
            "key": key,
            "url": url,
            "svg": qr_svg(url),
            "expires_in": 180,
        }

    def qr_check(self, key: str) -> Dict[str, Any]:
        payload: Dict[str, Any] = {}
        try:
            payload = self._weapi("/weapi/login/qrcode/client/login", {"key": key, "type": 1})
        except Exception as err:
            logger.debug(f"网页版扫码状态失败，回退客户端接口：{err}")
            payload = {}
        if not payload or not payload.get("code"):
            payload = self._request(
                "POST",
                "/api/login/qrcode/client/login",
                data={"key": key, "type": 1},
                mobile=True,
            )
        code = int(payload.get("code") or 0)
        if code == 803:
            self._save_cookies()
            profile = self.account(refresh=True).get("profile") or {}
            self._save_profile(profile)
        messages = {
            800: "二维码已过期",
            801: "等待扫码",
            802: "已扫码，请在手机上确认",
            803: "登录成功",
        }
        return {"code": code, "message": messages.get(code, str(payload.get("message") or "未知状态"))}

    def send_captcha(self, phone: str, countrycode: str = "86") -> Dict[str, Any]:
        return self._request(
            "POST",
            "/api/sms/captcha/sent",
            data={"cellphone": phone, "countrycode": countrycode or "86"},
            mobile=True,
        )

    def verify_captcha(self, phone: str, captcha: str, countrycode: str = "86") -> Dict[str, Any]:
        payload = self._request(
            "POST",
            "/api/login/cellphone",
            data={
                "phone": phone,
                "captcha": captcha,
                "countrycode": countrycode or "86",
                "rememberLogin": "true",
            },
            mobile=True,
        )
        if int(payload.get("code") or 0) == 200:
            self._save_cookies()
            profile = payload.get("profile") or self.account(refresh=True).get("profile") or {}
            self._save_profile(profile)
        return payload

    def login_cookie(self, cookie_text: str) -> Dict[str, Any]:
        """扫码/短信被风控拦截时，支持直接粘贴 MUSIC_U Cookie 登录。"""
        text = str(cookie_text or "").strip()
        if not text:
            return {"logged_in": False, "message": "请粘贴 Cookie"}
        pairs: Dict[str, str] = {}
        if "=" in text:
            for part in text.replace("\n", ";").split(";"):
                if "=" not in part:
                    continue
                name, value = part.split("=", 1)
                name = name.strip()
                value = value.strip().strip('"')
                if name and value:
                    pairs[name] = value
        else:
            pairs["MUSIC_U"] = text
        if not pairs.get("MUSIC_U"):
            return {"logged_in": False, "message": "Cookie 里缺少 MUSIC_U"}
        for name, value in pairs.items():
            self._session.cookies.set(name, value, domain="music.163.com")
        account = self.account(refresh=True)
        if account.get("logged_in"):
            self._save_cookies()
            self._save_profile(account.get("profile") or {})
        return account

    def account(self, refresh: bool = False) -> Dict[str, Any]:
        profile = {} if refresh else self.profile()
        logged_in = self.logged_in()
        if refresh or (logged_in and not profile):
            try:
                payload = self._request("GET", "/api/nuser/account/get")
                profile = payload.get("profile") or {}
                logged_in = bool(payload.get("account"))
                if profile:
                    self._save_profile(profile)
            except Exception as err:
                logger.debug(f"网易云账号信息获取失败：{err}")
        return {"logged_in": logged_in, "profile": profile}

    # ------------------------------------------------------------------ 搜索
    def search_songs(self, keyword: str, limit: int = 30) -> List[Dict[str, Any]]:
        payload = self._request(
            "GET",
            "/api/search/get/web",
            params={"s": keyword, "type": 1, "limit": max(1, min(100, limit))},
        )
        songs = ((payload.get("result") or {}).get("songs") or [])
        songs = self._enrich_songs(songs)
        liked = self.liked_ids()
        return [self.track_payload(song, liked) for song in songs if song.get("id")]

    def search_albums(self, keyword: str, limit: int = 20) -> List[Dict[str, Any]]:
        payload = self._request(
            "GET",
            "/api/search/get/web",
            params={"s": keyword, "type": 10, "limit": max(1, min(50, limit))},
        )
        albums = ((payload.get("result") or {}).get("albums") or [])
        items: List[Dict[str, Any]] = []
        for album in albums:
            artist = album.get("artist") or {}
            cover = str(album.get("picUrl") or album.get("blurPicUrl") or "")
            items.append(
                {
                    "id": f"netease-album:{album.get('id')}",
                    "album_id": str(album.get("id") or ""),
                    "title": str(album.get("name") or ""),
                    "artist": str(artist.get("name") or ""),
                    "cover_url": self._image(cover),
                    "year": self._year(album.get("publishTime")),
                    "track_count": int(album.get("size") or 0),
                    "source": "netease",
                }
            )
        return items

    # ------------------------------------------------------------------ 推荐 / 歌单
    def daily_songs(self) -> List[Dict[str, Any]]:
        payload = self._request("POST", "/api/v3/discovery/recommend/songs", data={"limit": 30})
        data = payload.get("data") or {}
        songs = data.get("dailySongs") or data.get("recommend") or []
        songs = self._enrich_songs(songs)
        liked = self.liked_ids()
        return [self.track_payload(song, liked) for song in songs if song.get("id")]

    def user_playlists(self) -> List[Dict[str, Any]]:
        profile = self.profile()
        uid = profile.get("userId") or profile.get("uid")
        if not uid:
            return []
        payload = self._request(
            "GET", "/api/user/playlist", params={"uid": uid, "offset": 0, "limit": 1000}
        )
        items: List[Dict[str, Any]] = []
        for playlist in payload.get("playlist") or []:
            special = int(playlist.get("specialType") or 0)
            items.append(
                {
                    "id": f"netease-playlist:{playlist.get('id')}",
                    "playlist_id": str(playlist.get("id") or ""),
                    "name": str(playlist.get("name") or ""),
                    "cover_url": self._image(str(playlist.get("coverImgUrl") or "")),
                    "track_count": int(playlist.get("trackCount") or 0),
                    "special_type": special,
                    "subscribed": bool(playlist.get("subscribed")),
                    "creator_id": str(playlist.get("userId") or ""),
                    "source": "netease",
                }
            )
        # 我喜欢的音乐固定放最前，其余按“自己创建 → 收藏”排
        items.sort(
            key=lambda item: (
                0 if item["special_type"] == 5 else 1 if str(item["creator_id"]) == str(uid) else 2,
                item["name"],
            )
        )
        return items

    def playlist_detail(self, playlist_id: str) -> Dict[str, Any]:
        payload = self._request(
            "GET", "/api/v6/playlist/detail", params={"id": playlist_id, "n": 1000, "s": 0}
        )
        playlist = payload.get("playlist") or {}
        songs = self._enrich_songs(playlist.get("tracks") or [])
        liked = self.liked_ids()
        return {
            "id": f"netease-playlist:{playlist_id}",
            "playlist_id": str(playlist_id),
            "kind": "playlist",
            "title": str(playlist.get("name") or ""),
            "artist": "",
            "cover_url": self._image(str(playlist.get("coverImgUrl") or "")),
            "track_count": int(playlist.get("trackCount") or len(songs)),
            "tracks": [self.track_payload(song, liked) for song in songs if song.get("id")],
            "source": "netease",
        }

    def album_detail(self, album_id: str) -> Dict[str, Any]:
        payload = self._request("GET", f"/api/v1/album/{album_id}")
        album = payload.get("album") or {}
        songs = self._enrich_songs(payload.get("songs") or [])
        liked = self.liked_ids()
        artists = album.get("artists") or []
        return {
            "id": f"netease-album:{album_id}",
            "album_id": str(album_id),
            "kind": "album",
            "title": str(album.get("name") or ""),
            "artist": " / ".join(str(item.get("name") or "") for item in artists if item.get("name")),
            "cover_url": self._image(str(album.get("picUrl") or "")),
            "year": self._year(album.get("publishTime")),
            "track_count": int(album.get("size") or len(songs)),
            "tracks": [self.track_payload(song, liked) for song in songs if song.get("id")],
            "source": "netease",
        }

    # ------------------------------------------------------------------ 我喜欢
    def liked_ids(self, force: bool = False) -> List[str]:
        now = time.time()
        if not force and now - self._liked_cache[0] < 60:
            return self._liked_cache[1]
        if not self.logged_in():
            return []
        profile = self.profile()
        uid = profile.get("userId") or profile.get("uid")
        ids: List[str] = []
        if uid:
            try:
                payload = self._request("GET", "/api/song/like/get", params={"uid": uid})
                ids = [str(item) for item in payload.get("ids") or []]
            except Exception as err:
                logger.debug(f"网易云我喜欢列表获取失败：{err}")
        self._liked_cache = (now, ids)
        return ids

    def liked_tracks(self) -> List[Dict[str, Any]]:
        ids = self.liked_ids(force=True)
        if not ids:
            return []
        songs: List[Dict[str, Any]] = []
        for chunk in self._chunks(ids[:500], 200):
            try:
                payload = self._request(
                    "GET", "/api/song/detail", params={"ids": json.dumps([int(item) for item in chunk])}
                )
                songs.extend(payload.get("songs") or [])
            except Exception as err:
                logger.debug(f"网易云我喜欢歌曲详情失败：{err}")
        liked = set(ids)
        return [self.track_payload(song, liked) for song in songs if song.get("id")]

    def like_song(self, track_id: str, liked: bool) -> Dict[str, Any]:
        payload = self._request(
            "POST",
            "/api/song/like",
            data={"trackId": track_id, "like": "true" if liked else "false"},
        )
        if int(payload.get("code") or 0) == 200:
            self._liked_cache = (0.0, [])
        return payload

    # ------------------------------------------------------------------ 歌单操作
    def playlist_add(self, playlist_id: str, track_id: str) -> Dict[str, Any]:
        return self._request(
            "POST",
            "/api/playlist/manipulate/tracks",
            data={
                "op": "add",
                "pid": playlist_id,
                "trackIds": json.dumps([int(track_id)]),
                "imme": "true",
            },
        )

    # ------------------------------------------------------------------ 播放地址 / 歌词
    def song_url(self, track_id: str, level: str = "exhigh") -> Dict[str, Any]:
        level = normalize_level(level)
        now = time.time()
        cached = self._url_cache.get((track_id, level))
        if cached and now - cached[0] < 600:
            return cached[1]
        start = LEVEL_RANK.get(level, 2)
        for name in reversed(LEVEL_ORDER[: start + 1]):
            # encodeType 必须和音质匹配：无损用 flac，其余一律 mp3。
            # 之前对 exhigh 也传了 aac，网易云会按 AAC 返回标准 128k，
            # 投送/解析拿到的都是最低音质。
            encode_type = "flac" if name in ("lossless", "hires") else "mp3"
            try:
                payload = self._request(
                    "POST",
                    "/api/song/enhance/player/url/v1",
                    data={
                        "ids": json.dumps([int(track_id)]),
                        "level": name,
                        "encodeType": encode_type,
                    },
                )
            except Exception as err:
                logger.debug(f"网易云播放地址获取失败（{name}）：{err}")
                continue
            item = (payload.get("data") or [{}])[0]
            url = str(item.get("url") or "")
            if not url:
                continue
            result = {
                "url": url,
                "level": str(item.get("level") or name),
                "level_label": LEVEL_LABEL.get(str(item.get("level") or name), name),
                "br": int(item.get("br") or 0),
                "type": str(item.get("type") or ""),
                "size": int(item.get("size") or 0),
                "fee": int(item.get("fee") or 0),
            }
            logger.debug(
                f"网易云播放地址：track={track_id} 请求={name} 实际={result['level']} "
                f"br={result['br']} type={result['type']}"
            )
            self._url_cache[(track_id, level)] = (now, result)
            return result
        return {}

    def lyrics(self, track_id: str) -> Dict[str, Any]:
        payload = self._request(
            "GET",
            "/api/song/lyric",
            params={"id": track_id, "lv": 1, "kv": 1, "tv": -1},
        )
        text = str((payload.get("lrc") or {}).get("lyric") or "").strip()
        translated = str((payload.get("tlyric") or {}).get("lyric") or "").strip()
        return {"lyrics": text, "translated": translated, "source": "netease"}

    # ------------------------------------------------------------------ 转换
    def song_detail(self, track_id: str) -> Dict[str, Any]:
        """按网易云歌曲 ID 取单曲信息，供投送缓存缺失时兜底。"""
        number = str(track_id or "").strip()
        if not number.isdigit():
            return {}
        try:
            payload = self._request("GET", "/api/song/detail", params={"ids": json.dumps([int(number)])})
        except Exception as err:
            logger.debug(f"网易云歌曲详情获取失败（{number}）：{err}")
            return {}
        songs = payload.get("songs") or []
        if not songs:
            return {}
        return self.track_payload(songs[0], [])

    def track_payload(
        self, song: Dict[str, Any], liked_ids: Optional[Iterable[str]] = None
    ) -> Dict[str, Any]:
        song_id = str(song.get("id") or "")
        album = song.get("al") or song.get("album") or {}
        artists = song.get("ar") or song.get("artists") or []
        if isinstance(artists, dict):
            artists = [artists]
        names = [str(item.get("name") or "") for item in artists if isinstance(item, dict) and item.get("name")]
        title = str(song.get("name") or "")
        title_zh = ""
        for key in ("tns", "transNames"):
            values = song.get(key) or []
            if isinstance(values, list) and values:
                title_zh = str(values[0] or "").strip()
                break
        if not title_zh:
            title_zh = str(song.get("transName") or "").strip()
        cover = str(album.get("picUrl") or album.get("blurPicUrl") or "")
        level = self.max_level(song)
        return {
            "id": f"netease:{song_id}",
            "source": "netease",
            "source_id": song_id,
            "title": title,
            "title_zh": title_zh,
            "artist": " / ".join(name for name in names if name),
            "album": str(album.get("name") or ""),
            "album_key": f"netease|{album.get('id') or ''}",
            "duration": round(int(song.get("dt") or song.get("duration") or 0) / 1000, 3),
            "cover_url": self._image(cover),
            "quality": LEVEL_LABEL.get(level, level),
            "quality_level": level,
            "max_level": level,
            "fee": int(song.get("fee") or 0),
            "liked": bool(liked_ids and song_id in set(liked_ids)),
            "unavailable": int(song.get("st") or 0) < 0,
        }

    @staticmethod
    def max_level(song: Dict[str, Any]) -> str:
        # 播放/歌单接口用 h/m/l/sq/hr，歌曲详情接口用 hMusic/mMusic/...
        if song.get("hr") or song.get("hrMusic"):
            return "hires"
        if song.get("sq") or song.get("sqMusic"):
            return "lossless"
        high = song.get("h") or song.get("hMusic") or {}
        if int(high.get("br") or high.get("bitrate") or 0) >= 320000:
            return "exhigh"
        middle = song.get("m") or song.get("mMusic") or {}
        if int(middle.get("br") or middle.get("bitrate") or 0) >= 192000:
            return "higher"
        return "standard"

    def _enrich_songs(self, songs: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """批量取歌曲详情，补中文译名、封面和完整音质字段。"""
        if not songs:
            return []
        ids: List[str] = []
        for song in songs:
            song_id = str(song.get("id") or "")
            if song_id and song_id not in ids:
                ids.append(song_id)
        details: Dict[str, Dict[str, Any]] = {}
        for chunk in self._chunks(ids, 200):
            try:
                payload = self._request(
                    "GET", "/api/song/detail", params={"ids": json.dumps([int(item) for item in chunk])}
                )
            except Exception as err:
                logger.debug(f"网易云歌曲详情补全失败：{err}")
                continue
            for row in payload.get("songs") or []:
                details[str(row.get("id"))] = row
        return [details.get(str(song.get("id")), song) for song in songs]

    @staticmethod
    def _chunks(values: List[str], size: int) -> List[List[str]]:
        return [values[index : index + size] for index in range(0, len(values), size)]

    @staticmethod
    def _image(url: str) -> str:
        text = str(url or "").strip()
        if not text:
            return ""
        if text.startswith("http://"):
            text = "https://" + text[7:]
        if "?" not in text:
            text += "?param=300y300"
        return text

    @staticmethod
    def _year(value: Any) -> int:
        try:
            stamp = int(value or 0)
        except (TypeError, ValueError):
            return 0
        if stamp <= 0:
            return 0
        return time.localtime(stamp / 1000).tm_year
