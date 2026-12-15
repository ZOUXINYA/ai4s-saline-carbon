# 工作流调用记录

## 调用概况

- 调用日期：2026-12-15（Asia/Shanghai）
- 调用方式：Codex 读取并执行 skills/saline-maom-repro/SKILL.md
- 执行入口：scripts/run-analysis.ps1
- 浏览器分析页面：analysis/run-analysis.html
- 核心分析代码：analysis/analyze.js
- 图表生成代码：analysis/charts.js
- 运行状态：成功
- 机器可读清单：logs/run-manifest.json

执行命令：

~~~powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/run-analysis.ps1
~~~

## 调用过程

1. 读取 SKILL 中的输入规范、证据规则、分析步骤、质量门槛和输出清单。
2. 运行 scripts/build-dataset.ps1，把 5 份 CSV 打包为浏览器可读取的数据集。
3. 浏览器打开 analysis/run-analysis.html，调用 SalineAnalysis.runAnalysis。
4. 完成 27 个样本的合并、派生变量计算和 7 项数据质量门槛检查。
5. 计算 18 项指标的分组描述统计。
6. 计算 EC1:5、Ca²⁺ + Mg²⁺、Na⁺ 与 9 项土壤性质的 27 组 Pearson 相关、95% 置信区间、双侧 p 值和 BH-FDR q 值。
7. 用 6 个离子预测因子重新计算容忍度与 VIF，并与补充 Table S2 对照。
8. 对 7 个盐分/离子指标执行标准化 PCA。
9. 将补充 Table S3 的 19 × 19 上三角 R² 矩阵补全为对称矩阵，提取并排序 MAOM 与 18 个变量的关联强度。
10. 读取正文报告的 4 个 VPA 比例与关键统计量，单独标注为“重绘已发表结果”。
11. 调用 SalineCharts.renderAll 生成 5 张 SVG 图和 results/tables/chart-data.json。
12. 通过本机 Chrome DevTools 协议读取分析结果，按白名单路径写入项目文件并记录 SHA-256。

## 质量门槛结果

| 检查项 | 结果 |
|---|---|
| Table 1 行数 = 27 | 通过 |
| Table S1 行数 = 27 | 通过 |
| 样本编号唯一 | 通过 |
| 两表样本完全匹配 | 通过 |
| 必需数值列无缺失 | 通过 |
| 物理范围检查 | 通过 |
| 标准差非负 | 通过 |
| 盐分等级计数符合预期（2/4/8/8/5） | 通过 |
| Table S3 为 19 × 19 对称矩阵且 R² 位于 [0,1] | 通过 |
| 输出统计量不含 NaN/Infinity | 通过 |

## 运行中发现并修正的问题

1. 补充 Table S3 原始表实际为上三角矩阵，最初按“下三角”命名和解析导致质量门槛失败。已更正文件名为 table_s3_r2_upper.csv、更新 SKILL 和解析方向后通过校验。
2. BH-FDR 调整值最初写入了临时 q 字段，而导出列读取 q_value，导致 q 值为空。已修正目标字段并重跑，最终 27 个 q 值全部有效。
3. 最初的可视化器把 PC 数量变量误当成数组，触发 TypeError；改为 componentCount 后 PCA 正常生成。
4. 浏览器到 PowerShell 的大结果包回传在 Windows 环境下不稳定，最终改为通过 Chrome DevTools Protocol 读取隐藏结果节点，再由脚本写入文件；统计代码未改变。

这些问题均由质量门槛或重跑发现，没有手工改写统计结果。

## 主要复现结果

### 盐分与离子组成

- 公开样本共 27 个，盐分等级为：正常 2、轻度 4、中度 8、高度 8、极重 5。
- SO₄²⁻ 平均占比从正常土的 26.9% 上升到极重盐土的 56.4%；Ca²⁺ + Mg²⁺ 占比从 45.1% 降到 26.2%。
- 标准化 PCA 的 PC1 解释 66.91%，PC2 解释 14.77%，前两轴累计 81.68%。
- PC1 主要由 EC1:5（0.450）、Ca²⁺ + Mg²⁺（0.436）、SO₄²⁻（0.435）和 Cl⁻（0.415）正向负载；Na⁺ 主要负载于 PC2（0.793），说明 Na⁺ 是与主盐度轴不同的变异维度。

