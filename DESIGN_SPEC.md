# 雪域十日 · 藏东南与山南行记 — 架构与视觉设计规范（DESIGN_SPEC）

## 1. 设计定位与美学语言：「雪域冷曜 / Glacial Nocturne」

这是一个面向个人收藏与分享的高原旅行静态展示页，记录 **2026 年 11 月 20 日 — 11 月 29 日** 从成都起飞、跨越林芝巴松措、新措、山南五千米极境、拉萨布达拉宫、嘉黎念青唐古拉荒原、易贡峡谷、波密、嘎隆拉、色季拉山与雅鲁藏布大峡谷的 10 天 98 张影像旅程。

整体气质对标 **《国家地理》数字典藏专题 + 高海拔登山仪表盘 + 极简摄影画册**：克制、冷冽、沉静、让高原雪山和冰川湖泊的照片成为绝对视觉主角，UI 退居「精密仪器与磨砂冰层」的角色。

### 1.1 色彩系统（严格执行，禁止廉价彩虹渐变）
- **画布主底（Deep Obsidian）**：`#060A11`
- **次级表面（Glacial Slate）**：`#0C1320`
- **卡片表面（Frost Surface）**：`#111B2D`
- **悬停/激活表面**：`#17253C`
- **毛玻璃浮层（Map HUD / Lightbox / Filter Bar）**：`rgba(9, 15, 26, 0.76)` + `backdrop-filter: blur(18px)`
- **冰裂细边框（Hairline）**：`rgba(182, 212, 245, 0.12)`，激活态 `rgba(103, 198, 227, 0.45)`
- **文字层级**：
  - 主文字（Snow Mist）：`#EDF3FA`
  - 次文字（Glacial Silver）：`#93A8C4`
  - 辅助元数据（Frost Muted）：`#5C7290`
- **主题强调色**：
  - **冰川蓝（Glacier Cyan）`#67C6E3`** — 陆地主轨迹、当前激活站点、海拔曲线主色、当前章节高亮
  - **深冰青（Deep Ice）`#2E7FA3`** — 已走过路段、次级图表渐变
  - **日照金山淡金（Alpine Gold）`#E4B86A`** — **仅克制地用于 3 处**：① 往返航班虚线航线与飞机徽章；② 陆地最高海拔 `5,040 m` 极点徽章；③ Hero 主数据高亮细节。严禁大面积涂抹金色。

### 1.2 排版规范
- **中文/英文衬线展示字体**：`"Noto Serif SC", "Songti SC", "STSong", "Georgia", serif` — 用于 Hero 大标题、Day 章节标题、站点主标题（letter-spacing 稍舒展，营造高原画册仪式感）。
- **无衬线正文字体**：`"Inter", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif` — 用于正文说明、导航标签与按钮。
- **等宽数字字体（Tabular Nums）**：`"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace`，配合 `font-variant-numeric: tabular-nums` — **强制用于所有经纬度坐标、海拔（如 `5,040 m`）、拍摄时间戳、里程数、日期编号**。

---

## 2. 信息架构与核心交互模式

### 2.1 首屏序章（Atmospheric Hero）
- 占据首屏高度（约 `88vh`～`100vh`，紧凑不拖沓），背景精选一张高原全景照片（如巴松措或易贡湖全景）叠加深海冰蓝暗角渐变遮罩，确保文字对比度极高（WCAG AA+）。
- 顶部纤细导航栏：左侧项目微标与标题，右侧一键切换 **「叙事游记 / 全屏地图」**。
- 主体内容：
  - 眉标：`TIBET EXPEDITION · 2026.11.20 — 11.29`
  - 大标题（衬线体）：`雪域十日` + 副标题 `从万米云端到藏东南与山南的五千米荒原`
  - **高原遥测数据条（Telemetry Strip）**：`10 天` · `98 张影像` · `32 个驻足点` · `陆地最高 5,040 m` · `最低 2,223 m` · `最高航拍 10,268 m` · `陆地直线总跨度 XXX km`
  - 两个行动按钮：主按钮 `开始沿着地图阅读 ↓`（平滑滚入正文）、次按钮 `直接进入全屏探索地图`。

### 2.2 双模式无缝切换（核心卖点）

