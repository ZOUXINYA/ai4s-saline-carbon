# 盐土碳转化的公开数据复现

**AI4S（AI for Science）数据分析、可视化与可复现工作流项目**

- 在线报告：https://zouxinya.github.io/ai4s-saline-carbon/
- GitHub 仓库：https://github.com/ZOUXINYA/ai4s-saline-carbon

本项目复现 Yang 等（2027）发表于 *Soil & Tillage Research* 的盐土 MAOM 研究，重点回答：仅使用公开的 27 个样本均值表和已发表统计量，能够重新验证什么？哪些结论仍依赖未公开的原始数据？

![报告网站预览](docs/preview.png)

## 项目亮点

- **真实科研问题**：盐碱农田中 Ca²⁺/Mg²⁺、Na⁺与矿物结合态有机质（MAOM）的关系。
- **自建可复用 SKILL**：skills/saline-maom-repro/SKILL.md 定义输入规范、分析步骤、证据规则、质量门槛和输出格式。
- **实际调用工作流**：分析页面与脚本真实读取公开 CSV，生成 10 份统计表、5 张 SVG 和结构化 JSON。
- **透明证据分层**：严格区分“公开均值重算”与“已发表统计量重绘”。
- **可交互报告站**：提供热图点击、VIF 切换、盐分等级筛选、MAOM 排序筛选、VPA 视图、机制路径与原图预览。

## 核心结果

| 结果 | 数值 |
|---|---|
| 公开样本 | 27 |
| 数据质量门槛 | 7 / 7 通过 |
| Pearson 检验 | 27 组 |
| 原始 p < 0.05 | 8 组 |
| BH-FDR q < 0.05 | 6 组 |
| 与原文明确方向一致 | 14 / 14 |
| PCA 前两轴累计解释率 | 81.68% |
| 高共线性指标 | Ca²⁺ + Mg²⁺（VIF 12.54）、SO₄²⁻（VIF 11.08） |
| MAOM 最强关联变量 | SOM（R² 0.783）、CEC（0.640）、粉粒 + 黏粒（0.601） |

## 数据来源

论文：

Yang Y., Lu R., Wu Y., Wang Z., Xu W., Wang Z., Megharaj M., Tian H., He W. **Calcium and magnesium favor mineral-associated organic matter accrual in calcareous saline arable soils.** *Soil & Tillage Research*, 2027, 267: 107589.

DOI: https://doi.org/10.1016/j.still.2026.107589

论文数据可用性声明：**Data will be made available on request.**

因此本项目只使用：

- 正文 Table 1 的 27 个样本均值
- 官方补充材料 Table S1–S3
- 论文正文明确报告的统计量和 VPA 比例

## 可复现边界

### 可以重新计算

- 盐分等级和离子相对组成
- 3 个盐分驱动因子 × 9 项土壤性质的 Pearson 相关、95% CI、p 与 BH-FDR q
- 6 个离子预测因子的容忍度与 VIF
- 7 个盐分/离子指标的标准化 PCA

### 只能重绘已发表结果

- 补充 Table S2 的已发表 VIF
- 补充 Table S3 的 19 × 19 R² 矩阵与 MAOM 关联排序
- 正文报告的环境 43.0%、DOM 23.9%、微生物 23.1%、盐离子 10.0% VPA 比例

### 无法独立重估

- 样本级 POM、MAOM 与 DOM 光谱
- 四种外酶、MBC / MBN / MBP、微生物 CUE 与 kOM
- PLS-PM、随机森林、VPA 和阈值元素比模型

## 复现步骤

环境要求：Windows PowerShell + Chrome 或 Edge，无需安装 Python、Node.js 或第三方包。

在项目根目录执行：

~~~powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/run-analysis.ps1
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/build-report-site.ps1
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/test-report.ps1
~~~

三条命令分别完成：

1. 调用 SKILL 对应分析器，生成 18 个结果文件并写入运行清单；
2. 把 SVG、图表数据、SKILL 与可下载表格打包到 docs；
3. 使用真实浏览器验证交互图表、筛选器和来源切换。

也可以直接打开 analysis/run-analysis.html 查看分析运行器，或打开 docs/index.html 浏览报告网站。

## 目录结构

~~~text
ai4s-saline-carbon/
├── README.md
├── research-plan.md
├── paper/
│   └── README.md              # 含论文引用、DOI 与本地资料说明
├── skills/
│   └── saline-maom-repro/
│       └── SKILL.md
├── data/
│   ├── raw/
│   └── processed/
├── analysis/
│   ├── run-analysis.html
│   ├── analyze.js
│   ├── charts.js
│   └── runner.js
├── results/
│   ├── figures/
│   └── tables/
├── logs/
│   ├── skill-invocation.md
│   └── run-manifest.json
├── report/
│   └── analysis-report.md
├── scripts/
│   ├── extract-supplementary.ps1
│   ├── build-dataset.ps1
│   ├── run-analysis.ps1
│   ├── build-report-site.ps1
│   └── test-report.ps1
└── docs/
    ├── index.html
    ├── styles.css
    ├── app.js
    └── assets/
~~~

## 报告网站

- 本地入口：[docs/index.html](docs/index.html)
- 完整分析报告：[report/analysis-report.md](report/analysis-report.md)
- 工作流定义：[skills/saline-maom-repro/SKILL.md](skills/saline-maom-repro/SKILL.md)
- 调用记录：[logs/skill-invocation.md](logs/skill-invocation.md)

## 学术说明

本项目是一个公开数据可复现性审计，不代表原作者团队对结果的认可。所有相关关系均不使用因果措辞；三条机制路径明确标注为原文提出的解释框架，仍需原始观测和实验验证。论文 PDF 与补充材料 Word 仅作为本地核对副本，不纳入公开仓库；公开仓库保存论文引用、DOI、官方补充材料地址及规范化后的 CSV 数据。

