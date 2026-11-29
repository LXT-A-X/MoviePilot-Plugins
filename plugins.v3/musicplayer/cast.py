"""
DLNA / UPnP 发现与控制。

只使用标准库 socket / xml.etree 与宿主已有的 requests，不新增第三方依赖。
"""
from __future__ import annotations

import ipaddress
import os
import re
import socket
import time
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor, as_completed
from typing import Any, Dict, Iterable, List, Optional
from urllib.parse import urljoin, urlparse
from xml.sax.saxutils import escape as xml_escape

import requests

from . import metadata

try:
    from app.sdk.logging import logger
except Exception:  # pragma: no cover
    import logging

    logger = logging.getLogger(__name__)

SSDP_ADDR = "239.255.255.250"
SSDP_PORT = 1900
_M_SEARCH = (
    "M-SEARCH * HTTP/1.1\r\n"
    "HOST: 239.255.255.250:1900\r\n"
    'MAN: "ssdp:discover"\r\n'
    "MX: 2\r\n"
    "ST: {st}\r\n\r\n"
)

_AVT = "urn:schemas-upnp-org:service:AVTransport:1"
_RCS = "urn:schemas-upnp-org:service:RenderingControl:1"
_CM = "urn:schemas-upnp-org:service:ConnectionManager:1"

_HTTP_PROBE_PATHS = (
    "/upnp/desc/aios_device/aios_device.xml",
    "/description.xml",
    "/rootDesc.xml",
    "/MediaRenderer.xml",
    "/devicedesc.xml",
    "/desc/device.xml",
)


def api_base_from_request(request: Any, override: str = "") -> str:
    """从入站请求推导设备也能访问到的 MP API 基址。"""
    if override:
        return str(override).strip().rstrip("/")
    headers = getattr(request, "headers", {}) or {}
    proto = headers.get("x-forwarded-proto")
    host = headers.get("x-forwarded-host") or headers.get("host")
    if proto and host:
        return f"{proto}://{host}".rstrip("/")
    if host:
        scheme = getattr(getattr(request, "url", None), "scheme", "http") or "http"
        return f"{scheme}://{host}".rstrip("/")
    base = getattr(request, "base_url", "")
    return str(base).rstrip("/")


def _local_ip_from_request(request: Any) -> str:
    """尽量取一个私网 IP，用于推导扫描网段。"""
    headers = getattr(request, "headers", {}) or {}
    candidates = []
    forwarded = headers.get("x-forwarded-for") or ""
    if forwarded:
        candidates.extend(part.strip() for part in forwarded.split(","))
    client = getattr(request, "client", None)
    if client and getattr(client, "host", ""):
        candidates.append(str(client.host))
    host = headers.get("host") or ""
    if host:
        candidates.append(host.split(":")[0])
    for value in candidates:
        try:
            ip = ipaddress.ip_address(value)
        except ValueError:
            continue
        if ip.is_private and ip.version == 4:
            return str(ip)
    return ""


def subnet_from_request(request: Any, configured: str = "") -> str:
    if configured:
        return configured
    ip = _local_ip_from_request(request)
    if not ip:
        return ""
    try:
        net = ipaddress.ip_network(f"{ip}/24", strict=False)
        return str(net)
    except ValueError:
        return ""


def _make_msearch(st: str) -> bytes:
    return _M_SEARCH.format(st=st).encode("utf-8")


def _parse_ssdp(text: str) -> Dict[str, str]:
    info: Dict[str, str] = {}
    for line in text.splitlines():
        if ":" not in line:
            continue
        key, _, value = line.partition(":")
        key = key.strip().lower()
        if key in ("location", "st", "usn", "server", "cache-control"):
            info[key] = value.strip()
    return info


