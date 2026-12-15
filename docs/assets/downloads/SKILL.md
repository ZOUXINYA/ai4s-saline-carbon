---
name: saline-maom-repro
description: Reproduce and audit the public-data salinity, salt-ion, soil-property, and MAOM evidence from Yang et al. (2027, Soil & Tillage Research 267, 107589). Use for this project's data validation, correlation, VIF, PCA, R² evidence ranking, VPA reporting, figures, website tables, and reproducibility checks. Do not use its outputs to claim raw-data re-estimation of PLS-PM, random forest, enzyme, or microbial-efficiency models.
metadata:
  short-description: Public-data reproducibility workflow for saline-soil MAOM evidence
---

# Salt-Affected Soil MAOM Reproducibility Workflow

## Purpose

Recompute what the published 27-sample summary tables legitimately support, audit the original paper's salinity–ion–MAOM evidence, and expose what cannot be verified without restricted raw data.

Core paper:

- Yu Yang et al. (2027). Calcium and magnesium favor mineral-associated organic matter accrual in calcareous saline arable soils. Soil & Tillage Research, 267, 107589.
- DOI: 10.1016/j.still.2026.107589
- Study area: Yarkant River Basin, Xinjiang, China
- Public sample count: 27 after excluding three extreme saline-sodic samples (BC8–BC10)

## Non-Negotiable Evidence Rules

1. Separate outputs into two provenance modes:
   - **Recomputed**: calculated from the merged 27-sample means in Table 1 and Table S1.
   - **Replotted published**: transcribed from Table S2, Table S3, or the paper text; never label this as re-estimated from raw observations.
2. Treat the public Table 1 and Table S1 values as sample means, not biological replicates. Do not invent replicate-level values.
3. Do not claim causal effects from Pearson correlations, VIF, PCA, or the published path model. Use association language.
4. Do not claim significance when p ≥ 0.05. Distinguish raw p values from multiple-testing-adjusted q values.
5. Do not claim to have recomputed PLS-PM, random forest, VPA, ecoenzymatic vector metrics, CUE, kOM, DOM spectra, or POM/MAOM sample-level models. Their raw observations are not public.
6. Keep original units in raw files. Convert units only in derived outputs and state the conversion.
7. Every figure and web claim must carry its provenance mode and source table.

## Required Inputs

Read these files from the project root:

- data/raw/table1_salt_ions.csv — 27 rows; Table 1 sample means and salinity class
- data/raw/table_s1_soil_properties.csv — 27 rows; Table S1 means and SDs
- data/raw/table_s2_collinearity.csv — 6 rows; published tolerance and VIF
- data/raw/table_s3_r2_upper.csv — 19 data rows; published 19-variable upper-triangle R² matrix
- data/raw/paper_reported_statistics.csv — paper-reported r, R², p, and VPA values
- paper/README.md — citation, DOI, data availability, and official supplementary-material URL; local PDF/DOCX copies are optional verification artifacts and are not required to run the committed analysis

### Table 1 fields

sample, ece_ds_m, ec1_5_ds_m, k_mg_kg, na_g_kg, ca_g_kg, mg_g_kg, so4_g_kg, hco3_co3_g_kg, cl_mg_kg, esp_pct, classification.

Expected classification counts:

- Normal: 2
- Saline_I: 4
- Saline_II: 8
- Saline_III: 8
- Saline_IV: 5

Blank esp_pct is valid and means “not calculable” as marked by “–” in the paper.

### Table S1 fields

Each soil property has a *_mean and *_sd column:

- pH: ph_mean, ph_sd
- SOM: som_g_kg_mean, som_g_kg_sd
- TN: tn_g_kg_mean, tn_g_kg_sd
- TP: tp_g_kg_mean, tp_g_kg_sd
- NH4+-N: nh4_n_mg_kg_mean, nh4_n_mg_kg_sd
- NO3−-N: no3_n_mg_kg_mean, no3_n_mg_kg_sd
- AP: ap_mg_kg_mean, ap_mg_kg_sd
- CEC: cec_cmol_kg_mean, cec_cmol_kg_sd
- Silt + clay: silt_clay_pct_mean, silt_clay_pct_sd

## Step 1 — Ingest and Validate

1. Parse every numeric field as a finite number; reject empty values in required analysis columns.
2. Trim whitespace from sample IDs and verify uniqueness in both sample-level tables.
3. Validate row counts: Table 1 = 27, Table S1 = 27.
4. Merge by sample ID with an inner join. Fail if the merged sample count is not 27 or any ID is unmatched.
5. Validate classification counts against the expected vector above.
6. Validate physical ranges:
   - ECe > 0 and EC1:5 > 0
   - pH between 7 and 9
   - all ions ≥ 0
   - CEC > 0
   - 0 < silt_clay_pct < 100