#### 模式 A：游记叙事模式（Story Mode，默认）
- **桌面端（`>= 1024px`）**：左右分屏布局
  - **左侧 Sticky 地图画布（56% 宽，100vh 粘性固定）**：
    - 全高 MapLibre GL JS 交互地图
    - 左上角浮动 HUD：当前聚焦站点的 **坐标、海拔、日期与地名**（如 `28.7915°N, 91.7615°E · 5,040 m`）
    - 右上角浮动控件：
      1. **3 态底图切换**：`雪域暗夜`（Carto Dark Matter，默认） / `卫星影像`（Esri World Imagery，看雪山冰湖极佳） / `高原地形`（OpenTopoMap 深色滤镜/清晰等高线）
      2. **航班航线开关**：默认开启或可一键切换 `含往返航线` / `仅聚焦西藏陆地环线`
      3. **视角重置按钮**：一键缩放回西藏全景
    - 底部停靠 **交互式海拔剖面图（Elevation Profile Dock）**：高度约 `108px` 的半透明毛玻璃浮条（可折叠），详见第 4 节。
  - **右侧滚动游记流（44% 宽，独立/文档流平滑滚动）**：
    - 顶部粘性 **10 天快捷跳转条（Day 01 — Day 10）**，当前所在天数高亮，点击可丝滑滚动到该日。
    - 按 Day → Stop 层级渲染：
      - **Day 分隔头**：超大淡化编号（如 `DAY 04`）、日期、当日标题、当日摘要、当日照片数与海拔范围标签。
      - **Stop 卡片**：带左侧时间线冰川蓝光柱，展示站点序号、精确地名（县/乡/地标）、时间段、海拔徽章（若为 `flight` 模式显示飞机图标 + 金色高空徽章；若为最高点 `5,040 m` 显示金色极点标识）、精炼地理/风物导语、以及**自适应照片画廊**。
      - **滚动联动（IntersectionObserver）**：当某个 Stop 进入右侧视口中心带（约顶部 30%–55% 区域）时，自动成为 `activeStopId`：
        - 左侧地图平滑 `flyTo` 到该站点（航拍点拉远至 `zoom ~7.5–8.5`，陆地站点拉近至 `zoom ~11–13.5`，带轻度 `pitch: 32` 立体感；若用户刚手动拖拽地图，暂停自动飞跃 1.2s 或避免打断用户操作）。
        - 地图上对应标记点出现脉冲呼吸光环。
        - 底部海拔剖面图高亮对应节点。
        - 同时支持**双向联动**：点击地图上任意站点标记点，右侧游记自动平滑滚到对应站点！

#### 模式 B：全屏探索模式（Explore Mode）
- 地图扩展至全屏 `100vw x (100vh - topbar)`。
- 顶部悬浮半透明 **按天筛选胶囊栏**（`全部 10 天` + `D1`~`D10` + `仅航拍` + `5000m+ 极点`）。
- 点击任意地图标点，右侧滑出（或地图旁浮出）精美的 **磨砂玻璃站点抽屉卡（Stop Inspector Drawer）**：显示该站完整地理信息、海拔、导语和所有照片缩略图，点击照片直接打开全屏灯箱。
- 底部保留交互式海拔剖面图，点击剖面图任意站点直接飞跃并打开对应站点抽屉。

### 2.3 移动端适配（`< 1024px`）
- 顶部固定吸顶条（标题 + 模式切换 + Day 选择器）。
- 叙事模式下顶部展示 `38vh` 紧凑吸顶地图（带展开/收起按钮），下方为单列游记与双列/单列照片流；全屏探索模式下地图占满屏幕，点击站点弹出底部 Bottom Sheet。

---

## 3. 地图引擎与航线/坐标系规范

- 使用 **MapLibre GL JS (`maplibre-gl`)**，完全零 API Key、纯客户端静态运行。
- **坐标系**：所有 iPhone EXIF GPS 均为 **WGS-84**，与 Carto Dark Matter、Esri World Imagery、OpenTopoMap 的 WGS-84/WebMercator 瓦片 **0 米偏移精准对齐**。
- **瓦片底图源**（全部开源/免 Key，确保稳定加载并设置 graceful fallback）：
  1. `dark`（默认·雪域暗夜）：`https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png`（配合 b/c/d 子域名）
  2. `satellite`（卫星影像）：`https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}`
  3. `terrain`（高原地形）：`https://a.tile.opentopomap.org/{z}/{x}/{y}.png`（在 CSS/raster-paint 中可适度调暗亮度/饱和度使其与暗色 HUD 融为一体，或保留清晰等高线）
