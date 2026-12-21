#!/usr/bin/env python3
"""Refresh homepage and sermons fallbacks from the church YouTube feed."""

from __future__ import annotations

import json
import re
import sys
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[1]
CHANNEL_ID = "UCyuFDkdaJ5XdpSDEevwbTAQ"
FEED_URL = f"https://www.youtube.com/feeds/videos.xml?channel_id={CHANNEL_ID}"
LA = ZoneInfo("America/Los_Angeles")
NS = {
    "a": "http://www.w3.org/2005/Atom",
    "yt": "http://www.youtube.com/xml/schemas/2015",
}
LIST_COUNT = 6


def fetch_feed() -> list[dict]:
    req = urllib.request.Request(FEED_URL, headers={"User-Agent": "sungilchurch-site-updater"})
    with urllib.request.urlopen(req, timeout=30) as response:
        root = ET.fromstring(response.read())

    videos = []
    for entry in root.findall("a:entry", NS):
        video_id = entry.findtext("yt:videoId", default="", namespaces=NS).strip()
        title = entry.findtext("a:title", default="", namespaces=NS).strip()
        published = entry.findtext("a:published", default="", namespaces=NS).strip()
        if not video_id or not title:
            continue
        videos.append(decorate(video_id, title, published))
    if not videos:
        raise SystemExit("YouTube feed returned no videos")
    return videos


def decorate(video_id: str, title: str, published: str) -> dict:
    kind = classify(title)
    when = parse_published(published)
    return {
        "id": video_id,
        "title": title,
        "displayTitle": display_title(title, kind),
        "listTitle": list_title(title, kind, when),
        "listMeta": list_meta(title, kind, when),
        "kind": kind,
        "kicker": "최신 설교" if kind == "sermon" else "최신 영상",
        "meta": meta_line(title, kind, when),
        "intro": intro_line(kind),
        "published": published,
        "dateLabel": date_label(when),
        "url": f"https://www.youtube.com/watch?v={video_id}",
        "thumbnail": f"https://i.ytimg.com/vi/{video_id}/maxresdefault.jpg",
        "thumbnailFallback": f"https://i.ytimg.com/vi/{video_id}/hqdefault.jpg",
    }


def classify(title: str) -> str:
    compact = re.sub(r"\s+", "", title)
    if "금요" in compact or "기도회" in compact:
        return "prayer"
    return "sermon"


def display_title(title: str, kind: str) -> str:
    if kind == "prayer":
        return "금요 기도회"
    cleaned = " ".join(title.split())
    for sep in (".", "·", "|"):
        if sep in cleaned:
            head = cleaned.split(sep, 1)[0].strip(" \"'")
            if 2 <= len(head) <= 28:
                return head
    return cleaned


def list_title(title: str, kind: str, when: datetime | None) -> str:
    if kind == "prayer":
        date = date_label(when)
        return f"{date} 금요 기도회" if date else "금요 기도회"
    return display_title(title, kind)


def list_meta(title: str, kind: str, when: datetime | None) -> str:
    if kind == "prayer":
        return ""
    return meta_line(title, kind, when) or date_label(when)


def parse_published(published: str) -> datetime | None:
    if not published:
        return None
    return datetime.fromisoformat(published.replace("Z", "+00:00")).astimezone(LA)


def date_label(when: datetime | None) -> str:
    if not when:
        return ""
    return f"{when.year}년 {when.month}월 {when.day}일"


def meta_line(title: str, kind: str, when: datetime | None) -> str:
    date = date_label(when)
    if kind == "prayer":
        return date
    passage = extract_passage(title)
    parts = [part for part in (passage, "이석기 목사" if "이석기" in title or passage else "", date) if part]
    return " · ".join(parts) if parts else date


def extract_passage(title: str) -> str:
    match = re.search(
        r"(마가복음|마태복음|누가복음|요한복음|창세기|시편|사도행전|로마서|고린도[전후]서|갈라디아서|에베소서|빌립보서|골로새서|히브리서|야고보서|베드로[전후]서|요한일서|요한계시록)\s*(\d+)\s*[장:]?\s*(\d+)?\s*[–\-~〜]?\s*(\d+)?",
        title,
    )
    if not match:
        return ""
    book, chapter, start, end = match.groups()
    if start and end:
        return f"{book} {chapter}장 {start}–{end}절"
    if start:
        return f"{book} {chapter}장 {start}절"
    return f"{book} {chapter}장"


def intro_line(kind: str) -> str:
    if kind == "prayer":
        return "성일교회 유튜브에 새로 올라온 금요 기도회입니다. 함께 기도의 자리에 마음을 모아 보세요."
    return "성일교회 유튜브에 올라온 최근 주일 설교입니다. 말씀을 함께 들어 보세요."


def latest_sermon(videos: list[dict]) -> dict | None:
    return next((video for video in videos if video["kind"] == "sermon"), None)


def write_json(videos: list[dict]) -> None:
    payload = {
        "updated": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "channelId": CHANNEL_ID,
        "latest": videos[0],
        "latestSermon": latest_sermon(videos),
        "videos": videos[:15],
    }
    path = ROOT / "assets/data/videos.json"
    path.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def replace_block(text: str, name: str, inner: str, indent: str) -> str:
    pattern = rf"([ \t]*)<!-- youtube:{name}:start -->.*?<!-- youtube:{name}:end -->"
    replacement = f"{indent}<!-- youtube:{name}:start -->\n{inner}\n{indent}<!-- youtube:{name}:end -->"
    updated, count = re.subn(pattern, replacement, text, count=1, flags=re.S)
    if count != 1:
        raise SystemExit(f"Missing youtube:{name} markers")
    return updated