### 重新计算的关联

- 27 组 Pearson 检验中，原始 p < 0.05 的有 8 组；经 BH-FDR 校正后 q < 0.05 的有 6 组。
- FDR 校正后显著的 6 组均属于 EC1:5 或 Ca²⁺ + Mg²⁺：
  - 与 pH 负相关：r = −0.524 和 −0.597；
  - 与 NH₄⁺-N 正相关：r = 0.821 和 0.842；
  - 与粉粒 + 黏粒正相关：r = 0.645 和 0.697。
- Na⁺ 与 TN（r = −0.432，原始 p = 0.024）和 CEC（r = −0.413，原始 p = 0.032）负相关，但 FDR 校正后未保持显著（q = 0.094 和 0.110）。
- 与原文明确给出方向的 14 组关系进行对照，方向一致率为 14/14。

### VIF 对照

| 指标 | 均值重算 VIF | 已发表 Table S2 VIF | 绝对差 |
|---|---:|---:|---:|
| Ca²⁺ + Mg²⁺ | 12.54 | 12.09 | 0.45 |
| Na⁺ | 1.25 | 1.25 | 0.00 |
| K⁺ | 1.78 | 1.78 | 0.00 |
| SO₄²⁻ | 11.08 | 11.00 | 0.08 |
| HCO₃⁻ + CO₃²⁻ | 2.11 | 1.98 | 0.14 |
| Cl⁻ | 3.47 | 3.39 | 0.09 |

均值重算与已发表结果高度一致，均识别出 Ca²⁺ + Mg²⁺ 与 SO₄²⁻ 为高共线性指标。

### 已发表 MAOM 关联证据

补充 Table S3 中，与 MAOM 关联最强的变量依次为：

1. SOM：R² = 0.783
2. CEC：R² = 0.640
3. 粉粒 + 黏粒：R² = 0.601
4. TN：R² = 0.482
5. SUVA₂₈₀：R² = 0.440
6. SUVA₂₆₀：R² = 0.378
7. SUVA₂₅₄：R² = 0.349

该结果直接重绘自已发表 Table S3，不包含重新估计的模型，也不附加原表未提供的正负方向。

### VPA 已发表结果

- 环境因子：43.0%
- DOM 特征：23.9%
- 微生物性状：23.1%
- 盐离子：10.0%

以上数值转录自正文 Section 3.6，只用于重绘，不冒充本项目重新拟合。

## 输出文件

本次成功运行共生成 18 个文件：

- data/processed/validation-report.json
- data/processed/merged_27_samples.csv
- results/tables/descriptive_statistics.csv
- results/tables/recomputed_correlations.csv
- results/tables/sign_consistency_audit.csv
- results/tables/recomputed_vif.csv
- results/tables/vif_comparison.csv
- results/tables/pca_loadings.csv
- results/tables/pca_scores.csv
- results/tables/pca_variance.csv
- results/tables/maom_r2_ranking.csv
- results/tables/vpa_values.csv
- results/tables/chart-data.json
- results/figures/fig1_salinity_ion_profile.svg
- results/figures/fig2_recomputed_environment_heatmap.svg
- results/figures/fig3_vif_validation.svg
- results/figures/fig4_maom_evidence_ranking.svg
- results/figures/fig5_vpa_mechanism.svg

## 可复现边界

- 重新计算使用公开的 27 个样本均值，而非 90 个原始重复观测值。
- POM、MAOM、DOM 光谱、外酶和微生物代谢指标没有公开样本级数据。
- PLS-PM、随机森林、VPA、阈值元素比和微生物 CUE/kOM 未在本次运行中重估。
- 相关结果仅表示统计关联，不能作为因果证明。

