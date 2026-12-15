# 报告网站验证记录

## 验证环境

- 系统：Windows
- 浏览器：Chrome Headless（DevTools Protocol）与桌面/移动尺寸截图渲染
- 页面：docs/index.html
- 自动化脚本：scripts/test-report.ps1
- 验证日期：2026-12-15

## 自动交互测试结果

~~~json
{
  "title": "盐土碳转化 · 公开数据复现与证据审计",
  "heatCells": 27,
  "profileRows": 5,
  "vifRows": 6,
  "rankRowsInitial": 18,
  "galleryCards": 5,
  "evidencePanel": "published",
  "publishedPanel": "vpa",
  "rankRowsHigh": 5,
  "profileClass": "极重 IV",
  "mechanismActive": "2",
  "detailPairAfterClick": "Na⁺ × TN"
}
~~~

验证的交互包括：

- 证据边界页签切换到“已发表统计量重绘”
- 已发表 MAOM 视图切换到“VPA 变异解释”
- MAOM 排序筛选“强关联 R² ≥ 0.4”，从 18 行筛选为 5 行
- 盐分等级切换至极重 IV
- 机制路径切换至路径 3
- 相关热图点击 Na⁺ × TN 单元格并刷新详情面板

## 视觉检查

- 1440 px 桌面端首屏布局正常，标题、状态摘要与证据边界卡片无溢出。
- 390 px 手机端标题为三行，导航折叠为菜单按钮，操作按钮和指标卡无横向滚动。
- 5 张 SVG 图已在 1200 px 原尺寸下逐张检查，中文、图例、数值和脚注均清晰可读。
- 所有外部数据下载均复制到 docs/assets/downloads，Pages 子路径部署后不依赖仓库外文件。

## 全链路重跑结果

~~~text
ANALYSIS_OK: wrote 18 files
SUMMARY: n=27, correlations=27, raw p<0.05=8, BH q<0.05=6, sign consistency=14/14
REPORT_ASSETS_OK: copied 5 SVG figures, chart data, and 16 downloads into docs/assets.
REPORT_TEST_OK
~~~

