#!/usr/bin/env python3
from __future__ import annotations
"""
Builds src/data/trip-data.json from converted_manifest.json and curated Tibet stop definitions.
"""
import json
import math
import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
MANIFEST_PATH = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT_DIR / "converted_manifest.json"
OUT_PATH = ROOT_DIR / "src/data/trip-data.json"


def norm_dt(s: str | None) -> str:
    if not s:
        return ""
    if len(s) >= 10 and s[4] == ":":
        return s.replace(":", "-", 2)
    return s


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))


def sample_arc(p1: tuple[float, float], p2: tuple[float, float], steps: int = 24, lift_deg: float = 0.35) -> list[list[float]]:
    """Create a smooth geodesic-like curved arc between [lng, lat] points for flight segments."""
    lng1, lat1 = p1
    lng2, lat2 = p2
    mid_lng = (lng1 + lng2) / 2
    mid_lat = (lat1 + lat2) / 2 + lift_deg
    pts = []
    for i in range(steps + 1):
        t = i / steps
        lng = (1 - t) ** 2 * lng1 + 2 * (1 - t) * t * mid_lng + t ** 2 * lng2
        lat = (1 - t) ** 2 * lat1 + 2 * (1 - t) * t * mid_lat + t ** 2 * lat2
        pts.append([round(lng, 5), round(lat, 5)])
    return pts