7. Confirm SD values are non-negative. Do not treat SD as replicate count.
8. Generate data/processed/validation-report.json with counts, unmatched IDs, range checks, missing counts, and status.

## Step 2 — Deterministic Derived Variables

Create data/processed/merged_27_samples.csv. Preserve all raw columns and add:

- ca_mg_g_kg = ca_g_kg + mg_g_kg
- k_g_kg = k_mg_kg / 1000
- cl_g_kg = cl_mg_kg / 1000
- total_measured_ions_g_kg = ca_mg_g_kg + na_g_kg + k_g_kg + so4_g_kg + hco3_co3_g_kg + cl_g_kg
- ca_mg_share_pct = 100 × ca_mg_g_kg / total_measured_ions_g_kg
- na_share_pct = 100 × na_g_kg / total_measured_ions_g_kg
- so4_share_pct = 100 × so4_g_kg / total_measured_ions_g_kg
- cl_share_pct = 100 × cl_g_kg / total_measured_ions_g_kg
- ca_mg_to_na_ratio = ca_mg_g_kg / na_g_kg when na_g_kg > 0
- esp_available = false when esp_pct is blank, otherwise true

Never silently replace missing ESP. Use an explicit availability flag.

## Step 3 — Descriptive Analysis

For the whole dataset and separately by salinity class, compute n, mean, SD, median, Q1, Q3, minimum, and maximum for:

- EC1:5, ECe, Ca2+ + Mg2+, Na+, K+, SO4²−, HCO3− + CO3²−, Cl−, ESP
- pH, SOM, TN, TP, NH4+-N, NO3−-N, AP, CEC, silt + clay

Use sample SD (n − 1 denominator). Write results to results/tables/descriptive_statistics.csv.

## Step 4 — Recomputed Association Matrix

Compute Pearson correlations for these salinity drivers:

- ec1_5_ds_m
- ca_mg_g_kg
- na_g_kg

against:

- ph_mean, som_g_kg_mean, tn_g_kg_mean, tp_g_kg_mean, nh4_n_mg_kg_mean, no3_n_mg_kg_mean, ap_mg_kg_mean, cec_cmol_kg_mean, silt_clay_pct_mean

For each pair report n = 27, r, R² = r², two-sided p value, 95% confidence interval, and BH-FDR q value across the 27 tests.

Use the exact two-sided t test with df = n − 2 for Pearson r. Report a warning when |r| > 0.9 or when a variable has zero variance.

Write results/tables/recomputed_correlations.csv.

Consistency audit:

- Compare signs with the original paper where the paper explicitly states a direction, especially Ca2+/Mg2+ positive with NH4+-N and silt + clay, negative with pH, TP and SR; Na+ negative with CEC and silt + clay.
- Mark each comparison as consistent, inconsistent, or not directly comparable. Do not hide mismatches caused by use of sample means.

## Step 5 — Collinearity Audit

Use six ion predictors on the 27 standardized sample means:

- ca_mg_g_kg, na_g_kg, k_g_kg, so4_g_kg, hco3_co3_g_kg, cl_g_kg

Compute the predictor correlation matrix, invert it, and set VIF_j = diagonal_j of the inverse correlation matrix. Tolerance_j = 1 / VIF_j.

Write:

- results/tables/recomputed_vif.csv
- results/tables/vif_comparison.csv containing recomputed values, Table S2 published values, and absolute differences

Classification rule: VIF > 10 is high collinearity; tolerance < 0.1 is high redundancy. Explain that agreement in direction is the goal; exact values can differ because the public data contain means rather than full observations.

## Step 6 — Standardized PCA

Perform PCA on seven standardized variables:

- EC1:5, Ca2+ + Mg2+, Na+, K+, SO4²−, HCO3− + CO3²−, Cl−

Center and scale each variable to unit variance. Compute eigenvalues and eigenvectors with a deterministic symmetric Jacobi routine. Orient each component so its largest absolute loading is positive.

Outputs:

- results/tables/pca_loadings.csv
- results/tables/pca_scores.csv
- results/tables/pca_variance.csv

Interpret only PC1 and PC2 when their cumulative variance is meaningful; report every retained component's variance percentage.

## Step 7 — Published R² Matrix Evidence

Read table_s3_r2_upper.csv, fill the upper triangle from the supplied values, mirror it to the lower triangle, and set the diagonal to 1. Validate:

- matrix is 19 × 19
- all values are within [0, 1]
- diagonal equals 1
- mirrored matrix is symmetric

Extract the MAOM row, excluding MAOM itself, sort descending, and write results/tables/maom_r2_ranking.csv with rank, variable, R2, and sqrt_R2.

Use the label “Replotted from published Table S3” everywhere. Do not attach signs or p values that are absent from Table S3.

## Step 8 — Replot Published Summary Evidence

From paper_reported_statistics.csv:

