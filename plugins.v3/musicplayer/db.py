"""
SQLite 索引：曲目、专辑、艺人、在线补全缓存与扫描状态。

所有写入走短连接 + WAL，避免长时间持有句柄影响插件重载。
"""
from __future__ import annotations

import json
import os
import sqlite3
import threading
import time
from typing import Any, Dict, Iterable, List, Optional

_SCHEMA = """
CREATE TABLE IF NOT EXISTS tracks (
    id TEXT PRIMARY KEY,
    source TEXT NOT NULL,
    source_id TEXT NOT NULL,
    path TEXT NOT NULL,
    title TEXT,
    title_zh TEXT DEFAULT '',
    artist TEXT,
    album TEXT,
    album_artist TEXT,
    album_key TEXT,
    artist_key TEXT,
    track_no INTEGER,
    disc_no INTEGER,
    year INTEGER,
    genre TEXT,
    duration REAL,
    bitrate INTEGER,
    sample_rate INTEGER,
    bit_depth INTEGER,
    channels INTEGER DEFAULT -1,
    codec TEXT,
    lossless INTEGER DEFAULT 0,
    size INTEGER,
    mtime REAL,
    cover_key TEXT,
    has_cover INTEGER DEFAULT 0,
    lyrics TEXT,
    lyrics_translation TEXT DEFAULT '',
    match_source TEXT DEFAULT '',
    updated_at REAL
);
CREATE INDEX IF NOT EXISTS idx_tracks_album ON tracks(album_key);
CREATE INDEX IF NOT EXISTS idx_tracks_artist ON tracks(artist_key);
CREATE INDEX IF NOT EXISTS idx_tracks_source ON tracks(source);

CREATE TABLE IF NOT EXISTS albums (
    album_key TEXT PRIMARY KEY,
    title TEXT,
    album_artist TEXT,
    artist_key TEXT,
    year INTEGER,
    cover_key TEXT,
    backdrop_key TEXT,
    source TEXT,
    track_count INTEGER DEFAULT 0,
    duration REAL DEFAULT 0,
    updated_at REAL
);

CREATE TABLE IF NOT EXISTS online_cache (
    key TEXT PRIMARY KEY,
    kind TEXT,
    value TEXT,
    updated_at REAL
);

CREATE TABLE IF NOT EXISTS kv (
    key TEXT PRIMARY KEY,
    value TEXT
);
"""