def main():
    raw_items = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    by_id = {x["id"]: x for x in raw_items}

    # Explicit interpolation for the 3 flight photos without GPS:
    # 1. img_7717 (11-21 08:17:35) sits between img_7710 (08:04:52, 30.8461, 99.4675, 10268m)
    #    and img_7719 (08:18:47, 30.4262, 96.0428, 9677m). Time ratio = 763 / 835 ≈ 0.914.
    # 2. img_8006 (11-29 12:04:49) and img_8009 (11-29 12:07:54) sit right next to
    #    img_8007 (11-29 12:07:11, 29.6026, 94.4029, 6328m) on the departure climb out of Nyingchi.
    estimated_coords = {
        "img_7717": (round(30.84609 + (30.42617 - 30.84609) * 0.914, 5), round(99.46747 + (96.04281 - 99.46747) * 0.914, 5), 9728.0),
        "img_8006": (29.5920, 94.3820, 5800.0),
        "img_8009": (29.6110, 94.4210, 6500.0),
    }

    day_defs = [
        {
            "id": "day-01", "dayNumber": 1, "date": "2026-11-20", "dateLabel": "11 月 20 日", "weekday": "周五",
            "title": "启程前夜 · 成都候机", "subtitle": "成都双流出发，奔赴高原的前奏", "mode": "flight",
        },
        {
            "id": "day-02", "dayNumber": 2, "date": "2026-11-21", "dateLabel": "11 月 21 日", "weekday": "周六",
            "title": "万米云端入林芝 · 巴松措与新措", "subtitle": "飞越横断雪山 → 巴松措 → 错高沟 → 新措秘境", "mode": "mixed",
        },
        {
            "id": "day-03", "dayNumber": 3, "date": "2026-11-22", "dateLabel": "11 月 22 日", "weekday": "周日",
            "title": "越过云端垭口 · 西进山南", "subtitle": "工布江达 → 桑日增期乡 4,981m 垭口黄昏", "mode": "road",
        },
        {
            "id": "day-04", "dayNumber": 4, "date": "2026-11-23", "dateLabel": "11 月 23 日", "weekday": "周一",
            "title": "山南极境 · 五千米云脊与羊湖日落", "subtitle": "曲松 → 雅拉香波 → 哲古 5,040m 极点 → 鲁日拉观景台", "mode": "road",
        },
        {
            "id": "day-05", "dayNumber": 5, "date": "2026-11-24", "dateLabel": "11 月 24 日", "weekday": "周二",
            "title": "日光之城 · 拉萨红白墙", "subtitle": "贡嘎雅江晨光 → 拉萨城关区 · 布达拉宫", "mode": "road",
        },
        {
            "id": "day-06", "dayNumber": 6, "date": "2026-11-25", "dateLabel": "11 月 25 日", "weekday": "周三",
            "title": "念青唐古拉深处 · 嘉黎与尼屋", "subtitle": "阿扎镇达孜村 → 尼屋乡 4,557m 荒原雪谷", "mode": "road",
        },
        {
            "id": "day-07", "dayNumber": 7, "date": "2026-11-26", "dateLabel": "11 月 26 日", "weekday": "周四",
            "title": "垂直落差 · 易贡藏布直下深谷", "subtitle": "波密八盖乡 → 日卡村 → 龙普村 → 易贡乡 2,223m 暮色雪峰", "mode": "road",
        },
        {
            "id": "day-08", "dayNumber": 8, "date": "2026-11-27", "dateLabel": "11 月 27 日", "weekday": "周五",
            "title": "波密秘境 · 倾多镇与玉许雪谷", "subtitle": "倾多镇 → 玉许乡亚它村 → 则普村与谷村", "mode": "road",
        },
        {
            "id": "day-09", "dayNumber": 9, "date": "2026-11-28", "dateLabel": "11 月 28 日", "weekday": "周六",
            "title": "终章盛景 · 墨脱公路、色季拉与南迦巴瓦", "subtitle": "帮辛乡 → 鲁朗 → 色季拉山 4,475m → 派镇南迦巴瓦日照金山", "mode": "road",
        },
        {
            "id": "day-10", "dayNumber": 10, "date": "2026-11-29", "dateLabel": "11 月 29 日", "weekday": "周日",
            "title": "云端回望 · 告别雪域", "subtitle": "林芝起飞爬升至 6,328m，从舷窗最后回望藏东南", "mode": "flight",
        },
    ]

    stop_specs = [
        # Day 1
        ("day-01", "flight", "成都双流 · 启程前夕", "四川省 · 成都市 · 双流区西航港", 8.5,
         "行囊已备，在海拔 488 米的成都夜色里按下旅程的第一下快门，次日清晨即将飞越横断山脉。",
         ["img_7676"]),

        # Day 2
        ("day-02", "flight", "万米航拍 · 飞越甘孜至昌都雪山群", "四川甘孜白玉县上空 → 西藏昌都上空", 7.2,
         "清晨 7:48 至 8:18，巡航高度攀升至 10,268 米。舷窗外是连绵无尽的横断山与念青唐古拉白色脊线。",
         ["img_7698", "img_7706", "img_7710", "img_7717", "img_7719"]),
        ("day-02", "road", "巴松措与结巴村湖畔", "林芝市 · 工布江达县 · 错高乡结巴村", 12.6,
         "落地林芝后驶入工布江达。冬日晴空下的巴松措呈现冷冽的碧玉色，雪峰在海拔 3,480 米的湖面尽头静静矗立。",
         ["img_7750", "img_7751", "img_7753", "img_7754", "img_7756", "img_7757", "img_7760", "img_7761"]),
        ("day-02", "road", "错高沟 · 深入新措河谷", "林芝市 · 工布江达县 · 错高乡", 12.4,
         "沿错高沟一路向东北爬升，海拔从 3,669 米抬升至 3,844 米，原始冷杉林与冰川融水河谷在身侧渐次展开。",
         ["img_7764", "img_7765", "img_7767", "img_7769", "img_7770", "img_7776"]),
        ("day-02", "road", "新措 · 3,907m 冰川秘境", "林芝市 · 工布江达县 · 错高乡新措", 13.4,
         "抵达海拔 3,907 米的新措。远离主路喧嚣，四面雪山、草甸与冰蚀湖构成纯粹的冷色调高原画卷。",
         ["img_7778", "img_7779", "img_7781"]),
        ("day-02", "road", "杂拉村暮色折返", "林芝市 · 工布江达县 · 错高乡杂拉", 12.2,
         "傍晚 17:54 离开深谷，暮光洒在 3,501 米的藏东河谷之上，结束了初入雪域的充实一日。",
         ["img_7784"]),

        # Day 3
        ("day-03", "road", "工布江达西行 · 朱拉乡晨光", "林芝市 · 工布江达县 · 朱拉乡白拉村", 11.2,
         "告别巴松措，沿尼洋河谷一路向西推进，在 3,500 米的高原晨色里开启翻山入山南的长途穿越。",
         ["img_7789", "img_7792"]),
        ("day-03", "road", "桑日增期乡 · 4,981m 垭口黄昏", "山南市 · 桑日县 · 增期乡", 12.5,
         "午后海拔骤升近 1,500 米。傍晚 17:31 登临 4,981 米高海拔垭口，凛冽寒风中第一次真正触及五千米云脊。",
         ["img_7794", "img_7795", "img_7796"]),
        ("day-03", "road", "帮贡村暮色下行", "山南市 · 桑日县 · 增期乡帮贡村", 12.0,
         "翻过垭口后盘山而下，在海拔 4,367 米的帮贡村一带追逐最后一缕高原晚霞。",
         ["img_7799"]),

        # Day 4
        ("day-04", "road", "曲松邱多江 · 5,000m 垭口初遇", "山南市 · 曲松县 · 邱多江乡", 12.4,
         "行程第四日进入山南核心高寒带，午后在邱多江乡直接站上整整 5,000 米的高度。",
         ["img_7807", "img_7808"]),
        ("day-04", "road", "乃东亚堆乡 · 雅拉香波雪山脚下", "山南市 · 乃东区 · 亚堆乡", 12.8,
         "行至亚堆乡海拔 4,880 米的高寒牧场，近距离仰望藏南神山雅拉香波的冷峻冰雪山体。",
         ["img_7809", "img_7811", "img_7815", "img_7817"]),
        ("day-04", "road", "措美哲古 · 5,040m 全程陆地极点", "山南市 · 措美县 · 哲古镇", 12.6,
         "16:56 抵达海拔 5,040 米的哲古高原——这是整趟十日旅程中双脚抵达的最高陆地海拔。",
         ["img_7834"]),
        ("day-04", "road", "羊卓雍措东岸 · 康玛村暮光", "山南市 · 浪卡子县 · 张达乡康玛村", 12.0,
         "向西驰骋八十公里，傍晚 18:25 切入羊卓雍措湖畔，4,498 米的圣湖在夕阳斜照下泛起深邃幽蓝。",
         ["img_7837"]),
        ("day-04", "road", "鲁日拉观景台 · 五千米俯瞰羊湖日落", "山南市 · 浪卡子县 · 张达乡鲁日拉观景台", 13.0,
         "18:47 登上 5,005 米的鲁日拉观景台。云层压低，夕阳将连绵山脊镀上冷暖交织的余晖，俯瞰羊湖渐入蓝调夜幕。",
         ["img_7839", "img_7840", "img_7842", "img_7844", "img_7847"]),

        # Day 5
        ("day-05", "road", "贡嘎甲竹林 · 晨光雅江北上", "山南市 · 贡嘎县 · 甲竹林镇", 11.8,
         "清晨 08:23 离开羊湖高地，海拔回落至 3,571 米，沿雅鲁藏布江宽谷迎着朝阳驶往拉萨。",
         ["img_7851"]),
        ("day-05", "road", "拉萨 · 布达拉宫", "拉萨市 · 城关区 · 吉崩岗 / 布达拉宫", 14.5,
         "上午 10:25 至正午，在日光之城的清澈蓝天下绕行布达拉宫。红白宫墙在海拔 3,650 米的高原阳光里格外庄严。",
         ["img_7852", "img_7855", "img_7857", "img_7860"]),

        # Day 6
        ("day-06", "road", "嘉黎阿扎镇 · 达孜村高原晨色", "那曲市 · 嘉黎县 · 阿扎镇达孜村", 11.8,
         "离开拉萨向东北深入那曲嘉黎县。清晨 09:05 在 4,260 米的高寒草原与河谷间行进，苍茫辽阔。",
         ["img_7863", "img_7865", "img_7866", "img_7868", "img_7870"]),
        ("day-06", "road", "嘉黎尼屋乡 · 切入念青唐古拉南麓", "那曲市 · 嘉黎县 · 尼屋乡", 12.2,
         "午间转入鲜为人知的尼屋乡路线，河谷逐渐收窄，沿途海拔在 4,081 至 4,341 米间起伏。",
         ["img_7875", "img_7876"]),
        ("day-06", "road", "尼屋乡深处 · 4,557m 秘境雪谷", "那曲市 · 嘉黎县 · 尼屋乡", 13.0,
         "13:49 深入尼屋乡海拔 4,557 米的高寒峡谷，四周雪山合围，远离常规旅游线路的原始荒野感扑面而来。",
         ["img_7878", "img_7880", "img_7889"]),

        # Day 7
        ("day-07", "road", "波密八盖乡 · 进入易贡藏布上游", "林芝市 · 波密县 · 八盖乡", 12.4,
         "由嘉黎跨入林芝波密境内，海拔从四千多米陡降至 3,000 米上下，空气开始变得湿润而清冽。",
         ["img_7898", "img_7900", "img_7901"]),
        ("day-07", "road", "八盖乡日卡村 · 高山林线", "林芝市 · 波密县 · 八盖乡日卡村", 13.0,
         "正午停留于海拔 3,350 米的日卡村一带，针叶林海与高耸雪峰在蓝天下勾勒出藏东南特有的立体地貌。",
         ["img_7911", "img_7912", "img_7913", "img_7914"]),
        ("day-07", "road", "八盖乡龙普村 · 深谷驻足", "林芝市 · 波密县 · 八盖乡龙普村", 13.0,
         "午后在海拔 3,218 米的龙普村短暂停留，记录深山村落与静谧河谷的光影细节。",
         ["img_7921", "img_7925", "img_7926", "img_7927"]),
        ("day-07", "road", "易贡藏布峡谷一路下行", "林芝市 · 波密县 · 八盖乡下游", 11.8,
         "下午 16:17 顺着易贡藏布奔腾的河水继续下降，海拔跌破 2,700 米，林木愈发葱郁。",
         ["img_7932"]),
        ("day-07", "road", "易贡乡贡扎村 · 2,223m 暮色雪峰全景", "林芝市 · 波密县 · 易贡乡贡扎村", 12.6,
         "傍晚抵达全程海拔最低点 2,223 米。18:16 落日余晖精准点亮远方连绵雪山脊线，拍下壮阔的日照金山全景。",
         ["img_7935", "img_7937", "img_7941"]),

        # Day 8
        ("day-08", "road", "波密倾多镇 · 帕龙藏布北谷", "林芝市 · 波密县 · 倾多镇", 12.8,
         "次日正午行至波密倾多镇，海拔回升至 3,290 米，雪山倒映在安静的高原林谷之间。",
         ["img_7944", "img_7947", "img_7949", "img_7952"]),
        ("day-08", "road", "玉许乡亚它村 · 深入冰川支谷", "林芝市 · 波密县 · 玉许乡亚它村", 12.0,
         "午后转向玉许乡方向，在海拔 2,925 至 3,024 米的林间河谷一路向雪山腹地穿行。",
         ["img_7956", "img_7957", "img_7960"]),
        ("day-08", "road", "玉许乡则普村与谷村 · 秘境终段", "林芝市 · 波密县 · 玉许乡则普村 / 谷村", 12.2,
         "15:01 至 16:17 深入海拔 3,353 米的则普村与谷村一带，探访藏在波密深处的冰川谷地。",
         ["img_7962", "img_7966", "img_7971"]),

        # Day 9
        ("day-09", "road", "墨脱公路 · 帮辛乡至扎木镇晨曦", "林芝市 · 墨脱县帮辛乡 → 波密县扎木镇", 11.4,
         "清晨 08:08 从 3,334 米爬升至 3,774 米再降至 2,727 米，穿越云雾与雪岭交错的扎墨公路段。",
         ["img_7975", "img_7976", "img_7977"]),
        ("day-09", "road", "鲁朗巴嘎村 · 重返 318 国道", "林芝市 · 巴宜区 · 鲁朗镇巴嘎村", 11.8,
         "午后 13:33 经通麦重返鲁朗林海门户巴嘎村（海拔 2,683 米），准备最后一次翻越四千米山口。",
         ["img_7981"]),
        ("day-09", "road", "色季拉山 · 4,475m 云端隘口", "林芝市 · 巴宜区 · 鲁朗镇色季拉山", 13.0,
         "15:00 翻越色季拉山高海拔观景段（4,290–4,475 米），远眺雅鲁藏布大峡谷方向的群峰轮廓。",
         ["img_7982", "img_7984", "img_7986"]),
        ("day-09", "road", "派镇雅鲁藏布大峡谷 · 南迦巴瓦日照金山", "林芝市 · 米林市 · 派镇隆白 / 索松村一带", 12.8,
         "傍晚 18:34 至 19:52 守候在海拔 3,159 米的峡谷台地。天空澄澈无云，7,782 米的南迦巴瓦峰毫无保留地展现整片日照金山，为陆地行程画上最震撼的句号。",
         ["img_7992", "img_7996", "img_7997", "img_7999", "img_8005"]),

        # Day 10
        ("day-10", "flight", "云端告别 · 林芝起飞 6,328m 航拍", "林芝市 · 巴宜区布久乡上空", 9.0,
         "12:04 自林芝米林机场起飞爬升至 6,328 米，隔着舷窗最后一次俯瞰连绵雪峰与深切峡谷，十日雪域之行圆满收官。",
         ["img_8006", "img_8007", "img_8009"]),
    ]

    stops = []
    used_ids = set()
    all_land_alts = []
    all_flight_alts = []

    for idx, (day_id, mode, title, region, rec_zoom, note, photo_ids) in enumerate(stop_specs, start=1):
        photos = []
        lats, lons, alts = [], [], []
        date_str = ""
        for pid in photo_ids:
            assert pid in by_id, f"Missing photo {pid}"
            assert pid not in used_ids, f"Duplicate photo {pid}"
            used_ids.add(pid)
            m = by_id[pid]
            dt = norm_dt(m.get("dateTimeOriginal"))
            date_str = dt[:10]
            gps_est = False
            lat = m.get("latitude")
            lon = m.get("longitude")
            alt = m.get("altitude")
            if lat is None or lon is None:
                lat, lon, est_alt = estimated_coords[pid]
                gps_est = True
                if alt is None:
                    alt = est_alt
            alt_rounded = round(alt) if alt is not None else None
            lats.append(lat)
            lons.append(lon)
            if alt_rounded is not None:
                alts.append(alt_rounded)
                if mode == "road":
                    all_land_alts.append(alt_rounded)
                else:
                    all_flight_alts.append(alt_rounded)

            photos.append({
                "id": pid,
                "filename": m["relPath"],
                "fullUrl": m["fullUrl"],
                "thumbUrl": m["thumbUrl"],
                "width": m["width"],
                "height": m["height"],
                "aspectRatio": round(m["aspectRatio"], 3),
                "capturedAt": dt,
                "timeLabel": dt[11:16],
                "latitude": round(lat, 5),
                "longitude": round(lon, 5),
                "altitude": alt_rounded,
                "gpsEstimated": gps_est,
                "isPanorama": m["aspectRatio"] > 1.9,
                "camera": m.get("model") or "iPhone 16 Pro Max",
            })

        t_start = photos[0]["timeLabel"]
        t_end = photos[-1]["timeLabel"]
        time_range = t_start if t_start == t_end else f"{t_start} — {t_end}"

        stop_obj = {
            "id": f"stop-{idx:02d}",
            "index": idx,
            "dayId": day_id,
            "date": date_str,
            "mode": mode,
            "title": title,
            "region": region,
            "timeRange": time_range,
            "latitude": round(sum(lats) / len(lats), 5),
            "longitude": round(sum(lons) / len(lons), 5),
            "altitudeMin": min(alts) if alts else None,
            "altitudeMax": max(alts) if alts else None,
            "altitudeAvg": round(sum(alts) / len(alts)) if alts else None,
            "recommendedZoom": rec_zoom,
            "note": note,
            "photos": photos,
        }
        stops.append(stop_obj)

    assert len(used_ids) == len(raw_items), f"Used {len(used_ids)} vs total {len(raw_items)}!"

    # Mark land highest and lowest stops
    land_stops = [s for s in stops if s["mode"] == "road" and s["altitudeMax"] is not None]
    highest_stop = max(land_stops, key=lambda s: s["altitudeMax"])
    lowest_stop = min(land_stops, key=lambda s: s["altitudeMin"])
    highest_stop["isHighestLandPeak"] = True
    lowest_stop["isLowestLandPoint"] = True

    # Assemble days with computed stats
    days = []
    for d in day_defs:
        day_stops = [s for s in stops if s["dayId"] == d["id"]]
        day_photos = [p for s in day_stops for p in s["photos"]]
        day_alts = [p["altitude"] for p in day_photos if p["altitude"] is not None]
        # For mixed Day 2, also keep full range; UI can highlight land vs flight clearly
        days.append({
            **d,
            "photoCount": len(day_photos),
            "altitudeMin": min(day_alts) if day_alts else None,
            "altitudeMax": max(day_alts) if day_alts else None,
            "stopIds": [s["id"] for s in day_stops],
        })

    # Compute routes
    # Land coordinates: every real GPS photo in chronological order for mode == 'road'
    land_coords = []
    land_dist = 0.0
    prev_ll = None
    for s in stops:
        if s["mode"] != "road":
            continue
        for p in s["photos"]:
            cur = (p["latitude"], p["longitude"])
            if prev_ll is not None:
                d = haversine_km(prev_ll[0], prev_ll[1], cur[0], cur[1])
                if d < 0.08:  # deduplicate nearly identical consecutive GPS stamps
                    continue
                land_dist += d
            land_coords.append([p["longitude"], p["latitude"]])
            prev_ll = cur

    # Outbound flight arc: Chengdu S01 -> aerial photos in S02 -> Nyingchi landing area near S03
    s01 = stops[0]
    s02 = stops[1]
    s03 = stops[2]
    outbound_waypoints = [
        (s01["longitude"], s01["latitude"]),
        (s02["photos"][0]["longitude"], s02["photos"][0]["latitude"]),
        (s02["photos"][1]["longitude"], s02["photos"][1]["latitude"]),
        (s02["photos"][4]["longitude"], s02["photos"][4]["latitude"]),
        (s03["longitude"], s03["latitude"]),
    ]
    outbound_coords = []
    flight_dist = 0.0
    for i in range(len(outbound_waypoints) - 1):
        p1, p2 = outbound_waypoints[i], outbound_waypoints[i + 1]
        flight_dist += haversine_km(p1[1], p1[0], p2[1], p2[0])
        seg = sample_arc(p1, p2, steps=16, lift_deg=0.18 if i < 3 else 0.08)
        if outbound_coords:
            seg = seg[1:]
        outbound_coords.extend(seg)

    # Return flight arc: S31 (Pai Town / Nyingchi) -> S32 (6328m climb) -> back toward Chengdu S01
    s31 = stops[-2]
    s32 = stops[-1]
    return_waypoints = [
        (s31["longitude"], s31["latitude"]),
        (s32["longitude"], s32["latitude"]),
        (s01["longitude"], s01["latitude"]),
    ]
    return_coords = []
    for i in range(len(return_waypoints) - 1):
        p1, p2 = return_waypoints[i], return_waypoints[i + 1]
        flight_dist += haversine_km(p1[1], p1[0], p2[1], p2[0])
        seg = sample_arc(p1, p2, steps=20, lift_deg=0.05 if i == 0 else -0.45)
        if return_coords:
            seg = seg[1:]
        return_coords.extend(seg)

    land_lngs = [c[0] for c in land_coords]
    land_lats = [c[1] for c in land_coords]

    dataset = {
        "meta": {
            "title": "雪域十日",
            "subtitle": "从万米云端到藏东南、山南五千米垭口与拉萨的影像行记",
            "englishTag": "TIBET EXPEDITION · 2026.11.20 — 11.29",
            "dateRange": "2026.11.20 — 2026.11.29",
            "heroPhotoUrl": "photos/full/img_7999.jpg",
            "totalDays": len(days),
            "totalPhotos": len(raw_items),
            "totalStops": len(stops),
            "landAltitudeMin": min(all_land_alts),
            "landAltitudeMax": max(all_land_alts),
            "flightAltitudeMax": max(all_flight_alts),
            "landDistanceKm": round(land_dist),
            "flightDistanceKm": round(flight_dist),
            "tibetBounds": [
                [round(min(land_lngs) - 0.35, 4), round(min(land_lats) - 0.30, 4)],
                [round(max(land_lngs) + 0.35, 4), round(max(land_lats) + 0.30, 4)],
            ],
        },
        "days": days,
        "stops": stops,
        "routes": {
            "landCoordinates": land_coords,
            "outboundFlightCoordinates": outbound_coords,
            "returnFlightCoordinates": return_coords,
        },
    }

    OUT_PATH.write_text(json.dumps(dataset, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Wrote {OUT_PATH}: {len(days)} days, {len(stops)} stops, {len(raw_items)} photos.")
    print(f"Land distance: ~{round(land_dist)} km ({len(land_coords)} track points), alt {min(all_land_alts)}m ~ {max(all_land_alts)}m")
    print(f"Flight distance: ~{round(flight_dist)} km, max flight alt {max(all_flight_alts)}m")
    print(f"Highest land stop: {highest_stop['id']} {highest_stop['title']} ({highest_stop['altitudeMax']}m)")
    print(f"Lowest land stop:  {lowest_stop['id']} {lowest_stop['title']} ({lowest_stop['altitudeMin']}m)")


if __name__ == "__main__":
    main()