def _collect_socket(sock: socket.socket, until: float, found: Dict[str, Dict[str, str]]) -> None:
    sock.settimeout(0.3)
    while time.time() < until:
        try:
            data, addr = sock.recvfrom(65535)
        except socket.timeout:
            continue
        except OSError:
            break
        text = data.decode("utf-8", "replace")
        info = _parse_ssdp(text)
        location = info.get("location")
        if not location:
            continue
        key = info.get("usn") or location
        response = dict(info)
        response["ip"] = addr[0]
        found[key] = response


def _discover_multicast(timeout: float, found: Dict[str, Dict[str, str]]) -> None:
    sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM, socket.IPPROTO_UDP)
    try:
        sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        sock.setsockopt(socket.IPPROTO_IP, socket.IP_MULTICAST_TTL, 2)
        sock.setsockopt(socket.IPPROTO_IP, socket.IP_MULTICAST_LOOP, 1)
        sock.bind(("", 0))
        # 两轮发送：部分接收机/电视盒第一次组播会丢包
        for _ in range(2):
            for st in ("urn:schemas-upnp-org:device:MediaRenderer:1", "ssdp:all"):
                sock.sendto(_make_msearch(st), (SSDP_ADDR, SSDP_PORT))
                time.sleep(0.15)
            time.sleep(0.3)
        _collect_socket(sock, time.time() + timeout, found)
    except OSError as err:
        logger.debug(f"SSDP 组播失败：{err}")
    finally:
        try:
            sock.close()
        except OSError:
            pass


def _discover_unicast(subnet: str, timeout: float, found: Dict[str, Dict[str, str]]) -> None:
    if not subnet:
        return
    try:
        network = ipaddress.ip_network(subnet, strict=False)
    except ValueError:
        return
    hosts = [str(host) for host in network.hosts()][:254]
    if not hosts:
        return
    sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM, socket.IPPROTO_UDP)
    try:
        sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        sock.bind(("", 0))
        messages = [
            _make_msearch("urn:schemas-upnp-org:device:MediaRenderer:1"),
            _make_msearch("urn:schemas-upnp-org:service:AVTransport:1"),
        ]
        # 两轮发送，照顾首次丢包或低功耗设备；两个 ST 一起发，兼容只回 AVTransport 的电视
        for _ in range(2):
            for host in hosts:
                for message in messages:
                    try:
                        sock.sendto(message, (host, SSDP_PORT))
                    except OSError:
                        continue
                time.sleep(0.002)
            time.sleep(0.6)
        _collect_socket(sock, time.time() + timeout, found)
    except OSError as err:
        logger.debug(f"SSDP 单播失败：{err}")
    finally:
        try:
            sock.close()
        except OSError:
            pass


def _http_probe(subnet: str, found: Dict[str, Dict[str, str]]) -> None:
    """组播/单播都拿不到 LOCATION 时的 TCP 描述探测（只回组播或被 UDP 过滤的设备）。"""
    if not subnet:
        return
    try:
        network = ipaddress.ip_network(subnet, strict=False)
    except ValueError:
        return
    hosts = [str(host) for host in network.hosts()][:254]
    # 常见 DLNA 描述入口：电视盒子/功放 1678 与 60006、通用 9999
    ports = [(1678, "/description.xml"), (60006, "/upnp/desc/aios_device/aios_device.xml")]
    targets = [(host, port, path) for host in hosts for port, path in ports]

    def probe(item):
        host, port, path = item
        url = f"http://{host}:{port}{path}"
        try:
            resp = requests.get(url, timeout=0.6)
            if resp.status_code == 200 and "<device" in resp.text[:4000]:
                return url
        except Exception:
            return ""
        return ""

    with ThreadPoolExecutor(max_workers=64) as pool:
        futures = [pool.submit(probe, item) for item in targets]
        for future in as_completed(futures):
            try:
                location = future.result()
            except Exception:
                continue
            if location:
                key = f"http-probe:{location}"
                found[key] = {"location": location, "st": "http-probe", "usn": key}

    logger.debug(f"HTTP 描述探测完成：{len(found)} 个候选")