- **路线图层设计**：
  - **陆地路线（`road`）**：按时间顺序连接所有陆地站点（Day 2 巴松措 → Day 9 雅鲁藏布大峡谷索松村），使用两层叠加：底层宽发光光晕（`#67C6E3`, opacity `0.22`, width `7`）+ 顶层锐利实线（`#8BE0F8`, opacity `0.92`, width `2.5`）。
  - **航班航线（`flight`）**：
    - 去程：成都双流 (`S01`) → 万米高空航拍点 (`S02` 各航拍点) → 林芝入藏段（`S03` 附近）
    - 返程：索松村/林芝 (`S31`) → 返程 6,328m 航拍点 (`S32`)
    - 使用平滑大圆/二次贝塞尔弧线采样 + 淡金色虚线（`#E4B86A`, `line-dasharray: [4, 4]`, opacity `0.85`）。
  - **初始视图范围**：默认 `fitBounds` 聚焦在**西藏核心陆地环线**（不含成都机场，避免地图缩得过小），当用户滚动到 Day 1（成都）或去程/返程航拍站时，地图自动平滑拉远并飞跃过去！
- **地图标记点（Markers）**：
  - 陆地站点：冰川蓝圆点/带序徽章，鼠标悬停显示简洁暗色 Tooltip（站名 + 海拔 + 照片数），激活态扩大并显示呼吸光环 + 微缩首图气泡。
  - 航拍站点：淡金色飞机图标标记。
  - 最高点（5,040 m）：带淡金星标/峰顶装饰。

---

## 4. 交互式海拔剖面图（Elevation Profile Dock）

- 纯自定义 **React + SVG** 实现（零重型图表库依赖、极致锐利）。
- **陆地防失真设计（重要！）**：
  - 主曲线只绘制 **陆地站点（`mode === "road"`）**，Y 轴范围固定约 `2,000 m — 5,300 m`，这样 2,223 m 的易贡湖深谷和 5,040 m 的山南垭口呈现出戏剧化的高原锯齿地形感！
  - 横轴按站点顺序均匀排布，标注关键参考虚线（`3,000 m` / `4,000 m` / `5,000 m`）。
  - 在图表右上角或独立微标处单独显示「高空航拍：`10,268 m`（去程）· `6,328 m`（返程）」，点击可直接跳到对应航拍站。
- **交互**：
  - 鼠标悬停显示垂直冰蓝指示线 + 浮窗（站名、日期、精确海拔）。
  - 当前激活的陆地站点在曲线上有高亮发光点。
  - 点击曲线上任意站点即触发全局选中（地图 `flyTo` + 游记定位）。

---

## 5. 自适应照片画廊与全屏灯箱（Lightbox）

### 5.1 站点照片画廊
- 根据站点照片数量与宽高比智能排布，避免丑陋裁剪和空白：
  - 超宽全景图（`aspectRatio > 1.9`，如 `img_7753`、`img_7941`）自动占满整行（`col-span-full`）并带 `PANORAMA` 微标。
  - 1 张图：宽幅精装展示；2 张图：双列并排；3+ 张图：均衡响应式网格（缩略图使用 `thumbUrl`，带 `loading="lazy"` 与平滑渐显，避免一次性拉取 88 MB 全图）。
  - 每张缩略图左下角微弱悬停显示拍摄时间与海拔；无 GPS 自动归位的 3 张高空照片显示温和提示标签 `航线推算定位`。

### 5.2 全屏高清灯箱（Lightbox）
- 点击任意照片打开（使用 `fullUrl` 加载 2048px 高清图），支持：
  - 跨站点连续浏览全部 98 张照片（或在当前站点内浏览 + 跨站切换），显示 `当前序号 / 总数`。
  - 完整键盘快捷键：`ArrowLeft` / `ArrowRight` 切换、`Escape` 关闭。
  - 底部/右侧半透明摄影信息条：拍摄日期时间、地点名、海拔（`m`）、经纬度（若为航线推算注明 `~估算`）、机型 `iPhone 16 Pro Max`、分辨率、以及一个 **「在地图上定位」** 按钮（关闭灯箱并让地图飞往该张照片的精确坐标！）。