- select the four VPA rows and write results/tables/vpa_values.csv
- preserve the paper-reported MAOM–Ca2+/Mg2+ r = 0.381, p < 0.001 and other key statistics
- mark these outputs with provenance = replotted_published

Do not merge these rows into recomputed_correlations.csv.

## Step 9 — Required Figures

Generate reproducible vector graphics plus structured chart data:

1. **Fig. 1 — Salinity classes and ion fingerprint**
   - class counts and Ca2++Mg2+, Na+, SO4²−, Cl− relative shares
   - source/provenance: recomputed from Table 1; n = 27
   - output: results/figures/fig1_salinity_ion_profile.svg

2. **Fig. 2 — Recomputed salinity–soil-property heatmap**
   - 3 drivers × 9 soil properties; color = signed Pearson r; mark raw p < 0.05 and BH q < 0.05 differently
   - source/provenance: recomputed from Table 1 + Table S1; n = 27
   - output: results/figures/fig2_recomputed_environment_heatmap.svg

3. **Fig. 3 — Collinearity audit**
   - recomputed VIF vs published Table S2 VIF; threshold line at VIF = 10
   - source/provenance: dual-series comparison; label both series
   - output: results/figures/fig3_vif_validation.svg

4. **Fig. 4 — MAOM association ranking**
   - MAOM R² ranking from Table S3, with sqrt(R²) shown as association magnitude and no causal sign
   - source/provenance: replotted from published Table S3
   - output: results/figures/fig4_maom_evidence_ranking.svg

5. **Fig. 5 — VPA and mechanism evidence**
   - four published VPA percentages
   - three-path mechanism summary labeled as reported hypothesis/evidence, not newly estimated causal effects
   - output: results/figures/fig5_vpa_mechanism.svg

Figure rules:

- Use a white/transparent-safe background and legible labels at 360 px mobile width.
- Use a consistent semantic palette: Ca/Mg = warm green, Na = coral, SO4 = blue, neutral = charcoal, provenance tags = violet.
- Never encode significance by color alone; also use dot shape, asterisk, or text.
- Include n, unit, data source, and provenance in the subtitle or footnote.
- Write the exact plotted numbers to results/tables/chart-data.json.

## Step 10 — Quality Gates

Fail the run if any gate fails:

- merged sample count ≠ 27
- duplicate or unmatched sample IDs
- missing values in required numeric fields
- classification counts differ from expected
- Table S3 reconstructed matrix is not 19 × 19, not symmetric, or contains values outside [0, 1]
- any source file has zero rows
- a recomputed statistic is NaN or Infinity
- a figure or report claim lacks provenance

Warn, but do not fail, when:

- recomputed VIF differs numerically from Table S2 because means rather than raw replicates were used
- a recomputed correlation direction differs from a reported claim; surface this transparently in the audit
- published table rounding makes published r or R² differ in the third decimal place

## Step 11 — Report and Web Outputs

Write report/analysis-report.md and docs/index.html with:

1. scientific question and paper citation
2. data provenance and what is public vs restricted
3. workflow and analysis methods
4. data quality summary
5. recomputed results
6. replotted published evidence
7. what agrees, what differs, and why
8. limitations and non-reproducible models
9. reproduction steps and SKILL usage

Required website interactions:

- switch between recomputed and published evidence
- hover/click heatmap cells and bars for exact values
- filter MAOM ranking or salinity classes
- inspect the three hypothesized pathways
- open or download raw/processed CSV files

Never state or imply that mean-based recomputation replaces the authors' full raw-data analysis.

## Output Manifest

Expected after a successful run:

~~~text
data/processed/validation-report.json
data/processed/merged_27_samples.csv
results/tables/descriptive_statistics.csv
results/tables/recomputed_correlations.csv
results/tables/recomputed_vif.csv
results/tables/vif_comparison.csv
results/tables/pca_loadings.csv
results/tables/pca_scores.csv
results/tables/pca_variance.csv
results/tables/maom_r2_ranking.csv
results/tables/vpa_values.csv
results/tables/chart-data.json
results/figures/fig1_salinity_ion_profile.svg
results/figures/fig2_recomputed_environment_heatmap.svg
results/figures/fig3_vif_validation.svg
results/figures/fig4_maom_evidence_ranking.svg
results/figures/fig5_vpa_mechanism.svg
report/analysis-report.md
docs/index.html
logs/skill-invocation.md
~~~

## Reproducibility Commands

From the project root:

~~~powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/extract-supplementary.ps1
~~~

Then open analysis/run-analysis.html in a modern browser (or serve the project with any local static server) and run the workflow. The same deterministic analysis functions must power the published web report.

The SKILL is successful only if another person can rerun the workflow on the committed CSV files and obtain the same tables, figures, quality-gate status, provenance labels, and limitations.

