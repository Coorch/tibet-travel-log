# 雪域十日

以地图、海拔剖面和照片串起藏东南与山南的十日行程。叙事游记随阅读切换站点，全屏地图支持按日期、往返航班和高海拔站点探索。灯箱可连续浏览全程照片，并定位到单张照片的拍摄坐标。

## 本地运行

在项目根目录执行：

```sh
npm ci
npm run dev
```

交付前运行 `npm run typecheck && npm run build`。构建前会自动运行 `scripts/verify-assets.mjs`，逐项检查行程引用的高清图、缩略图（当前 98 张照片，共 196 个文件）及封面。缺少文件时，构建会列出对应字段和路径并退出。请将 `public/photos/` 中的原图和缩略图随项目纳入版本管理，或在构建前将它们复制到相同位置。构建结果在 `dist/`，用 `npm run preview` 检查生产版本。

## 编辑行程与照片

内容入口为 `src/data/trip-data.json`，字段定义见 `src/types/trip.ts`。

- 编辑 `meta` 里的标题、封面、总数、距离与陆地视图范围。封面和照片使用相对路径，例如 `photos/full/img_7999.jpg`。
- 在 `days` 修改每日标题、摘要和有序的 `stopIds`。在 `stops` 修改站名、行政区、时间范围、海拔与 `note` 游记正文。
- 在站点的 `photos` 数组中补充可选的 `caption`。新增照片时分别将高清图、缩略图放入 `public/photos/full/` 和 `public/photos/thumb/`，填写唯一 ID、尺寸、比例、拍摄信息与两个 URL。
- 增删站点或照片后，同步更新所属日期、统计数、极值标记、封面和路线。路线坐标按行进时间排列，格式为 WGS-84 的 `[经度, 纬度]`。推算位置保留 `gpsEstimated: true`。曲线采用陆地站点平均海拔，极点和谷底采用实测端值。

## 静态部署

发布整个 `dist/` 目录，保留 `assets/` 和 `photos/` 的相对位置。Vite 使用 `base: './'`，支持部署到仓库名称对应的子目录。

- **GitHub Pages**：在仓库的 Settings → Pages 选择 GitHub Actions。构建步骤运行 `npm ci`、`npm run build`，用 Pages 的上传和部署步骤发布 `dist/` artifact。
- **Vercel**：导入仓库，选择 Vite，构建命令填 `npm run build`，输出目录填 `dist`。
- **Cloudflare Pages**：创建 Pages 项目并连接仓库，构建命令填 `npm run build`，输出目录填 `dist`。也可使用 Direct Upload 上传已构建的目录。

地图通过 HTTPS 读取 Esri World Topo Map（暗夜滤镜 / 原色地形）与 Esri World Imagery（卫星影像）公共栅格瓦片，无需 API Key。照片与行程数据随站点发布。瓦片服务不可达时保留路线与站点，设备缺少 WebGL 时使用可选站的坐标简图。