class MusicDB:
    """轻量 SQLite 封装，每次操作使用独立连接。"""

    def __init__(self, db_path: str) -> None:
        self._path = db_path
        self._lock = threading.Lock()
        os.makedirs(os.path.dirname(db_path), exist_ok=True)
        with self._connect() as conn:
            conn.executescript(_SCHEMA)
            # 旧库补列：0.6.0 起记录声道数，-1 表示尚未读取，扫描时会自动补
            columns = {row["name"] for row in conn.execute("PRAGMA table_info(tracks)")}
            if "channels" not in columns:
                conn.execute("ALTER TABLE tracks ADD COLUMN channels INTEGER DEFAULT -1")
            if "match_source" not in columns:
                conn.execute("ALTER TABLE tracks ADD COLUMN match_source TEXT DEFAULT ''")
            if "lyrics_translation" not in columns:
                conn.execute("ALTER TABLE tracks ADD COLUMN lyrics_translation TEXT DEFAULT ''")
            if "title_zh" not in columns:
                conn.execute("ALTER TABLE tracks ADD COLUMN title_zh TEXT DEFAULT ''")

    def _connect(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self._path, timeout=15)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA journal_mode=WAL")
        conn.execute("PRAGMA synchronous=NORMAL")
        return conn

    # ------------------------------------------------------------------ 曲目写入
    def upsert_tracks(self, records: Iterable[Dict[str, Any]]) -> int:
        rows = list(records)
        if not rows:
            return 0
        columns = (
            "id,source,source_id,path,title,title_zh,artist,album,album_artist,album_key,artist_key,"
            "track_no,disc_no,year,genre,duration,bitrate,sample_rate,bit_depth,channels,codec,lossless,"
            "size,mtime,cover_key,has_cover,lyrics,lyrics_translation,match_source,updated_at"
        )
        placeholders = ",".join(["?"] * len(columns.split(",")))
        sql = f"INSERT OR REPLACE INTO tracks ({columns}) VALUES ({placeholders})"
        with self._lock, self._connect() as conn:
            conn.executemany(sql, [tuple(row.get(name) for name in columns.split(",")) for row in rows])
        return len(rows)

    def delete_tracks_except(self, source: str, keep_ids: Iterable[str]) -> int:
        keep = set(keep_ids)
        with self._connect() as conn:
            existing = [row["id"] for row in conn.execute("SELECT id FROM tracks WHERE source=?", (source,))]
        stale = [track_id for track_id in existing if track_id not in keep]
        if not stale:
            return 0
        with self._lock, self._connect() as conn:
            conn.executemany("DELETE FROM tracks WHERE id=?", [(track_id,) for track_id in stale])
        return len(stale)

    def get_track(self, track_id: str) -> Optional[Dict[str, Any]]:
        with self._connect() as conn:
            row = conn.execute("SELECT * FROM tracks WHERE id=?", (track_id,)).fetchone()
        return dict(row) if row else None

    def update_track_meta(
        self,
        track_id: str,
        title: str,
        artist: str,
        album: str,
        album_artist: str,
        album_key: str,
        artist_key: str,
        cover_key: str,
        title_zh: str = "",
    ) -> None:
        """
        手动匹配后更新曲目展示信息（不写回音频文件标签）。
        """
        with self._lock, self._connect() as conn:
            conn.execute(
                """
                UPDATE tracks SET title=?, title_zh=?, artist=?, album=?, album_artist=?, album_key=?,
                       artist_key=?, cover_key=?, has_cover=? WHERE id=?
                """,
                (
                    title, title_zh, artist, album, album_artist, album_key, artist_key,
                    cover_key, 1 if cover_key else 0, track_id,
                ),
            )

    def set_track_lyrics(self, track_id: str, text: str, translated: str = "") -> None:
        """匹配后把新歌词与翻译写入曲目记录，优先于文件内嵌歌词展示。"""
        with self._lock, self._connect() as conn:
            conn.execute(
                "UPDATE tracks SET lyrics=?, lyrics_translation=? WHERE id=?",
                (text or "", translated or "", track_id),
            )

    def set_track_match_source(self, track_id: str, source: str) -> None:
        """记录手动匹配来源（netease / qq / itunes）。"""
        with self._lock, self._connect() as conn:
            conn.execute("UPDATE tracks SET match_source=? WHERE id=?", (source or "", track_id))

    def update_track_file_state(self, track_id: str, mtime: float, size: int) -> None:
        """写回标签后同步文件状态，避免下次扫描重复解析。"""
        with self._lock, self._connect() as conn:
            conn.execute("UPDATE tracks SET mtime=?, size=? WHERE id=?", (mtime, size, track_id))

    def reset_all(self) -> None:
        """
        清空曲目、专辑与在线缓存，保留签名密钥等 KV。
        """
        with self._lock, self._connect() as conn:
            conn.execute("DELETE FROM tracks")
            conn.execute("DELETE FROM albums")
            conn.execute("DELETE FROM online_cache")

    def reset_local(self) -> None:
        """
        清空本地曲目与专辑聚合，用于归组/封面规则升级后的重建。
        """
        with self._lock, self._connect() as conn:
            conn.execute("DELETE FROM tracks WHERE source='local'")
            conn.execute("DELETE FROM albums")

    def purge_non_local(self) -> int:
        """删除所有非本地曲目与 Emby 封面缓存（0.5.0 起只支持本地音乐）。"""
        with self._lock, self._connect() as conn:
            conn.execute("DELETE FROM online_cache WHERE kind='emby_cover' OR key LIKE 'embycover:%'")
            cursor = conn.execute("DELETE FROM tracks WHERE source!='local'")
            return int(cursor.rowcount or 0)

    def local_track_count(self) -> int:
        with self._connect() as conn:
            row = conn.execute("SELECT COUNT(*) AS c FROM tracks WHERE source='local'").fetchone()
        return int(row["c"] if row else 0)

    def local_tracks_page(self, offset: int = 0, limit: int = 300) -> List[Dict[str, Any]]:
        """按文件路径顺序分页读取本地曲目。"""
        with self._connect() as conn:
            rows = conn.execute(
                "SELECT * FROM tracks WHERE source='local' ORDER BY path COLLATE NOCASE LIMIT ? OFFSET ?",
                (max(1, min(int(limit), 1000)), max(0, int(offset))),
            ).fetchall()
        return [dict(row) for row in rows]

    def folder_listing(self, directory: str) -> tuple:
        """
        列出目录下直接曲目，并统计每个子目录的递归曲目数。

        :return: (子目录名到曲目数的映射, 当前目录直接曲目列表)
        """
        base = os.path.abspath(directory)
        prefix = base.rstrip(os.sep) + os.sep
        counts: Dict[str, int] = {}
        direct: List[Dict[str, Any]] = []
        with self._connect() as conn:
            rows = conn.execute("SELECT * FROM tracks WHERE source='local'").fetchall()
        for row in rows:
            path = os.path.abspath(str(row["path"] or ""))
            if not path.startswith(prefix):
                continue
            parts = path[len(prefix):].split(os.sep)
            if len(parts) == 1:
                direct.append(dict(row))
            else:
                counts[parts[0]] = counts.get(parts[0], 0) + 1
        return counts, direct

    def local_index(self) -> Dict[str, Dict[str, Any]]:
        """
        返回本地曲目的 path 索引，供增量扫描比对。
        """
        with self._connect() as conn:
            rows = conn.execute(
                "SELECT id,path,mtime,size,album_key,cover_key,title_zh,lyrics,lyrics_translation,channels,match_source FROM tracks WHERE source='local'"
            ).fetchall()
        return {row["path"]: dict(row) for row in rows}

    # ------------------------------------------------------------------ 专辑聚合
    def rebuild_albums(self) -> None:
        """
        按曲目重新聚合专辑，保留已抓取的封面与背景。
        """
        now = time.time()
        with self._lock, self._connect() as conn:
            rows = conn.execute(
                """
                SELECT album_key, album, album_artist, artist_key, year, cover_key, source, duration
                FROM tracks WHERE album_key IS NOT NULL AND album_key != ''
                ORDER BY album_key, disc_no, track_no, title COLLATE NOCASE
                """
            ).fetchall()
            albums: Dict[str, Dict[str, Any]] = {}
            for row in rows:
                key = row["album_key"]
                item = albums.get(key)
                if item is None:
                    item = {
                        "title": row["album"],
                        "album_artist": row["album_artist"],
                        "artist_key": row["artist_key"],
                        "year": row["year"] or 0,
                        "cover_key": row["cover_key"] or "",
                        "source": row["source"],
                        "track_count": 0,
                        "duration": 0.0,
                        "album_artists": set(),
                    }
                    albums[key] = item
                item["album_artists"].add(str(row["album_artist"] or "").strip())
                item["track_count"] += 1
                item["duration"] += float(row["duration"] or 0)
                # 用第一首带封面的曲目，避免 MAX 取到不相干的图
                if not item["cover_key"] and row["cover_key"]:
                    item["cover_key"] = row["cover_key"]
                if not item["year"] and row["year"]:
                    item["year"] = row["year"]
            for key, item in albums.items():
                album_artist = item["album_artist"]
                if key.startswith(("dir|", "album|")):
                    names = {name for name in item["album_artists"] if name}
                    if len(names) > 1:
                        album_artist = "群星"
                    elif names:
                        album_artist = next(iter(names))
                conn.execute(
                    """
                    INSERT INTO albums (album_key,title,album_artist,artist_key,year,cover_key,source,track_count,duration,updated_at)
                    VALUES (?,?,?,?,?,?,?,?,?,?)
                    ON CONFLICT(album_key) DO UPDATE SET
                        title=excluded.title, album_artist=excluded.album_artist, artist_key=excluded.artist_key,
                        year=excluded.year, track_count=excluded.track_count, duration=excluded.duration,
                        updated_at=excluded.updated_at,
                        cover_key=CASE WHEN albums.cover_key IS NULL OR albums.cover_key=''
                                       THEN excluded.cover_key ELSE albums.cover_key END,
                        backdrop_key=albums.backdrop_key
                    """,
                    (
                        key, item["title"], album_artist, item["artist_key"],
                        item["year"], item["cover_key"], item["source"], item["track_count"],
                        item["duration"], now,
                    ),
                )
            # 清理不再有曲目的专辑
            conn.execute("DELETE FROM albums WHERE album_key NOT IN (SELECT album_key FROM tracks)")

    def list_albums(self, query: str = "", source: str = "all", offset: int = 0, limit: int = 60) -> Dict[str, Any]:
        where: List[str] = []
        args: List[Any] = []
        if query:
            where.append("(LOWER(a.title) LIKE ? OR LOWER(a.album_artist) LIKE ?)")
            like = f"%{query.lower()}%"
            args.extend([like, like])
        if source == "local":
            where.append(
                "EXISTS (SELECT 1 FROM tracks t WHERE t.album_key=a.album_key AND t.source=?)"
            )
            args.append(source)
        clause = (" WHERE " + " AND ".join(where)) if where else ""
        with self._connect() as conn:
            total = conn.execute(f"SELECT COUNT(*) AS c FROM albums a{clause}", args).fetchone()["c"]
            rows = conn.execute(
                f"SELECT a.*, (SELECT GROUP_CONCAT(DISTINCT t.source) FROM tracks t WHERE t.album_key=a.album_key) AS sources "
                f"FROM albums a{clause} ORDER BY a.updated_at DESC, a.title COLLATE NOCASE LIMIT ? OFFSET ?",
                (*args, max(1, min(limit, 200)), max(0, offset)),
            ).fetchall()
        return {"total": total, "items": [dict(row) for row in rows]}

    def get_album(self, album_key: str) -> Optional[Dict[str, Any]]:
        with self._connect() as conn:
            row = conn.execute("SELECT * FROM albums WHERE album_key=?", (album_key,)).fetchone()
            if not row:
                return None
            album = dict(row)
            tracks = conn.execute(
                "SELECT * FROM tracks WHERE album_key=? ORDER BY disc_no, track_no, title COLLATE NOCASE",
                (album_key,),
            ).fetchall()
            album["tracks"] = [dict(track) for track in tracks]
        return album

    def list_artists(self, limit: int = 100) -> List[Dict[str, Any]]:
        with self._connect() as conn:
            rows = conn.execute(
                """
                SELECT artist_key, MAX(artist) AS name, COUNT(DISTINCT album_key) AS album_count,
                       COUNT(*) AS track_count, MAX(cover_key) AS cover_key,
                       COALESCE(
                           MIN(CASE WHEN cover_key IS NOT NULL AND cover_key != '' THEN album_key END),
                           MIN(album_key)
                       ) AS album_key
                FROM tracks WHERE artist_key IS NOT NULL AND artist_key != ''
                GROUP BY artist_key ORDER BY track_count DESC LIMIT ?
                """,
                (max(1, min(limit, 500)),),
            ).fetchall()
        return [dict(row) for row in rows]

    def search(self, query: str, limit: int = 40) -> List[Dict[str, Any]]:
        if not query:
            return []
        like = f"%{query.lower()}%"
        with self._connect() as conn:
            rows = conn.execute(
                """
                SELECT * FROM tracks
                WHERE LOWER(title) LIKE ? OR LOWER(artist) LIKE ? OR LOWER(album) LIKE ?
                ORDER BY title COLLATE NOCASE LIMIT ?
                """,
                (like, like, like, max(1, min(limit, 100))),
            ).fetchall()
        return [dict(row) for row in rows]

    def update_album_art(self, album_key: str, cover_key: Optional[str] = None, backdrop_key: Optional[str] = None) -> None:
        sets: List[str] = []
        args: List[Any] = []
        if cover_key:
            sets.append("cover_key=?")
            args.append(cover_key)
        if backdrop_key:
            sets.append("backdrop_key=?")
            args.append(backdrop_key)
        if not sets:
            return
        args.append(album_key)
        with self._lock, self._connect() as conn:
            conn.execute(f"UPDATE albums SET {','.join(sets)} WHERE album_key=?", args)

    def set_track_cover(self, track_id: str, cover_key: str) -> None:
        with self._lock, self._connect() as conn:
            conn.execute("UPDATE tracks SET cover_key=?, has_cover=1 WHERE id=?", (cover_key, track_id))

    # ------------------------------------------------------------------ 在线缓存
    def cache_get(self, key: str, max_age: float = 30 * 86400) -> Optional[Any]:
        with self._connect() as conn:
            row = conn.execute("SELECT value, updated_at FROM online_cache WHERE key=?", (key,)).fetchone()
        if not row:
            return None
        if time.time() - float(row["updated_at"] or 0) > max_age:
            return None
        try:
            return json.loads(row["value"])
        except (TypeError, ValueError):
            return None

    def cache_set(self, key: str, kind: str, value: Any) -> None:
        with self._lock, self._connect() as conn:
            conn.execute(
                "INSERT OR REPLACE INTO online_cache (key,kind,value,updated_at) VALUES (?,?,?,?)",
                (key, kind, json.dumps(value, ensure_ascii=False), time.time()),
            )

    def cache_delete(self, key: str) -> None:
        with self._lock, self._connect() as conn:
            conn.execute("DELETE FROM online_cache WHERE key=?", (key,))

    # ------------------------------------------------------------------ KV / 统计
    def get_kv(self, key: str, default: Any = None) -> Any:
        with self._connect() as conn:
            row = conn.execute("SELECT value FROM kv WHERE key=?", (key,)).fetchone()
        if not row:
            return default
        try:
            return json.loads(row["value"])
        except (TypeError, ValueError):
            return default

    def set_kv(self, key: str, value: Any) -> None:
        with self._lock, self._connect() as conn:
            conn.execute(
                "INSERT OR REPLACE INTO kv (key,value) VALUES (?,?)",
                (key, json.dumps(value, ensure_ascii=False)),
            )

    def stats(self) -> Dict[str, Any]:
        with self._connect() as conn:
            tracks = conn.execute("SELECT COUNT(*) AS c FROM tracks").fetchone()["c"]
            albums = conn.execute("SELECT COUNT(*) AS c FROM albums").fetchone()["c"]
            artists = conn.execute("SELECT COUNT(DISTINCT artist_key) AS c FROM tracks WHERE artist_key!=''").fetchone()["c"]
            duration = conn.execute("SELECT COALESCE(SUM(duration),0) AS c FROM tracks").fetchone()["c"]
            by_source = {
                row["source"]: row["c"]
                for row in conn.execute("SELECT source, COUNT(*) AS c FROM tracks GROUP BY source")
            }
        return {
            "tracks": tracks,
            "albums": albums,
            "artists": artists,
            "duration": duration,
            "by_source": by_source,
        }
