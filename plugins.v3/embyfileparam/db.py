r"""
db.py - Emby 文件参数提取 独立数据库层

独立 SQLite 文件 data.db，位于宿主 settings.CONFIG_PATH/plugins/embyfileparam
（与 embypeoplelocalize 同款：原生 sqlite3 + RLock + WAL，绝不触碰 MP 主库）。

多 Emby 服务器支持：所有业务表主键含 server_id（行级分离），
server_id 使用运行时真实 GUID（get_server_id 探测），配置侧以
「名_主机_端口」skey 为另一命名空间路由。

表：
- items          媒体条目（Movie/Series/Season/Episode 共存），行级技术参数冗余
- media_streams  音视频/字幕流明细（视频、音频、字幕多元流）
- media_sources  媒体源（可能多版本/多文件）
- sync_state     同步水位（server_id:kind 键：full=全量时间戳, watermark=MinDateLastSaved,
                  id_diff=全量 id 快照兜底）
"""
import json
import os
import sqlite3
import threading
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List, Optional

from app.sdk.logging import logger


def _now() -> str:
    return datetime.now().strftime("%Y-%m-%d %H:%M:%S")


def _data_dir() -> Path:
    """插件数据目录：宿主 settings.CONFIG_PATH/plugins/embyfileparam"""
    try:
        from app.sdk.config import settings
        cfg = getattr(settings, "CONFIG_PATH", None)
        if cfg is not None:
            return Path(str(cfg)) / "plugins" / "embyfileparam"
    except Exception:
        pass
    return Path("config") / "plugins" / "embyfileparam"


def db_path() -> str:
    return str(_data_dir() / "data.db")