def _find_text(node: Optional[ET.Element], tag: str, ns: Dict[str, str]) -> str:
    if node is None:
        return ""
    value = node.findtext(f"d:{tag}", default="", namespaces=ns)
    return str(value or "").strip()


def parse_description(xml_text: Any, location: str) -> Optional[Dict[str, Any]]:
    """解析 LOCATION 描述 XML，返回 AVTransport 所在设备的信息。"""
    try:
        # 传 bytes 让 ElementTree 按 XML 声明里的编码解析，避免中文设备名乱码
        root = ET.fromstring(xml_text if isinstance(xml_text, bytes) else xml_text.encode("utf-8"))
    except ET.ParseError:
        return None
    ns = {"d": "urn:schemas-upnp-org:device-1-0"}
    base = location
    best: Optional[Dict[str, Any]] = None
    for dev in root.findall(".//d:device", ns):
        services: Dict[str, str] = {}
        for svc in dev.findall(".//d:service", ns):
            st = svc.findtext("d:serviceType", default="", namespaces=ns)
            cu = svc.findtext("d:controlURL", default="", namespaces=ns)
            if not st or not cu:
                continue
            services[st] = urljoin(base, cu)
        if _AVT not in services:
            continue
        info = {
            "udn": _find_text(dev, "UDN", ns),
            "name": _find_text(dev, "friendlyName", ns) or _find_text(dev, "modelName", ns),
            "model": _find_text(dev, "modelName", ns),
            "manufacturer": _find_text(dev, "manufacturer", ns),
            "device_type": _find_text(dev, "deviceType", ns),
            "location": location,
            "avtransport": services.get(_AVT, ""),
            "renderingcontrol": services.get(_RCS, ""),
            "connectionmanager": services.get(_CM, ""),
        }
        if not info["name"]:
            info["name"] = info["udn"] or location
        if best is None or info["device_type"].endswith("MediaRenderer:1"):
            best = info
    return best


def _fetch_description(location: str) -> Optional[Dict[str, Any]]:
    try:
        resp = requests.get(location, timeout=5)
        if resp.status_code >= 400:
            return None
        return parse_description(resp.content, location)
    except Exception:
        return None


def refresh_device(location: str) -> Optional[Dict[str, Any]]:
    """按上次的 LOCATION 重新拉描述，用于 SSDP 没回应时的恢复。"""
    if not location:
        return None
    return _fetch_description(location)


def discover(
    timeout: float = 6.0,
    subnet: str = "",
    scan_lan: bool = True,
    http_probe: bool = False,
) -> List[Dict[str, Any]]:
    """发现局域网内的 MediaRenderer。"""
    responses: Dict[str, Dict[str, str]] = {}
    _discover_multicast(timeout, responses)
    if scan_lan:
        _discover_unicast(subnet, timeout, responses)
    if http_probe:
        _http_probe(subnet, responses)

    locations = {item.get("location") for item in responses.values() if item.get("location")}
    if not locations:
        return []
    devices: List[Dict[str, Any]] = []
    with ThreadPoolExecutor(max_workers=8) as pool:
        futures = {pool.submit(_fetch_description, location): location for location in locations}
        for future in as_completed(futures):
            try:
                info = future.result()
            except Exception:
                info = None
            if info:
                devices.append(info)

    # 按 UDN + controlURL 去重
    unique: Dict[str, Dict[str, Any]] = {}
    for info in devices:
        key = info.get("udn") or info.get("avtransport") or info.get("location")
        unique[str(key)] = info
    return sorted(unique.values(), key=lambda item: item.get("name") or "")


