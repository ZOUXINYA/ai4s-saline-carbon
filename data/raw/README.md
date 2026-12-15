# 原始数据文件说明

本目录只保存从论文公开表格中规范化得到的数据，不包含推测或补造值。

## table1_salt_ions.csv

- 来源：正文 Table 1，“Soil conductivity, salt ion concentrations, classification and grading”
- 行数：27 个样本
- 数值口径：每个样本的均值（不包含标准差）
- 单位：ECe 与 EC1:5 为 dS m⁻¹；K⁺ 与 Cl⁻ 为 mg kg⁻¹；Na⁺、Ca²⁺、Mg²⁺、SO₄²⁻、HCO₃⁻ + CO₃²⁻ 为 g kg⁻¹；ESP 为 %
- 空白 ESP：原文标注“–”，表示无法计算
- 分类标准化：Normal、Saline_I、Saline_II、Saline_III、Saline_IV

## table_s1_soil_properties.csv

- 来源：官方补充材料 Table S1
- 生成方式：scripts/extract-supplementary.ps1 直接解析 paper/supplementary-material.docx
- 行数：27 个样本
- 同时保留均值和标准差，字段名以 _mean 和 _sd 结尾
- 单位：pH 无量纲；SOM、TN、TP 为 g kg⁻¹；NH₄⁺-N、NO₃⁻-N、AP 为 mg kg⁻¹；CEC 为 cmol kg⁻¹；粉粒 + 黏粒为 %

## table_s2_collinearity.csv

- 来源：官方补充材料 Table S2
- 内容：EC1:5 与 6 组盐分离子指标的容忍度及方差膨胀因子（VIF）

## table_s3_r2_upper.csv

- 来源：官方补充材料 Table S3
- 内容：19 个变量的上三角 R² 矩阵（对角线与对角线右侧为有效值）
- 注意：表中为无方向的 R²，不能仅凭该表判断相关方向

## paper_reported_statistics.csv

- 来源：论文正文明确报告的关键统计量
- 用途：与重新计算结果对照，并重建 VPA 比例和机制证据
- 注意：该文件是人工转录的已发表结果，不代表本项目重新估计了相应模型