def update_homepage(video: dict) -> None:
    path = ROOT / "index.html"
    text = path.read_text(encoding="utf-8")
    inner = f"""			<p class="kicker" data-yt-kicker>{escape(video["kicker"])}</p>
			<h2 id="sermon-title" data-yt-title>{escape(video["displayTitle"])}</h2>
			<p data-yt-meta>{escape(video["meta"])}</p>
			<p class="intro" data-yt-intro>{escape(video["intro"])}</p>
			<a class="more" href="sermons/">다른 설교와 예배 영상 <span aria-hidden="true">→</span></a>"""
    text = replace_block(text, "featured-copy", inner, "\t\t\t")
    cover = f"""				<a class="sermon-cover" data-yt-cover href="{escape(video["url"])}" aria-label="{escape(video["displayTitle"])} 재생">
					<img src="{escape(video["thumbnail"])}" alt="" width="1280" height="720" loading="lazy" data-yt-thumb onerror="this.onerror=null;this.src='{escape(video["thumbnailFallback"])}'">
					<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16l13-8Z"/></svg>
				</a>"""
    text = replace_block(text, "featured-cover", cover, "\t\t\t\t")
    path.write_text(text, encoding="utf-8")


def sermon_copy(video: dict) -> str:
    return f"""			<p class="kicker" data-yt-sermon-kicker>최근 주일 설교</p>
			<h2 id="latest-sermon-title" data-yt-sermon-title>{escape(video["displayTitle"])}</h2>
			<p data-yt-sermon-meta>{escape(video["meta"])}</p>
			<p class="intro" data-yt-sermon-intro>{escape(video["intro"])}</p>
			<a class="more" data-yt-sermon-link href="{escape(video["url"])}" target="_blank" rel="noopener">유튜브에서 설교 보기 <span aria-hidden="true">↗</span></a>"""


def sermon_cover(video: dict) -> str:
    return f"""				<a class="sermon-cover" data-yt-sermon-cover href="{escape(video["url"])}" aria-label="{escape(video["displayTitle"])} 설교 재생">
					<img src="{escape(video["thumbnail"])}" alt="" width="1280" height="720" loading="lazy" data-yt-sermon-thumb onerror="this.onerror=null;this.src='{escape(video["thumbnailFallback"])}'">
					<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16l13-8Z"/></svg>
				</a>"""


def latest_cover(video: dict) -> str:
    return f"""				<a class="sermon-cover" data-yt-cover href="{escape(video["url"])}" aria-label="{escape(video["displayTitle"])} 재생">
					<img src="{escape(video["thumbnail"])}" alt="" width="1280" height="720" loading="lazy" data-yt-thumb onerror="this.onerror=null;this.src='{escape(video["thumbnailFallback"])}'">
					<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16l13-8Z"/></svg>
				</a>"""


def update_sermons(videos: list[dict]) -> None:
    path = ROOT / "sermons/index.html"
    text = path.read_text(encoding="utf-8")
    latest = videos[0]
    copy = f"""			<p class="kicker" data-yt-kicker>{escape(latest["kicker"])}</p>
			<h2 data-yt-title>{escape(latest["displayTitle"])}</h2>
			<p data-yt-meta>{escape(latest["meta"])}</p>
			<p class="intro" data-yt-intro>{escape(latest["intro"])}</p>
			<div class="btn-row">
				<a class="btn btn-primary" href="https://www.youtube.com/@wwhsc/live" target="_blank" rel="noopener">라이브 예배 보기 ↗</a>
				<a class="btn btn-ghost" href="https://www.youtube.com/@wwhsc?sub_confirmation=1" target="_blank" rel="noopener">채널 구독</a>
			</div>"""
    text = replace_block(text, "latest-copy", copy, "\t\t\t")
    text = replace_block(text, "latest-cover", latest_cover(latest), "\t\t\t\t")
    items = []
    for video in videos[:LIST_COUNT]:
        items.append(
            """			<li><a href="{url}" target="_blank" rel="noopener"><img src="{thumb}" alt="" width="320" height="180" loading="lazy" onerror="this.onerror=null;this.src='{fallback}'"><span><strong>{title}</strong>{meta}</span></a></li>""".format(
                url=escape(video["url"]),
                thumb=escape(video["thumbnail"]),
                fallback=escape(video["thumbnailFallback"]),
                title=escape(video["listTitle"]),
                meta=escape(video["listMeta"]),
            )
        )
    text = replace_block(text, "recent-list", "\n".join(items), "\t\t\t")
    sermon = latest_sermon(videos)
    if sermon:
        text = replace_block(text, "latest-sermon-copy", sermon_copy(sermon), "\t\t\t")
        text = replace_block(text, "latest-sermon-cover", sermon_cover(sermon), "\t\t\t\t")
    path.write_text(text, encoding="utf-8")


def escape(value: str) -> str:
    return (
        value.replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
        .replace('"', "&quot;")
    )


def main() -> None:
    videos = fetch_feed()
    write_json(videos)
    update_homepage(videos[0])
    update_sermons(videos)
    latest = videos[0]
    sermon = latest_sermon(videos)
    extra = f"; latest sermon {sermon['id']} {sermon['displayTitle']}" if sermon else ""
    print(f"Updated latest video: {latest['id']} {latest['displayTitle']}{extra}")


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:  # pragma: no cover - CLI surface
        print(exc, file=sys.stderr)
        raise