def soap_request(
    control_url: str,
    service_type: str,
    action: str,
    inner_xml: str = "",
    timeout: float = 6.0,
) -> Dict[str, Any]:
    """发送 SOAP 动作，成功返回解析后的字段，失败返回 error。"""
    if not control_url:
        return {"ok": False, "error": "missing control url"}
    body = (
        '<?xml version="1.0" encoding="utf-8"?>'
        '<s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/" '
        's:encodingStyle="http://schemas.xmlsoap.org/soap/encoding/">'
        f'<s:Body><u:{action} xmlns:u="{service_type}">{inner_xml}</u:{action}></s:Body>'
        "</s:Envelope>"
    )
    try:
        resp = requests.post(
            control_url,
            data=body.encode("utf-8"),
            headers={
                "Content-Type": 'text/xml; charset="utf-8"',
                "SOAPACTION": f'"{service_type}#{action}"',
            },
            timeout=timeout,
        )
    except Exception as err:
        return {"ok": False, "error": str(err)}
    if resp.status_code >= 400:
        return {"ok": False, "error": resp.text[:500], "status": resp.status_code}
    result: Dict[str, Any] = {"ok": True}
    try:
        root = ET.fromstring(resp.content)
    except ET.ParseError:
        return result
    for element in root.iter():
        tag = element.tag.split("}")[-1]
        if tag not in result and element.text:
            result[tag] = element.text.strip()
    return result


def get_transport_info(device: Dict[str, Any], timeout: float = 6.0) -> Dict[str, Any]:
    return soap_request(
        device.get("avtransport", ""), _AVT, "GetTransportInfo",
        "<InstanceID>0</InstanceID>", timeout=timeout,
    )


def get_position_info(device: Dict[str, Any], timeout: float = 6.0) -> Dict[str, Any]:
    return soap_request(
        device.get("avtransport", ""), _AVT, "GetPositionInfo",
        "<InstanceID>0</InstanceID>", timeout=timeout,
    )


def get_volume(device: Dict[str, Any]) -> Optional[int]:
    result = soap_request(
        device.get("renderingcontrol", ""), _RCS, "GetVolume",
        "<InstanceID>0</InstanceID><Channel>Master</Channel>",
    )
    if not result.get("ok"):
        return None
    try:
        return int(result.get("CurrentVolume") or 0)
    except (TypeError, ValueError):
        return None


def set_volume(device: Dict[str, Any], value: int) -> None:
    soap_request(
        device.get("renderingcontrol", ""), _RCS, "SetVolume",
        f"<InstanceID>0</InstanceID><Channel>Master</Channel><DesiredVolume>{max(0, min(100, int(value)))}</DesiredVolume>",
    )


def get_protocol_info(device: Dict[str, Any]) -> List[str]:
    result = soap_request(
        device.get("connectionmanager", ""), _CM, "GetProtocolInfo",
    )
    sink = str(result.get("Sink") or "")
    return [item.strip() for item in sink.split(",") if item.strip()]


_AUDIO_FORMAT_LABELS = {
    "audio/mpeg": "MP3",
    "audio/mp3": "MP3",
    "audio/mp4": "AAC / M4A",
    "audio/aac": "AAC",
    "audio/vnd.dlna.adts": "AAC (ADTS)",
    "audio/x-m4a": "AAC / M4A",
    "audio/flac": "FLAC",
    "audio/x-flac": "FLAC",
    "audio/wav": "WAV",
    "audio/x-wav": "WAV",
    "audio/l16": "PCM",
    "audio/x-ape": "APE",
    "audio/x-dsf": "DSD",
    "audio/x-dff": "DSD",
    "audio/x-dsd": "DSD",
    "audio/x-ms-wma": "WMA",
    "audio/ogg": "OGG",
    "audio/opus": "OPUS",
    "audio/x-wavpack": "WV",
    "audio/x-tta": "TTA",
    "audio/x-matroska": "MKA",
}

# 同一个源格式在设备上可能用不同 MIME 声明，判断直出时一起看
_MIME_ALIASES = {
    "audio/aac": ("audio/aac", "audio/vnd.dlna.adts"),
    "audio/x-dsf": ("audio/x-dsf", "audio/x-dff", "audio/x-dsd"),
    "audio/x-dff": ("audio/x-dsf", "audio/x-dff", "audio/x-dsd"),
    "audio/x-dsd": ("audio/x-dsf", "audio/x-dff", "audio/x-dsd"),
}