---

## 6. 数据契约（`src/data/trip-data.json`）

为了方便用户日后自行编辑游记文字、删改照片，所有内容集中驱动自 `src/data/trip-data.json`（TypeScript 类型定义在 `src/types/trip.ts`）：

```ts
export type TravelMode = 'road' | 'flight';

export interface PhotoItem {
  id: string;
  filename: string;
  fullUrl: string;       // 相对路径，例如 "photos/full/img_7750.jpg"（兼容 GitHub Pages 子路径！）
  thumbUrl: string;      // 相对路径，例如 "photos/thumb/img_7750.jpg"
  width: number;
  height: number;
  aspectRatio: number;
  capturedAt: string;    // "2026-11-21 12:51:19"
  timeLabel: string;     // "12:51"
  latitude: number;      // 精确坐标或估算坐标
  longitude: number;
  altitude: number | null;
  gpsEstimated: boolean; // true 表示无原始 GPS，按同航班相邻时间估算归位
  isPanorama: boolean;   // aspectRatio > 1.9
  camera: string;        // "iPhone 16 Pro Max"
  caption?: string;      // 可选单张照片文字说明（用户可自行补充）
}

export interface TripStop {
  id: string;            // "stop-01" .. "stop-32"
  index: number;         // 1..32
  dayId: string;         // "day-01" .. "day-10"
  date: string;          // "2026-11-21"
  mode: TravelMode;      // "road" | "flight"
  title: string;         // 站点标题
  region: string;        // 精确行政区划（来自逆地理编码，如 "林芝市 · 工布江达县 · 错高乡"）
  timeRange: string;     // "12:51 — 13:32"
  latitude: number;      // 站点中心坐标
  longitude: number;
  altitudeMin: number | null;
  altitudeMax: number | null;
  altitudeAvg: number | null;
  isHighestLandPeak?: boolean;
  isLowestLandPoint?: boolean;
  recommendedZoom: number;
  note: string;          // 站点精炼导语（预填真实地理风物描述，用户可随时编辑）
  photos: PhotoItem[];
}

export interface TripDay {
  id: string;            // "day-01" .. "day-10"
  dayNumber: number;     // 1..10
  date: string;          // "2026-11-20"
  dateLabel: string;     // "11 月 20 日"
  weekday: string;       // "周五"
  title: string;         // 当日主题
  subtitle: string;      // 当日地理路线摘要
  mode: 'road' | 'flight' | 'mixed';
  photoCount: number;
  altitudeMin: number | null;
  altitudeMax: number | null;
  stopIds: string[];
}

export interface TripDataset {
  meta: {
    title: string;
    subtitle: string;
    englishTag: string;
    dateRange: string;
    heroPhotoUrl: string;
    totalDays: number;
    totalPhotos: number;
    totalStops: number;
    landAltitudeMin: number;
    landAltitudeMax: number;
    flightAltitudeMax: number;
    landDistanceKm: number;
    flightDistanceKm: number;
    tibetBounds: [[number, number], [number, number]]; // [[minLng, minLat], [maxLng, maxLat]]
  };
  days: TripDay[];
  stops: TripStop[];
  routes: {
    landCoordinates: [number, number][];             // [lng, lat][] 陆地实线
    outboundFlightCoordinates: [number, number][];   // 去程虚线
    returnFlightCoordinates: [number, number][];     // 返程虚线
  };
}
```

## 7. 静态部署与工程要求
- `vite.config.ts` 必须配置 `base: './'`，确保所有静态资源（含 `photos/full/*.jpg` 和 `photos/thumb/*.jpg`）使用相对路径，无论部署在域名根目录、GitHub Pages 子路径（`username.github.io/tibet-log/`），还是直接本地 `vite preview`，都能 100% 正常加载。
- 严格 TypeScript (`tsc --noEmit`) 与 `npm run build` 零错误零警告。
- 无外部后端依赖、无付费 API Key 依赖。
- 在 `README.md` 中清晰说明：如何修改 `src/data/trip-data.json` 补充日记与照片说明、如何本地预览、以及如何一键部署到 GitHub Pages / Vercel / Cloudflare Pages。