_SCHEMA = """
CREATE TABLE IF NOT EXISTS items (
    server_id   TEXT NOT NULL,
    item_id     TEXT NOT NULL,
    type        TEXT NOT NULL DEFAULT '',
    title       TEXT DEFAULT '',
    year        INTEGER DEFAULT 0,
    series_id   TEXT DEFAULT '',
    season_id   TEXT DEFAULT '',
    season_no   INTEGER,
    episode_no  INTEGER,
    library_name TEXT DEFAULT '',
    path        TEXT DEFAULT '',
    container   TEXT DEFAULT '',
    size        INTEGER DEFAULT 0,
    runtime_sec INTEGER DEFAULT 0,
    date_created TEXT DEFAULT '',
    provider_ids TEXT DEFAULT '',
    -- 行级技术参数冗余（整剧/电影条目均可直接读）
    v_codec     TEXT DEFAULT '',
    v_profile   TEXT DEFAULT '',
    v_level     TEXT DEFAULT '',
    v_width     INTEGER DEFAULT 0,
    v_height    INTEGER DEFAULT 0,
    v_res_class TEXT DEFAULT '',
    v_fps       REAL DEFAULT 0,
    v_bitdepth  INTEGER DEFAULT 0,
    v_pixfmt    TEXT DEFAULT '',
    v_hdr       TEXT DEFAULT '',
    v_color_primaries TEXT DEFAULT '',
    v_color_transfer TEXT DEFAULT '',
    v_color_space TEXT DEFAULT '',
    v_interlaced INTEGER DEFAULT 0,
    v_ref_frames INTEGER DEFAULT 0,
    avg_bitrate INTEGER DEFAULT 0,
    release_date TEXT DEFAULT '',      -- TMDb 最后发布日期（电影=上映，剧集=最后一集）
    release_status TEXT DEFAULT '',    -- TMDb 状态（Ended/Canceled/Returning Series…）
    has_51      INTEGER DEFAULT 0,
    has_atmos   INTEGER DEFAULT 0,
    has_zh_sub  INTEGER DEFAULT 0,
    has_zh_audio INTEGER DEFAULT 0,
    probe_state TEXT DEFAULT '',   -- '' 未探测 / pending / done / failed
    updated_at  TEXT DEFAULT '',
    PRIMARY KEY (server_id, item_id)
);
CREATE INDEX IF NOT EXISTS idx_items_series ON items (server_id, series_id);
CREATE INDEX IF NOT EXISTS idx_items_type  ON items (server_id, type);
CREATE INDEX IF NOT EXISTS idx_items_res   ON items (server_id, v_res_class);
CREATE INDEX IF NOT EXISTS idx_items_probe ON items (server_id, probe_state);

CREATE TABLE IF NOT EXISTS media_streams (
    server_id   TEXT NOT NULL,
    item_id     TEXT NOT NULL,
    src_idx     INTEGER NOT NULL DEFAULT 0,
    stream_idx  INTEGER NOT NULL DEFAULT 0,
    stype       TEXT DEFAULT '',      -- Video / Audio / Subtitle
    codec       TEXT DEFAULT '',
    profile     TEXT DEFAULT '',
    language    TEXT DEFAULT '',
    title       TEXT DEFAULT '',
    channels    INTEGER DEFAULT 0,
    layout      TEXT DEFAULT '',
    sample_rate INTEGER DEFAULT 0,
    bitrate     INTEGER DEFAULT 0,
    bitdepth    INTEGER DEFAULT 0,
    is_default  INTEGER DEFAULT 0,
    is_external INTEGER DEFAULT 0,
    is_text     INTEGER DEFAULT 0,
    is_forced   INTEGER DEFAULT 0,      -- 字幕：强制
    is_hearing_impaired INTEGER DEFAULT 0,  -- 字幕：听力障碍
    level       INTEGER DEFAULT 0,
    width       INTEGER DEFAULT 0,
    height      INTEGER DEFAULT 0,
    aspect_ratio TEXT DEFAULT '',
    interlaced  INTEGER DEFAULT 0,
    color_primaries TEXT DEFAULT '',
    color_space TEXT DEFAULT '',
    color_transfer TEXT DEFAULT '',
    ref_frames  INTEGER DEFAULT 0,
    pix_fmt     TEXT DEFAULT '',
    PRIMARY KEY (server_id, item_id, src_idx, stream_idx)
);
CREATE INDEX IF NOT EXISTS idx_streams_item ON media_streams (server_id, item_id);

CREATE TABLE IF NOT EXISTS media_sources (
    server_id   TEXT NOT NULL,
    item_id     TEXT NOT NULL,
    src_idx     INTEGER NOT NULL DEFAULT 0,
    source_id   TEXT DEFAULT '',
    path        TEXT DEFAULT '',
    container   TEXT DEFAULT '',
    size        INTEGER DEFAULT 0,
    name        TEXT DEFAULT '',
    PRIMARY KEY (server_id, item_id, src_idx)
);

CREATE TABLE IF NOT EXISTS sync_state (
    server_id   TEXT NOT NULL,
    kind        TEXT NOT NULL,       -- full / watermark / id_diff
    watermark   TEXT DEFAULT '',
    full_ids    TEXT DEFAULT '',     -- JSON 列表（id diff 兜底）
    updated_at  TEXT DEFAULT '',
    PRIMARY KEY (server_id, kind)
);

CREATE TABLE IF NOT EXISTS wash_subscriptions (
    server_id   TEXT NOT NULL,
    item_id     TEXT NOT NULL,
    title       TEXT DEFAULT '',
    type        TEXT DEFAULT '',
    season      INTEGER NOT NULL DEFAULT 0,
    episodes    TEXT DEFAULT '[]',    -- JSON 集号列表
    status      TEXT DEFAULT 'subscribed',
    subscribe_id TEXT DEFAULT '',
    updated_at  TEXT DEFAULT '',
    PRIMARY KEY (server_id, item_id, season)
);
"""