def parse_protocol_info(sink: List[str]) -> Dict[str, Any]:
    """把 GetProtocolInfo 的 Sink 列表整理成人类可读的音频格式。"""
    formats: List[Dict[str, str]] = []
    seen = set()
    wildcard = False
    for item in sink:
        parts = str(item).split(":")
        if len(parts) < 3:
            continue
        mime = parts[2].split(";")[0].strip()
        lower = mime.lower()
        if not lower or lower in ("*", "*/*"):
            wildcard = True
            continue
        if not lower.startswith("audio/") or lower in seen:
            continue
        seen.add(lower)
        label = _AUDIO_FORMAT_LABELS.get(lower) or lower.split("/", 1)[-1].upper()
        formats.append({"mime": mime, "label": label})
    return {"formats": formats, "wildcard": wildcard}


def build_didl(track: Dict[str, Any], media_url: str, protocol_info: str, cover_url: str = "") -> str:
    title = xml_escape(str(track.get("title") or ""))
    artist = xml_escape(str(track.get("artist") or ""))
    album = xml_escape(str(track.get("album") or ""))
    duration = _duration_text(float(track.get("duration") or 0))
    size = int(track.get("size") or 0)
    art = f"<upnp:albumArtURI>{xml_escape(cover_url)}</upnp:albumArtURI>" if cover_url else ""
    return (
        '<DIDL-Lite xmlns="urn:schemas-upnp-org:metadata-1-0/DIDL-Lite/" '
        'xmlns:dc="http://purl.org/dc/elements/1.1/" '
        'xmlns:upnp="urn:schemas-upnp-org:metadata-1-0/upnp/">'
        f'<item id="{xml_escape(str(track.get("id") or "1"))}" parentID="0" restricted="1">'
        f"<dc:title>{title}</dc:title><upnp:artist>{artist}</upnp:artist>"
        f"<upnp:album>{album}</upnp:album>{art}"
        "<upnp:class>object.item.audioItem.musicTrack</upnp:class>"
        f'<res protocolInfo="{xml_escape(protocol_info)}" duration="{duration}"'
        + (f' size="{size}"' if size else "")
        + f">{xml_escape(media_url)}</res>"
        "</item></DIDL-Lite>"
    )


def set_av_transport_uri(device: Dict[str, Any], media_url: str, metadata: str) -> Dict[str, Any]:
    inner = (
        "<InstanceID>0</InstanceID>"
        f"<CurrentURI>{xml_escape(media_url)}</CurrentURI>"
        f"<CurrentURIMetaData>{xml_escape(metadata)}</CurrentURIMetaData>"
    )
    return soap_request(device.get("avtransport", ""), _AVT, "SetAVTransportURI", inner)


def play(device: Dict[str, Any], timeout: float = 6.0) -> Dict[str, Any]:
    return soap_request(
        device.get("avtransport", ""), _AVT, "Play",
        "<InstanceID>0</InstanceID><Speed>1</Speed>", timeout=timeout,
    )


def pause(device: Dict[str, Any], timeout: float = 6.0) -> Dict[str, Any]:
    return soap_request(
        device.get("avtransport", ""), _AVT, "Pause",
        "<InstanceID>0</InstanceID>", timeout=timeout,
    )


def stop(device: Dict[str, Any], timeout: float = 6.0) -> Dict[str, Any]:
    return soap_request(
        device.get("avtransport", ""), _AVT, "Stop",
        "<InstanceID>0</InstanceID>", timeout=timeout,
    )


