"""
constants.py - Emby 文件参数提取 配置键与默认值常量
"""
from __future__ import annotations

# ────────── 配置键（plugin_config_prefix = "embyfileparam_"）──────────
CFG_ENABLED = "enabled"
CFG_SERVERS = "servers"          # 手工添加的 Emby 服务器列表 [{name,host,api_key,user_id}]（兼容保留）
CFG_SELECTED_LIBRARIES = "selected_libraries"   # {skey: [库Id,...]} 设置页媒体库选择
CFG_RULES = "rules"              # 规则 JSON [{field,op,value,weight,name,enabled}]
CFG_NOTIFY = "notify"                # 通知开关：任务完成/异常推送 MP 通知
CFG_PAGE_SIZE = "page_size"          # 全量扫描分页大小（300~500）
CFG_SCAN_INTERVAL = "scan_interval"  # cron 兜底增量扫描间隔（分钟，0=关闭）
CFG_PROBE_PAGE_SIZE = "probe_page_size"   # 探测（PlaybackInfo）续跑批次大小
CFG_WEBHOOK_DELAY = "webhook_delay"       # Webhook 聚合等待秒数
# 洗版等待（TMDb 识别最后发布日期，自动推迟洗版）
CFG_WASH_WAIT = "wash_wait"               # 开关：bool
CFG_WASH_WAIT_MOVIE_DAYS = "wash_wait_movie_days"   # 电影等待天数
CFG_WASH_WAIT_TV_DAYS = "wash_wait_tv_days"         # 剧集等待天数
# 洗版默认规则组（剧/电影），替换 MP 默认订阅但读取 MP 规则
CFG_WASH_DEFAULT_MOVIE_RULE = "wash_default_movie_rule"   # 电影默认规则组名
CFG_WASH_DEFAULT_TV_RULE = "wash_default_tv_rule"
# 每个媒体库单独指定 MP 规则组表达式（library_name -> {rule:"..."}）
CFG_LIBRARY_RULES = "library_rules"         # 剧集默认规则组名

# ────────── 默认值 ──────────
DEFAULT_PAGE_SIZE = 500
DEFAULT_SCAN_INTERVAL = 480          # 默认 8 小时增量兜底（cron）
DEFAULT_PROBE_PAGE_SIZE = 300
DEFAULT_WEBHOOK_DELAY = 15           # 秒
DEFAULT_WASH_WAIT_MOVIE_DAYS = 180   # 电影默认等待 180 天（约半年，蓝光热期）
DEFAULT_WASH_WAIT_TV_DAYS = 90       # 剧集默认等待 90 天（完结后等蓝光盒装）

# ────────── 条目类型 ──────────
ITEM_TYPES_FULL = ("Movie", "Series")   # 全量扫描顶层拉取的类型
EPISODE_TYPES = ("Episode",)            # 由 Series 整剧展开的单集类型

# 分辨率归类档位（按 Height 取最近档位）
RES_CLASSES = ("2160p", "1080p", "720p", "480p", "SD")
RES_TABLE = (
    (5000, "SD"),      # 极端异常高度直接归 SD
    (4000, "2160p"),
    (2600, "2160p"),
    (2000, "1080p"),
    (1300, "1080p"),
    (1000, "720p"),
    (800, "720p"),
    (700, "480p"),
    (600, "480p"),
    (1, "SD"),
)

# ────────── 目录 / 文件名 ──────────
PLUGIN_DIR_NAME = "embyfileparam"