class MediaDb:
    """独立 SQLite 访问层（线程安全：全局锁 + WAL）。"""

    def __init__(self) -> None:
        self._lock = threading.RLock()
        self._path = db_path()
        self._conn: Optional[sqlite3.Connection] = None
        try:
            self._conn = self._connect()
        except Exception as e:
            logger.warning(f"初始化数据库失败: {e}")

    # ---------------- 连接 ----------------
    def _connect(self) -> sqlite3.Connection:
        path = self._path
        Path(path).parent.mkdir(parents=True, exist_ok=True)
        conn = sqlite3.connect(path, timeout=30, check_same_thread=False)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA journal_mode=WAL")
        conn.execute("PRAGMA synchronous=NORMAL")
        conn.execute("PRAGMA busy_timeout=30000")
        return conn

    @property
    def conn(self) -> sqlite3.Connection:
        if self._conn is None:
            self._conn = self._connect()
        return self._conn

    def _exec(self, sql: str, params: tuple = ()) -> sqlite3.Cursor:
        with self._lock:
            cur = self.conn.execute(sql, params)
            self.conn.commit()
            return cur

    def _fetchall(self, sql: str, params: tuple = ()) -> List[sqlite3.Row]:
        with self._lock:
            return self.conn.execute(sql, params).fetchall()

    def _fetchone(self, sql: str, params: tuple = ()) -> Optional[sqlite3.Row]:
        rows = self._fetchall(sql, params)
        return rows[0] if rows else None

    def ensure_table(self) -> None:
        try:
            # executescript：_SCHEMA 含 4 条 DDL，execute 只允许单语句
            with self._lock:
                self.conn.executescript(_SCHEMA)
                # 迁移：items 补 library_name（分库分组展示用），幂等
                cols = {r["name"] for r in self.conn.execute("PRAGMA table_info(items)").fetchall()}
                if "library_name" not in cols:
                    self.conn.execute("ALTER TABLE items ADD COLUMN library_name TEXT DEFAULT ''")
                # 迁移：items 补洗版等待字段（TMDb 最后发布日期 / 完结状态），幂等
                for _c, _ddl in {
                    "v_color_primaries": "TEXT DEFAULT ''",
                    "v_color_transfer": "TEXT DEFAULT ''",
                    "v_color_space": "TEXT DEFAULT ''",
                    "v_interlaced": "INTEGER DEFAULT 0",
                    "v_ref_frames": "INTEGER DEFAULT 0",
                    "year": "INTEGER DEFAULT 0",
                    "release_date": "TEXT DEFAULT ''",
                    "release_status": "TEXT DEFAULT ''",
                }.items():
                    if _c not in cols:
                        self.conn.execute(f"ALTER TABLE items ADD COLUMN {_c} {_ddl}")
                # 迁移：wash_subscriptions 补 MP 订阅编号（删除订阅用），幂等
                try:
                    wcols = {r["name"] for r in self.conn.execute("PRAGMA table_info(wash_subscriptions)").fetchall()}
                    if "subscribe_id" not in wcols:
                        self.conn.execute("ALTER TABLE wash_subscriptions ADD COLUMN subscribe_id TEXT DEFAULT ''")
                except Exception:
                    pass
                # 迁移：media_streams 补视频深字段（电影视频明细卡），幂等
                scols = {r["name"] for r in self.conn.execute("PRAGMA table_info(media_streams)").fetchall()}
                for _c, _ddl in {
                    "level": "INTEGER DEFAULT 0",
                    "width": "INTEGER DEFAULT 0",
                    "height": "INTEGER DEFAULT 0",
                    "aspect_ratio": "TEXT DEFAULT ''",
                    "interlaced": "INTEGER DEFAULT 0",
                    "color_primaries": "TEXT DEFAULT ''",
                    "color_space": "TEXT DEFAULT ''",
                    "color_transfer": "TEXT DEFAULT ''",
                    "ref_frames": "INTEGER DEFAULT 0",
                    "pix_fmt": "TEXT DEFAULT ''",
                    "is_forced": "INTEGER DEFAULT 0",
                    "is_hearing_impaired": "INTEGER DEFAULT 0",
                }.items():
                    if _c not in scols:
                        self.conn.execute(f"ALTER TABLE media_streams ADD COLUMN {_c} {_ddl}")
                self.conn.commit()
            logger.info("embyfileparam 数据表已就绪")
        except Exception as e:
            logger.error(f"建表失败: {e}")

    def shrink(self) -> None:
        """压缩占用：先 WAL 截断检查点（把 -wal 内容并回主库并清空），再 VACUUM
        回收删除后残留的空闲页，把 data.db 体积真正压下来。"""
        with self._lock:
            try:
                self.conn.execute("PRAGMA wal_checkpoint(TRUNCATE)")
            except Exception as e:
                logger.warning(f"[db] wal_checkpoint 失败: {e}")
            try:
                self.conn.execute("VACUUM")
            except Exception as e:
                logger.warning(f"[db] VACUUM 失败: {e}")

    # ---------------- items 写入 ----------------
    def upsert_item(self, row: dict) -> None:
        """单条 upsert。row 需含 server_id/item_id/type/title 等。"""
        cols = list(row.keys())
        sql = (
            f"INSERT INTO items ({', '.join(cols)}) VALUES ({', '.join('?' * len(cols))}) "
            f"ON CONFLICT(server_id, item_id) DO UPDATE SET "
            f"{', '.join(f'{c}=excluded.{c}' for c in cols if c not in ('server_id', 'item_id'))}"
        )
        self._exec(sql, tuple(row[c] for c in cols))

    def upsert_items(self, rows: List[dict]) -> int:
        """批量 upsert（单事务）。"""
        if not rows:
            return 0
        cols = list(rows[0].keys())
        sql = (
            f"INSERT INTO items ({', '.join(cols)}) VALUES ({', '.join('?' * len(cols))}) "
            f"ON CONFLICT(server_id, item_id) DO UPDATE SET "
            f"{', '.join(f'{c}=excluded.{c}' for c in cols if c not in ('server_id', 'item_id'))}"
        )
        data = [tuple(r[c] for c in cols) for r in rows]
        with self._lock:
            self.conn.executemany(sql, data)
            self.conn.commit()
        return len(rows)

    # ---------------- 洗版订阅记录 ----------------
    def record_subscription(self, server_id: str, item_id: str, title: str, it_type: str,
                            season: int = 0, episodes: Optional[List[int]] = None,
                            status: str = "subscribed", subscribe_id: str = "") -> None:
        """记录已添加的洗版订阅（按季一条；电影 season=0）。"""
        self._exec(
            "INSERT INTO wash_subscriptions "
            "(server_id,item_id,title,type,season,episodes,status,subscribe_id,updated_at) "
            "VALUES (?,?,?,?,?,?,?,?,?) "
            "ON CONFLICT(server_id,item_id,season) DO UPDATE SET "
            "title=excluded.title,type=excluded.type,episodes=excluded.episodes,"
            "status=excluded.status,subscribe_id=excluded.subscribe_id,updated_at=excluded.updated_at",
            (server_id, item_id, title or "", it_type or "", int(season or 0),
             json.dumps(sorted(set(int(x) for x in (episodes or []))), ensure_ascii=False),
             status or "subscribed", str(subscribe_id or ""), _now()),
        )

    def list_subscriptions(self, server_id: Optional[str] = None) -> List[dict]:
        if server_id:
            rows = self._fetchall(
                "SELECT * FROM wash_subscriptions WHERE server_id=? ORDER BY updated_at DESC",
                (server_id,),
            )
        else:
            rows = self._fetchall(
                "SELECT * FROM wash_subscriptions ORDER BY updated_at DESC"
            )
        out: List[dict] = []
        for r in rows:
            d = dict(r)
            try:
                d["episodes"] = json.loads(d.get("episodes") or "[]")
            except Exception:
                d["episodes"] = []
            out.append(d)
        return out

    def delete_subscription(self, server_id: str, item_id: str, season: int = 0) -> None:
        self._exec(
            "DELETE FROM wash_subscriptions WHERE server_id=? AND item_id=? AND season=?",
            (server_id, item_id, int(season or 0)),
        )

    def clear_subscriptions(self, server_id: Optional[str] = None) -> None:
        if server_id:
            self._exec("DELETE FROM wash_subscriptions WHERE server_id=?", (server_id,))
        else:
            self._exec("DELETE FROM wash_subscriptions")

    # ---------------- streams / sources 写入 ----------------
    def replace_streams(self, server_id: str, item_id: str, streams: List[dict]) -> None:
        """先删后插 item 的全部流明细（多源合并时 src_idx 区分）。"""
        with self._lock:
            self.conn.execute(
                "DELETE FROM media_streams WHERE server_id=? AND item_id=?",
                (server_id, item_id),
            )
            if streams:
                cols = list(streams[0].keys())
                sql = (
                    f"INSERT INTO media_streams ({', '.join(cols)}) "
                    f"VALUES ({', '.join('?' * len(cols))})"
                )
                self.conn.executemany(sql, [tuple(s[c] for c in cols) for s in streams])
            self.conn.commit()

    def replace_sources(self, server_id: str, item_id: str, sources: List[dict]) -> None:
        with self._lock:
            self.conn.execute(
                "DELETE FROM media_sources WHERE server_id=? AND item_id=?",
                (server_id, item_id),
            )
            if sources:
                cols = list(sources[0].keys())
                sql = (
                    f"INSERT INTO media_sources ({', '.join(cols)}) "
                    f"VALUES ({', '.join('?' * len(cols))})"
                )
                self.conn.executemany(sql, [tuple(s[c] for c in cols) for s in sources])
            self.conn.commit()

    # ---------------- items 查询 ----------------
    def get_item(self, server_id: str, item_id: str) -> Optional[dict]:
        row = self._fetchone(
            "SELECT * FROM items WHERE server_id=? AND item_id=?",
            (server_id, item_id),
        )
        return dict(row) if row else None

    def update_release_info(self, server_id: str, item_id: str, release_date: str, release_status: str = "") -> None:
        """回写 TMDb 识别到的最后发布日期 / 完结状态（洗版等待模块用）。"""
        with self._lock:
            self.conn.execute(
                "UPDATE items SET release_date=?, release_status=? WHERE server_id=? AND item_id=?",
                (release_date, release_status, server_id, item_id),
            )
            self.conn.commit()

    def list_items(
        self,
        server_id: str = "",
        type_: str = "",
        series_id: str = "",
        res: str = "",
        keyword: str = "",
        page: int = 1,
        size: int = 50,
    ) -> Dict[str, Any]:
        """媒体库列表（分页 + 可选筛选）。"""
        where, params = [], []
        if server_id:
            where.append("server_id=?")
            params.append(server_id)
        # 类型筛选：空默认只看 Movie|Series（媒体库顶层），传 series_id 时聚焦该剧单集
        ts = [t.strip() for t in (type_ or "").split(",") if t.strip()]
        if series_id:
            ts = ["Episode"]
        if not ts:
            ts = ["Movie", "Series"]
        if len(ts) == 1:
            where.append("type=?")
            params.append(ts[0])
        else:
            where.append("type IN (%s)" % ",".join("?" * len(ts)))
            params += ts
        if res:
            where.append("v_res_class=?")
            params.append(res)
        if keyword:
            where.append("(title LIKE ? OR path LIKE ?)")
            params += [f"%{keyword}%", f"%{keyword}%"]
        wsql = (" WHERE " + " AND ".join(where)) if where else ""
        total = self._fetchone(
            f"SELECT COUNT(*) AS c FROM items{wsql}", tuple(params)
        )["c"]
        rows = self._fetchall(
            f"SELECT * FROM items{wsql} ORDER BY v_res_class DESC, title LIMIT ? OFFSET ?",
            tuple(params) + (size, (page - 1) * size),
        )
        return {"total": total, "items": [dict(r) for r in rows]}

    def list_series_episodes(self, server_id: str, series_id: str) -> List[dict]:
        rows = self._fetchall(
            "SELECT * FROM items WHERE server_id=? AND series_id=? AND type='Episode' "
            "ORDER BY season_no, episode_no",
            (server_id, series_id),
        )
        return [dict(r) for r in rows]

    def count_by_type(self, server_id: str) -> Dict[str, int]:
        rows = self._fetchall(
            "SELECT type, COUNT(*) AS c FROM items WHERE server_id=? GROUP BY type",
            (server_id,),
        )
        return {r["type"]: r["c"] for r in rows}

    # ---------------- 流 / 源查询 ----------------
    def get_streams(self, server_id: str, item_id: str) -> List[dict]:
        rows = self._fetchall(
            "SELECT * FROM media_streams WHERE server_id=? AND item_id=? ORDER BY src_idx, stream_idx",
            (server_id, item_id),
        )
        return [dict(r) for r in rows]

    def get_sources(self, server_id: str, item_id: str) -> List[dict]:
        rows = self._fetchall(
            "SELECT * FROM media_sources WHERE server_id=? AND item_id=? ORDER BY src_idx",
            (server_id, item_id),
        )
        return [dict(r) for r in rows]

    def list_streams_short(self, server_id: str, item_ids: List[str],
                           stypes: tuple = ("Audio",)) -> Dict[str, List[dict]]:
        """批量取条目指定类型流摘要（逐集音轨/字幕标注/电影明细卡片用）。
        stypes：("Audio",) / ("Subtitle",) 等；返回 {item_id: [{src_idx, codec, channels,
        language, title, layout, sample_rate, bitdepth, is_default, is_external, profile,
        level, width, height, hdr_row}]}。hdr_row 仅对视频流由色彩字段重算（SDR 兜底）。"""
        out: Dict[str, List[dict]] = {}
        if not item_ids:
            return out
        marks = ",".join("?" * len(item_ids))
        marks_s = ",".join("?" * len(stypes))
        rows = self._fetchall(
            "SELECT item_id, src_idx, stype, codec, channels, language, title, layout, "
            "sample_rate, bitrate, bitdepth, is_default, is_external, is_text, "
            "is_forced, is_hearing_impaired, profile, "
            "level, width, height, aspect_ratio, interlaced, color_primaries, "
            "color_space, color_transfer, ref_frames, pix_fmt "
            "FROM media_streams "
            f"WHERE server_id=? AND stype IN ({marks_s}) AND item_id IN ({marks}) "
            "ORDER BY src_idx, stream_idx",
            (server_id,) + tuple(stypes) + tuple(str(x) for x in item_ids),
        )
        for r in rows:
            depth = int(r["bitdepth"] or 0)
            hdr = "SDR"
            if depth >= 10:
                _tf = str(r["color_transfer"] or "").lower()
                if "2084" in _tf or "smpte2084" in _tf:
                    hdr = "HDR10"
                elif "arib-std-b67" in _tf:
                    hdr = "HLG"
            out.setdefault(r["item_id"], []).append({
                "src_idx": int(r["src_idx"] or 0),
                "stype": r["stype"] or "",
                "codec": r["codec"] or "",
                "channels": int(r["channels"] or 0),
                "language": r["language"] or "",
                "title": r["title"] or "",
                "layout": r["layout"] or "",
                "sample_rate": int(r["sample_rate"] or 0),
                "bitrate": int(r["bitrate"] or 0),
                "bitdepth": int(r["bitdepth"] or 0),
                "is_default": int(r["is_default"] or 0),
                "is_external": int(r["is_external"] or 0),
                "is_text": int(r["is_text"] or 0),
                "is_forced": int(r["is_forced"] or 0),
                "is_hearing_impaired": int(r["is_hearing_impaired"] or 0),
                "profile": r["profile"] or "",
                "level": int(r["level"] or 0),
                "width": int(r["width"] or 0),
                "height": int(r["height"] or 0),
                "aspect_ratio": r["aspect_ratio"] or "",
                "interlaced": int(r["interlaced"] or 0),
                "color_primaries": r["color_primaries"] or "",
                "color_space": r["color_space"] or "",
                "color_transfer": r["color_transfer"] or "",
                "ref_frames": int(r["ref_frames"] or 0),
                "pix_fmt": r["pix_fmt"] or "",
                "hdr_row": hdr,
            })
        return out

    def list_sources(self, server_id: str, item_ids: List[str]) -> Dict[str, List[dict]]:
        """批量取条目媒体源（多版本切换器用）：{item_id: [{src_idx, name, path, container, size}]}。"""
        out: Dict[str, List[dict]] = {}
        if not item_ids:
            return out
        marks = ",".join("?" * len(item_ids))
        rows = self._fetchall(
            "SELECT item_id, src_idx, source_id, path, container, size, name "
            "FROM media_sources WHERE server_id=? AND item_id IN (" + marks + ") "
            "ORDER BY src_idx",
            (server_id,) + tuple(str(x) for x in item_ids),
        )
        for r in rows:
            out.setdefault(r["item_id"], []).append({
                "src_idx": int(r["src_idx"] or 0),
                "source_id": r["source_id"] or "",
                "path": r["path"] or "",
                "container": r["container"] or "",
                "size": int(r["size"] or 0),
                "name": r["name"] or "",
            })
        return out

    def list_multiversions(self, server_id: str) -> List[dict]:
        """多版本条目：同 (server_id,item_id) 有 2+ 个 MediaSource 的条目。"""
        rows = self._fetchall(
            "SELECT item_id, COUNT(*) AS c FROM media_sources WHERE server_id=? "
            "GROUP BY item_id HAVING c > 1",
            (server_id,),
        )
        out = []
        for r in rows:
            item = self.get_item(server_id, r["item_id"]) or {}
            item["multi_sources"] = self.get_sources(server_id, r["item_id"])
            out.append(item)
        return out

    # ---------------- 统计 ----------------
    def dashboard_stats(self, server_id: str = "") -> Dict[str, Any]:
        where = " WHERE server_id=?" if server_id else ""
        params = (server_id,) if server_id else ()
        stats: Dict[str, Any] = {}
        for key, cond in (
            ("movies", "type='Movie'"),
            ("series", "type='Series'"),
            ("episodes", "type='Episode'"),
        ):
            w = f" WHERE server_id=? AND {cond}" if server_id else f" WHERE {cond}"
            p = params if server_id else ()
            s = self._fetchone(f"SELECT COUNT(*) AS c FROM items{w}", p)
            stats[key] = s["c"] if s else 0
        res_rows = self._fetchall(
            f"SELECT v_res_class, COUNT(*) AS c FROM items WHERE server_id=? AND "
            "v_res_class != '' AND type IN ('Movie','Episode') GROUP BY v_res_class",
            (server_id,),
        ) if server_id else self._fetchall(
            "SELECT v_res_class, COUNT(*) AS c FROM items WHERE v_res_class != '' "
            "AND type IN ('Movie','Episode') GROUP BY v_res_class"
        )
        stats["res_dist"] = {r["v_res_class"]: r["c"] for r in res_rows}
        probe = self._fetchone(
            f"SELECT probe_state, COUNT(*) AS c FROM items WHERE server_id=?"
            " GROUP BY probe_state",
            (server_id,),
        ) if server_id else self._fetchone(
            "SELECT probe_state, COUNT(*) AS c FROM items GROUP BY probe_state"
        )
        stats["probe"] = {r["probe_state"]: r["c"] for r in (probe,)} if probe else {}
        return stats

    # ---------------- sync_state ----------------
    def get_watermark(self, server_id: str, kind: str) -> Optional[str]:
        row = self._fetchone(
            "SELECT watermark FROM sync_state WHERE server_id=? AND kind=?",
            (server_id, kind),
        )
        return row["watermark"] if row else None

    def set_watermark(self, server_id: str, kind: str, watermark: str) -> None:
        self._exec(
            "INSERT INTO sync_state (server_id, kind, watermark, updated_at) "
            "VALUES (?, ?, ?, ?) "
            "ON CONFLICT(server_id, kind) DO UPDATE SET watermark=excluded.watermark, "
            "updated_at=excluded.updated_at",
            (server_id, kind, watermark, _now()),
        )

    def get_full_ids(self, server_id: str) -> List[str]:
        row = self._fetchone(
            "SELECT full_ids FROM sync_state WHERE server_id=? AND kind='id_diff'",
            (server_id,),
        )
        if not row or not row["full_ids"]:
            return []
        try:
            return json.loads(row["full_ids"])
        except Exception:
            return []

    def set_full_ids(self, server_id: str, ids: List[str]) -> None:
        self._exec(
            "INSERT INTO sync_state (server_id, kind, full_ids, updated_at) "
            "VALUES (?, 'id_diff', ?, ?) "
            "ON CONFLICT(server_id, kind) DO UPDATE SET full_ids=excluded.full_ids, "
            "updated_at=excluded.updated_at",
            (server_id, json.dumps(ids, ensure_ascii=False), _now()),
        )

    # ---------------- 清理 ----------------
    def purge_server(self, server_id: str) -> int:
        """清空某服务器全部数据（重扫万库前的干净底）。"""
        n = 0
        with self._lock:
            for table in ("media_streams", "media_sources", "items", "sync_state"):
                cur = self.conn.execute(
                    f"DELETE FROM {table} WHERE server_id=?", (server_id,)
                )
                n += cur.rowcount
            self.conn.commit()
        return n

    def purge_all(self) -> int:
        """清空全部服务器数据（设置页/媒体库页「清除数据库」按钮）。"""
        n = 0
        with self._lock:
            for table in ("media_streams", "media_sources", "items", "sync_state"):
                cur = self.conn.execute(f"DELETE FROM {table}")
                n += cur.rowcount
            self.conn.commit()
        return n

    def purge_missing(self, server_id: str, alive_ids: set) -> int:
        """id diff 兜底：删除快照中存在但本次全量未出现的条目（洗版/删除）。"""
        if not alive_ids:
            return 0
        rows = self._fetchall(
            "SELECT item_id FROM items WHERE server_id=?", (server_id,)
        )
        dead = [r["item_id"] for r in rows if r["item_id"] not in alive_ids]
        if not dead:
            return 0
        n = 0
        with self._lock:
            for item_id in dead:
                for table in ("media_streams", "media_sources", "items"):
                    cur = self.conn.execute(
                        f"DELETE FROM {table} WHERE server_id=? AND item_id=?",
                        (server_id, item_id),
                    )
                    n += cur.rowcount
            self.conn.commit()
        return n


_db: Optional[MediaDb] = None
_db_lock = threading.Lock()


def get_db() -> MediaDb:
    """全局单例（模块级惰性）。"""
    global _db
    with _db_lock:
        if _db is None:
            _db = MediaDb()
        return _db