def seek(device: Dict[str, Any], seconds: float, timeout: float = 6.0) -> Dict[str, Any]:
    text = _duration_text(float(seconds or 0))
    return soap_request(
        device.get("avtransport", ""), _AVT, "Seek",
        f"<InstanceID>0</InstanceID><Unit>REL_TIME</Unit><Target>{text}</Target>",
        timeout=timeout,
    )


def _duration_text(seconds: float) -> str:
    seconds = max(0.0, float(seconds or 0))
    hours = int(seconds // 3600)
    minutes = int((seconds % 3600) // 60)
    secs = int(seconds % 60)
    return f"{hours:02d}:{minutes:02d}:{secs:02d}"


def _time_to_seconds(text: str) -> float:
    match = re.match(r"(\d+):(\d+):(\d+(?:\.\d+)?)", str(text or ""))
    if not match:
        return 0.0
    return int(match.group(1)) * 3600 + int(match.group(2)) * 60 + float(match.group(3))


def position_seconds(result: Dict[str, Any]) -> float:
    return _time_to_seconds(str(result.get("RelTime") or "0:00:00"))


def duration_seconds(result: Dict[str, Any]) -> float:
    return _time_to_seconds(str(result.get("TrackDuration") or "0:00:00"))


def choose_playback(
    device: Dict[str, Any],
    track: Dict[str, Any],
    preferred: str,
    bitrate: int,
    sink: Optional[List[str]] = None,
) -> Dict[str, Any]:
    """返回 direct 或 transcode 决策。"""
    ext = os.path.splitext(str(track.get("path") or ""))[1].lower()
    if not ext or ext not in metadata.MIME_BY_EXT:
        codec = str(track.get("codec") or "").lower()
        ext = f".{codec}" if codec else ""
    mime = metadata.MIME_BY_EXT.get(ext, "")
    if sink is None:
        sink = get_protocol_info(device)
    wildcard = any("http-get:*:*:*" in item for item in sink)
    candidates = _MIME_ALIASES.get(mime, (mime,))
    mime_supported = bool(mime) and (
        wildcard or any(any(f":{candidate}:" in item for item in sink) for candidate in candidates)
    )
    # 设备只声明通配时，APE / DSD / WMA 这类仍按转码处理，避免假直出
    lossless_only = mime in ("audio/x-ape", "audio/x-dsf", "audio/x-dff", "audio/x-dsd", "audio/x-ms-wma")
    if preferred == "auto" and mime_supported and not (wildcard and lossless_only):
        return {"mode": "direct", "mime": mime}
    if preferred == "auto":
        model = f"{device.get('model', '')} {device.get('name', '')}".lower()
        # 没有 Sink 或 Sink 不完整时，按设备保守选择；ADTS 用于只声明 audio/vnd.dlna.adts 的设备
        supported = ["mp3", "aac", "adts", "wav", "flac"]
        if "denon" in model or "heos" in model:
            supported = ["mp3", "aac", "adts", "wav"]
        for codec in supported:
            info = _codec_info(codec, bitrate)
            mimes = [str(info["mime"])]
            if codec == "adts":
                mimes.append("audio/vnd.dlna.adts")
            if wildcard or not sink or any(f":{candidate}:" in item for item in sink for candidate in mimes):
                return {"mode": "transcode", "codec": codec, "mime": info["mime"], "protocol": info["protocol"]}
        return {"mode": "transcode", "codec": "mp3", "mime": "audio/mpeg", "protocol": "http-get:*:audio/mpeg:DLNA.ORG_PN=MP3"}
    codec = preferred if preferred in ("mp3", "aac", "adts", "flac", "wav") else "mp3"
    info = _codec_info(codec, bitrate)
    return {"mode": "transcode", "codec": codec, "mime": info["mime"], "protocol": info["protocol"]}


def _codec_info(codec: str, bitrate: int) -> Dict[str, str]:
    from . import stream as stream_module

    info = stream_module.codec_info(codec, bitrate)
    return {"mime": str(info["mime"]), "protocol": str(info["protocol"]), "ext": str(info["ext"])}
