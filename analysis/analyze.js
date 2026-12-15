(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.SalineAnalysis = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const EXPECTED_N = 27;
  const CLASS_ORDER = ["Normal", "Saline_I", "Saline_II", "Saline_III", "Saline_IV"];
  const EXPECTED_CLASS_COUNTS = {
    Normal: 2,
    Saline_I: 4,
    Saline_II: 8,
    Saline_III: 8,
    Saline_IV: 5
  };

  const TABLE1_NUMERIC = [
    "ece_ds_m", "ec1_5_ds_m", "k_mg_kg", "na_g_kg", "ca_g_kg",
    "mg_g_kg", "so4_g_kg", "hco3_co3_g_kg", "cl_mg_kg", "esp_pct"
  ];

  const SOIL_VARIABLES = [
    { key: "ph_mean", label: "pH", short: "pH", unit: "—", group: "soil" },
    { key: "som_g_kg_mean", label: "SOM", short: "SOM", unit: "g kg⁻¹", group: "soil" },
    { key: "tn_g_kg_mean", label: "TN", short: "TN", unit: "g kg⁻¹", group: "soil" },
    { key: "tp_g_kg_mean", label: "TP", short: "TP", unit: "g kg⁻¹", group: "soil" },
    { key: "nh4_n_mg_kg_mean", label: "NH₄⁺-N", short: "NH₄⁺-N", unit: "mg kg⁻¹", group: "soil" },
    { key: "no3_n_mg_kg_mean", label: "NO₃⁻-N", short: "NO₃⁻-N", unit: "mg kg⁻¹", group: "soil" },
    { key: "ap_mg_kg_mean", label: "AP", short: "AP", unit: "mg kg⁻¹", group: "soil" },
    { key: "cec_cmol_kg_mean", label: "CEC", short: "CEC", unit: "cmol kg⁻¹", group: "soil" },
    { key: "silt_clay_pct_mean", label: "粉粒 + 黏粒", short: "粉粒+黏粒", unit: "%", group: "soil" }
  ];

  const DRIVERS = [
    { key: "ec1_5_ds_m", label: "EC1:5", short: "EC1:5", color: "#6f7f78" },
    { key: "ca_mg_g_kg", label: "Ca²⁺ + Mg²⁺", short: "Ca+Mg", color: "#5e946a" },
    { key: "na_g_kg", label: "Na⁺", short: "Na⁺", color: "#df6b52" }
  ];

  const DESCRIPTIVE_VARIABLES = [
    { key: "ece_ds_m", label: "ECe", unit: "dS m⁻¹" },
    { key: "ec1_5_ds_m", label: "EC1:5", unit: "dS m⁻¹" },
    { key: "ca_mg_g_kg", label: "Ca²⁺ + Mg²⁺", unit: "g kg⁻¹" },
    { key: "na_g_kg", label: "Na⁺", unit: "g kg⁻¹" },
    { key: "k_g_kg", label: "K⁺", unit: "g kg⁻¹" },
    { key: "so4_g_kg", label: "SO₄²⁻", unit: "g kg⁻¹" },
    { key: "hco3_co3_g_kg", label: "HCO₃⁻ + CO₃²⁻", unit: "g kg⁻¹" },
    { key: "cl_g_kg", label: "Cl⁻", unit: "g kg⁻¹" },
    { key: "esp_pct", label: "ESP", unit: "%" },
    { key: "ph_mean", label: "pH", unit: "—" },
    { key: "som_g_kg_mean", label: "SOM", unit: "g kg⁻¹" },
    { key: "tn_g_kg_mean", label: "TN", unit: "g kg⁻¹" },
    { key: "tp_g_kg_mean", label: "TP", unit: "g kg⁻¹" },
    { key: "nh4_n_mg_kg_mean", label: "NH₄⁺-N", unit: "mg kg⁻¹" },
    { key: "no3_n_mg_kg_mean", label: "NO₃⁻-N", unit: "mg kg⁻¹" },
    { key: "ap_mg_kg_mean", label: "AP", unit: "mg kg⁻¹" },
    { key: "cec_cmol_kg_mean", label: "CEC", unit: "cmol kg⁻¹" },
    { key: "silt_clay_pct_mean", label: "粉粒 + 黏粒", unit: "%" }
  ];

  const VIF_KEYS = [
    { key: "ca_mg_g_kg", id: "ca_mg", label: "Ca²⁺ + Mg²⁺" },
    { key: "na_g_kg", id: "na", label: "Na⁺" },
    { key: "k_g_kg", id: "k", label: "K⁺" },
    { key: "so4_g_kg", id: "so4", label: "SO₄²⁻" },
    { key: "hco3_co3_g_kg", id: "co3_hco3", label: "HCO₃⁻ + CO₃²⁻" },
    { key: "cl_g_kg", id: "cl", label: "Cl⁻" }
  ];

  const PCA_VARIABLES = [
    { key: "ec1_5_ds_m", label: "EC1:5" },
    { key: "ca_mg_g_kg", label: "Ca²⁺ + Mg²⁺" },
    { key: "na_g_kg", label: "Na⁺" },
    { key: "k_g_kg", label: "K⁺" },
    { key: "so4_g_kg", label: "SO₄²⁻" },
    { key: "hco3_co3_g_kg", label: "HCO₃⁻ + CO₃²⁻" },
    { key: "cl_g_kg", label: "Cl⁻" }
  ];

  const EXPECTED_SIGNS = {
    "ec1_5_ds_m|ph_mean": -1,
    "ec1_5_ds_m|som_g_kg_mean": 1,
    "ec1_5_ds_m|nh4_n_mg_kg_mean": 1,
    "ec1_5_ds_m|no3_n_mg_kg_mean": -1,
    "ec1_5_ds_m|tp_g_kg_mean": -1,
    "ec1_5_ds_m|silt_clay_pct_mean": 1,
    "ca_mg_g_kg|ph_mean": -1,
    "ca_mg_g_kg|nh4_n_mg_kg_mean": 1,
    "ca_mg_g_kg|no3_n_mg_kg_mean": -1,
    "ca_mg_g_kg|tp_g_kg_mean": -1,
    "ca_mg_g_kg|silt_clay_pct_mean": 1,
    "na_g_kg|tn_g_kg_mean": -1,
    "na_g_kg|cec_cmol_kg_mean": -1,
    "na_g_kg|silt_clay_pct_mean": -1
  };

  function num(value) {
    if (value === null || value === undefined || value === "") return null;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  function clamp(value, low, high) {
    return Math.max(low, Math.min(high, value));
  }

  function sum(values) {
    return values.reduce(function (acc, value) { return acc + value; }, 0);
  }

  function mean(values) {
    return values.length ? sum(values) / values.length : NaN;
  }

  function sampleSD(values) {
    if (values.length < 2) return NaN;
    const avg = mean(values);
    return Math.sqrt(sum(values.map(function (v) { return Math.pow(v - avg, 2); })) / (values.length - 1));
  }

  function quantile(values, probability) {
    if (!values.length) return NaN;
    const sorted = values.slice().sort(function (a, b) { return a - b; });
    const position = (sorted.length - 1) * probability;
    const lower = Math.floor(position);
    const upper = Math.ceil(position);
    if (lower === upper) return sorted[lower];
    return sorted[lower] + (sorted[upper] - sorted[lower]) * (position - lower);
  }

  function median(values) {
    return quantile(values, 0.5);
  }

  function csvEscape(value) {
    if (value === null || value === undefined) return "";
    const text = String(value);
    if (/[",\r\n]/.test(text)) return '"' + text.replace(/"/g, '""') + '"';
    return text;
  }

  function toCSV(rows, columns) {
    if (!columns) columns = rows.length ? Object.keys(rows[0]) : [];
    const lines = [columns.map(csvEscape).join(",")];
    rows.forEach(function (row) {
      lines.push(columns.map(function (column) { return csvEscape(row[column]); }).join(","));
    });
    return lines.join("\n") + "\n";
  }

  function round(value, digits) {
    if (value === null || value === undefined || !Number.isFinite(value)) return "";
    const factor = Math.pow(10, digits);
    return Math.round((value + Number.EPSILON) * factor) / factor;
  }

  function logGamma(x) {
    const coefficients = [
      676.5203681218851, -1259.1392167224028, 771.32342877765313,
      -176.61502916214059, 12.507343278686905, -0.13857109526572012,
      9.9843695780195716e-6, 1.5056327351493116e-7
    ];
    if (x < 0.5) return Math.log(Math.PI) - Math.log(Math.sin(Math.PI * x)) - logGamma(1 - x);
    const z = x - 1;
    let a = 0.99999999999980993;
    const t = z + 7.5;
    for (let i = 0; i < coefficients.length; i++) a += coefficients[i] / (z + i + 1);
    return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(a);
  }

  function betacf(a, b, x) {
    const MAXIT = 200;
    const EPS = 3e-12;
    const FPMIN = 1e-300;
    const qab = a + b;
    const qap = a + 1;
    const qam = a - 1;
    let c = 1;
    let d = 1 - qab * x / qap;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    d = 1 / d;
    let h = d;
    for (let m = 1; m <= MAXIT; m++) {
      const m2 = 2 * m;
      let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
      d = 1 + aa * d;
      if (Math.abs(d) < FPMIN) d = FPMIN;
      c = 1 + aa / c;
      if (Math.abs(c) < FPMIN) c = FPMIN;
      d = 1 / d;
      h *= d * c;
      aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
      d = 1 + aa * d;
      if (Math.abs(d) < FPMIN) d = FPMIN;
      c = 1 + aa / c;
      if (Math.abs(c) < FPMIN) c = FPMIN;
      d = 1 / d;
      const delta = d * c;
      h *= delta;
      if (Math.abs(delta - 1) < EPS) break;
    }
    return h;
  }

  function incompleteBeta(x, a, b) {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    const bt = Math.exp(logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(x) + b * Math.log(1 - x));
    if (x < (a + 1) / (a + b + 2)) return bt * betacf(a, b, x) / a;
    return 1 - bt * betacf(b, a, 1 - x) / b;
  }

  function studentTwoSidedP(r, n) {
    if (!Number.isFinite(r) || n <= 2) return NaN;
    const absR = Math.min(Math.abs(r), 1);
    if (absR >= 1) return 0;
    const df = n - 2;
    const t2 = absR * absR * df / (1 - absR * absR);
    const x = df / (df + t2);
    return clamp(incompleteBeta(x, df / 2, 0.5), 0, 1);
  }

  function pearson(xValues, yValues) {
    const pairs = [];
    for (let i = 0; i < Math.min(xValues.length, yValues.length); i++) {
      const x = num(xValues[i]);
      const y = num(yValues[i]);
      if (x !== null && y !== null) pairs.push([x, y]);
    }
    const n = pairs.length;
    if (n < 3) return { n: n, r: NaN, r2: NaN, p: NaN, ciLow: NaN, ciHigh: NaN, t: NaN };
    const xs = pairs.map(function (pair) { return pair[0]; });
    const ys = pairs.map(function (pair) { return pair[1]; });
    const mx = mean(xs);
    const my = mean(ys);
    let sxx = 0;
    let syy = 0;
    let sxy = 0;
    for (let i = 0; i < n; i++) {
      const dx = xs[i] - mx;
      const dy = ys[i] - my;
      sxx += dx * dx;
      syy += dy * dy;
      sxy += dx * dy;
    }
    if (sxx === 0 || syy === 0) return { n: n, r: NaN, r2: NaN, p: NaN, ciLow: NaN, ciHigh: NaN, t: NaN };
    const r = clamp(sxy / Math.sqrt(sxx * syy), -1, 1);
    const p = studentTwoSidedP(r, n);
    const z = Math.atanh(clamp(r, -0.999999999, 0.999999999));
    const se = 1 / Math.sqrt(n - 3);
    return {
      n: n,
      r: r,
      r2: r * r,
      p: p,
      ciLow: Math.tanh(z - 1.96 * se),
      ciHigh: Math.tanh(z + 1.96 * se),
      t: r * Math.sqrt((n - 2) / Math.max(1e-15, 1 - r * r))
    };
  }

  function bhAdjust(items, pKey, qKey) {
    const targetKey = qKey || "q";
    const indexed = items.map(function (item, index) { return { item: item, index: index, p: num(item[pKey]) }; })
      .filter(function (entry) { return entry.p !== null && Number.isFinite(entry.p); })
      .sort(function (a, b) { return a.p - b.p; });
    const m = indexed.length;
    let running = 1;
    for (let i = m - 1; i >= 0; i--) {
      running = Math.min(running, indexed[i].p * m / (i + 1));
      items[indexed[i].index][targetKey] = clamp(running, 0, 1);
    }
    return items;
  }

  function correlationMatrix(rows, keys) {
    return keys.map(function (xKey) {
      return keys.map(function (yKey) {
        return pearson(rows.map(function (row) { return row[xKey]; }), rows.map(function (row) { return row[yKey]; })).r;
      });
    });
  }

  function invertMatrix(matrix) {
    const n = matrix.length;
    const augmented = matrix.map(function (row, i) {
      return row.concat(Array.from({ length: n }, function (_, j) { return i === j ? 1 : 0; }));
    });
    for (let col = 0; col < n; col++) {
      let pivot = col;
      for (let row = col + 1; row < n; row++) {
        if (Math.abs(augmented[row][col]) > Math.abs(augmented[pivot][col])) pivot = row;
      }
      if (Math.abs(augmented[pivot][col]) < 1e-12) throw new Error("Singular matrix while computing VIF");
      if (pivot !== col) {
        const temp = augmented[col];
        augmented[col] = augmented[pivot];
        augmented[pivot] = temp;
      }
      const divisor = augmented[col][col];
      for (let j = 0; j < 2 * n; j++) augmented[col][j] /= divisor;
      for (let row = 0; row < n; row++) {
        if (row === col) continue;
        const factor = augmented[row][col];
        for (let j = 0; j < 2 * n; j++) augmented[row][j] -= factor * augmented[col][j];
      }
    }
    return augmented.map(function (row) { return row.slice(n); });
  }

  function jacobiEigen(input) {
    const n = input.length;
    const a = input.map(function (row) { return row.slice(); });
    const vectors = Array.from({ length: n }, function (_, i) {
      return Array.from({ length: n }, function (_, j) { return i === j ? 1 : 0; });
    });
    const maxIterations = 100 * n * n;
    for (let iteration = 0; iteration < maxIterations; iteration++) {
      let p = 0;
      let q = 1;
      let maxOffDiagonal = 0;
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          const value = Math.abs(a[i][j]);
          if (value > maxOffDiagonal) {
            maxOffDiagonal = value;
            p = i;
            q = j;
          }
        }
      }
      if (maxOffDiagonal < 1e-12) break;
      const phi = 0.5 * Math.atan2(2 * a[p][q], a[q][q] - a[p][p]);
      const c = Math.cos(phi);
      const s = Math.sin(phi);
      const app = a[p][p];
      const aqq = a[q][q];
      const apq = a[p][q];
      for (let k = 0; k < n; k++) {
        if (k === p || k === q) continue;
        const akp = a[k][p];
        const akq = a[k][q];
        a[k][p] = a[p][k] = c * akp - s * akq;
        a[k][q] = a[q][k] = s * akp + c * akq;
      }
      a[p][p] = c * c * app - 2 * s * c * apq + s * s * aqq;
      a[q][q] = s * s * app + 2 * s * c * apq + c * c * aqq;
      a[p][q] = a[q][p] = 0;
      for (let k = 0; k < n; k++) {
        const vkp = vectors[k][p];
        const vkq = vectors[k][q];
        vectors[k][p] = c * vkp - s * vkq;
        vectors[k][q] = s * vkp + c * vkq;
      }
    }
    return {
      values: a.map(function (row, i) { return row[i]; }),
      vectors: vectors
    };
  }

  function pca(rows, variables) {
    const keys = variables.map(function (variable) { return variable.key; });
    const matrix = rows.map(function (row) {
      return keys.map(function (key) { return num(row[key]); });
    });
    const means = keys.map(function (_, j) { return mean(matrix.map(function (row) { return row[j]; })); });
    const sds = keys.map(function (_, j) {
      const values = matrix.map(function (row) { return row[j]; });
      return sampleSD(values);
    });
    const z = matrix.map(function (row) {
      return row.map(function (value, j) { return (value - means[j]) / sds[j]; });
    });
    const corr = keys.map(function (_, i) {
      return keys.map(function (_, j) {
        return sum(z.map(function (row) { return row[i] * row[j]; })) / (z.length - 1);
      });
    });
    const eigen = jacobiEigen(corr);
    const order = eigen.values.map(function (value, index) { return { value: value, index: index }; })
      .sort(function (a, b) { return b.value - a.value; });
    const componentCount = order.length;
    const vectors = order.map(function (entry) {
      let vector = keys.map(function (_, rowIndex) { return eigen.vectors[rowIndex][entry.index]; });
      let maxIndex = 0;
      vector.forEach(function (value, index) { if (Math.abs(value) > Math.abs(vector[maxIndex])) maxIndex = index; });
      if (vector[maxIndex] < 0) vector = vector.map(function (value) { return -value; });
      return vector;
    });
    const totalVariance = sum(order.map(function (entry) { return Math.max(0, entry.value); }));
    const scores = z.map(function (row, sampleIndex) {
      return Array.from({ length: componentCount }, function (_, componentIndex) {
        return sum(row.map(function (value, variableIndex) { return value * vectors[componentIndex][variableIndex]; }));
      });
    });
    return {
      variables: variables,
      means: means,
      sds: sds,
      correlation: corr,
      eigenvalues: order.map(function (entry) { return entry.value; }),
      vectors: vectors,
      scores: scores,
      variance: order.map(function (entry, index) {
        const eigenvalue = Math.max(0, entry.value);
        return {
          component: "PC" + (index + 1),
          eigenvalue: eigenvalue,
          variancePct: totalVariance ? 100 * eigenvalue / totalVariance : 0,
          cumulativePct: 0
        };
      })
    };
  }

  function validateAndMerge(datasets) {
    const classCounts = {};
    CLASS_ORDER.forEach(function (name) { classCounts[name] = 0; });
    const table1 = datasets.table1.map(function (raw) {
      const row = { sample: String(raw.sample).trim(), classification: String(raw.classification).trim() };
      TABLE1_NUMERIC.forEach(function (key) { row[key] = num(raw[key]); });
      if (row.classification in classCounts) classCounts[row.classification]++;
      return row;
    });
    const tableS1 = datasets.tableS1.map(function (raw) {
      const row = { sample: String(raw.sample).trim() };
      Object.keys(raw).forEach(function (key) {
        if (key !== "sample") row[key] = num(raw[key]);
      });
      return row;
    });
    const duplicateTable1 = findDuplicates(table1.map(function (row) { return row.sample; }));
    const duplicateTableS1 = findDuplicates(tableS1.map(function (row) { return row.sample; }));
    const s1Map = new Map(tableS1.map(function (row) { return [row.sample, row]; }));
    const t1Set = new Set(table1.map(function (row) { return row.sample; }));
    const unmatchedTable1 = table1.filter(function (row) { return !s1Map.has(row.sample); }).map(function (row) { return row.sample; });
    const unmatchedTableS1 = tableS1.filter(function (row) { return !t1Set.has(row.sample); }).map(function (row) { return row.sample; });
    const merged = table1.map(function (row) {
      const soil = s1Map.get(row.sample) || {};
      const out = Object.assign({}, row, soil, { sample: row.sample });
      out.ca_mg_g_kg = out.ca_g_kg + out.mg_g_kg;
      out.k_g_kg = out.k_mg_kg / 1000;
      out.cl_g_kg = out.cl_mg_kg / 1000;
      out.total_measured_ions_g_kg = out.ca_mg_g_kg + out.na_g_kg + out.k_g_kg + out.so4_g_kg + out.hco3_co3_g_kg + out.cl_g_kg;
      out.ca_mg_share_pct = 100 * out.ca_mg_g_kg / out.total_measured_ions_g_kg;
      out.na_share_pct = 100 * out.na_g_kg / out.total_measured_ions_g_kg;
      out.so4_share_pct = 100 * out.so4_g_kg / out.total_measured_ions_g_kg;
      out.cl_share_pct = 100 * out.cl_g_kg / out.total_measured_ions_g_kg;
      out.ca_mg_to_na_ratio = out.na_g_kg > 0 ? out.ca_mg_g_kg / out.na_g_kg : null;
      out.esp_available = out.esp_pct !== null;
      return out;
    });
    const requiredNumeric = [
      "ece_ds_m", "ec1_5_ds_m", "k_mg_kg", "na_g_kg", "ca_g_kg", "mg_g_kg", "so4_g_kg",
      "hco3_co3_g_kg", "cl_mg_kg", "ph_mean", "som_g_kg_mean", "tn_g_kg_mean", "tp_g_kg_mean",
      "nh4_n_mg_kg_mean", "no3_n_mg_kg_mean", "ap_mg_kg_mean", "cec_cmol_kg_mean", "silt_clay_pct_mean"
    ];
    const missingRequired = [];
    merged.forEach(function (row) {
      requiredNumeric.forEach(function (key) {
        if (row[key] === null || !Number.isFinite(row[key])) missingRequired.push(row.sample + ":" + key);
      });
    });
    const rangeIssues = [];
    merged.forEach(function (row) {
      if (!(row.ece_ds_m > 0)) rangeIssues.push(row.sample + ":ece_ds_m");
      if (!(row.ec1_5_ds_m > 0)) rangeIssues.push(row.sample + ":ec1_5_ds_m");
      if (row.ph_mean < 7 || row.ph_mean > 9) rangeIssues.push(row.sample + ":ph_mean");
      ["k_mg_kg", "na_g_kg", "ca_g_kg", "mg_g_kg", "so4_g_kg", "hco3_co3_g_kg", "cl_mg_kg"].forEach(function (key) {
        if (row[key] < 0) rangeIssues.push(row.sample + ":" + key);
      });
      if (!(row.cec_cmol_kg_mean > 0)) rangeIssues.push(row.sample + ":cec");
      if (!(row.silt_clay_pct_mean > 0 && row.silt_clay_pct_mean < 100)) rangeIssues.push(row.sample + ":silt_clay");
    });
    const sdIssues = [];
    tableS1.forEach(function (row) {
      Object.keys(row).forEach(function (key) {
        if (key.endsWith("_sd") && row[key] < 0) sdIssues.push(row.sample + ":" + key);
      });
    });
    const classCountsMatch = CLASS_ORDER.every(function (name) { return classCounts[name] === EXPECTED_CLASS_COUNTS[name]; });
    const status = table1.length === EXPECTED_N && tableS1.length === EXPECTED_N && merged.length === EXPECTED_N &&
      duplicateTable1.length === 0 && duplicateTableS1.length === 0 && unmatchedTable1.length === 0 &&
      unmatchedTableS1.length === 0 && missingRequired.length === 0 && rangeIssues.length === 0 &&
      sdIssues.length === 0 && classCountsMatch ? "passed" : "failed";
    const report = {
      status: status,
      generatedBy: "skills/saline-maom-repro/SKILL.md",
      nTable1: table1.length,
      nTableS1: tableS1.length,
      nMerged: merged.length,
      expectedN: EXPECTED_N,
      duplicateTable1: duplicateTable1,
      duplicateTableS1: duplicateTableS1,
      unmatchedTable1: unmatchedTable1,
      unmatchedTableS1: unmatchedTableS1,
      missingRequired: missingRequired,
      rangeIssues: rangeIssues,
      sdIssues: sdIssues,
      classCounts: classCounts,
      expectedClassCounts: EXPECTED_CLASS_COUNTS,
      gates: {
        rowCounts: table1.length === EXPECTED_N && tableS1.length === EXPECTED_N,
        uniqueIds: duplicateTable1.length === 0 && duplicateTableS1.length === 0,
        allMatched: unmatchedTable1.length === 0 && unmatchedTableS1.length === 0,
        completeRequiredValues: missingRequired.length === 0,
        rangesValid: rangeIssues.length === 0,
        sdNonNegative: sdIssues.length === 0,
        salinityClassCounts: classCountsMatch
      }
    };
    if (status !== "passed") throw new Error("Data validation failed: " + JSON.stringify(report.gates));
    return { merged: merged, report: report };
  }

  function findDuplicates(values) {
    const seen = new Set();
    const duplicates = new Set();
    values.forEach(function (value) {
      if (seen.has(value)) duplicates.add(value);
      seen.add(value);
    });
    return Array.from(duplicates);
  }

  function describeRows(rows, scope) {
    return DESCRIPTIVE_VARIABLES.map(function (variable) {
      const values = rows.map(function (row) { return num(row[variable.key]); }).filter(function (value) { return value !== null; });
      return {
        scope: scope,
        variable: variable.key,
        label: variable.label,
        unit: variable.unit,
        n: values.length,
        mean: mean(values),
        sd: sampleSD(values),
        median: median(values),
        q1: quantile(values, 0.25),
        q3: quantile(values, 0.75),
        min: Math.min.apply(null, values),
        max: Math.max.apply(null, values)
      };
    });
  }

  function computeDescriptives(merged) {
    const rows = describeRows(merged, "All");
    CLASS_ORDER.forEach(function (className) {
      const subset = merged.filter(function (row) { return row.classification === className; });
      rows.push.apply(rows, describeRows(subset, className));
    });
    return rows;
  }

  function computeCorrelations(merged) {
    const rows = [];
    DRIVERS.forEach(function (driver) {
      SOIL_VARIABLES.forEach(function (soil) {
        const stat = pearson(
          merged.map(function (row) { return row[driver.key]; }),
          merged.map(function (row) { return row[soil.key]; })
        );
        rows.push({
          driver: driver.key,
          driver_label: driver.label,
          soil_property: soil.key,
          soil_label: soil.label,
          unit: soil.unit,
          n: stat.n,
          r: stat.r,
          r2: stat.r2,
          t: stat.t,
          p_value: stat.p,
          ci95_low: stat.ciLow,
          ci95_high: stat.ciHigh,
          q_value: null,
          significant_raw: stat.p < 0.05,
          significant_fdr: false,
          provenance: "recomputed_from_table1_and_table_s1"
        });
      });
    });
    bhAdjust(rows, "p_value", "q_value");
    rows.forEach(function (row) {
      row.significant_fdr = row.q_value < 0.05;
      row.direction = row.r > 0 ? "positive" : row.r < 0 ? "negative" : "zero";
    });
    return rows;
  }

  function auditSigns(correlations) {
    const lookup = new Map();
    correlations.forEach(function (row) { lookup.set(row.driver + "|" + row.soil_property, row); });
    return Object.keys(EXPECTED_SIGNS).map(function (pairKey) {
      const parts = pairKey.split("|");
      const row = lookup.get(pairKey);
      const expected = EXPECTED_SIGNS[pairKey];
      const actualSign = row.r > 0 ? 1 : row.r < 0 ? -1 : 0;
      return {
        driver: parts[0],
        driver_label: row.driver_label,
        soil_property: parts[1],
        soil_label: row.soil_label,
        expected_direction: expected > 0 ? "positive" : "negative",
        recomputed_r: row.r,
        p_value: row.p_value,
        q_value: row.q_value,
        status: actualSign === expected ? "consistent_direction" : "opposite_direction",
        significant_raw: row.p_value < 0.05
      };
    });
  }

  function computeVif(merged, publishedRows) {
    const keys = VIF_KEYS.map(function (item) { return item.key; });
    const corr = correlationMatrix(merged, keys);
    const inverse = invertMatrix(corr);
    const recomputed = VIF_KEYS.map(function (item, index) {
      const vif = inverse[index][index];
      return {
        ion: item.id,
        label: item.label,
        vif: vif,
        tolerance: 1 / vif,
        high_collinearity: vif > 10,
        provenance: "recomputed_from_27_sample_means"
      };
    });
    const publishedMap = new Map(publishedRows.map(function (row) { return [row.ion, row]; }));
    const comparison = recomputed.map(function (row) {
      const published = publishedMap.get(row.ion);
      const publishedVif = published ? num(published.vif) : null;
      const publishedTolerance = published ? num(published.tolerance) : null;
      return {
        ion: row.ion,
        label: row.label,
        recomputed_vif: row.vif,
        published_vif: publishedVif,
        vif_abs_diff: publishedVif === null ? null : Math.abs(row.vif - publishedVif),
        recomputed_tolerance: row.tolerance,
        published_tolerance: publishedTolerance,
        tolerance_abs_diff: publishedTolerance === null ? null : Math.abs(row.tolerance - publishedTolerance),
        both_high_vif: row.vif > 10 && publishedVif > 10,
        provenance: "comparison_recomputed_vs_table_s2"
      };
    });
    return { recomputed: recomputed, comparison: comparison, correlation: corr };
  }

  function parsePublishedMatrix(tableS3) {
    const columns = Object.keys(tableS3[0]).filter(function (key) { return key !== "variable"; });
    const rowNames = tableS3.map(function (row) { return row.variable; });
    if (columns.length !== rowNames.length) throw new Error("Published R2 matrix is not square");
    const n = columns.length;
    const matrix = Array.from({ length: n }, function () { return Array(n).fill(null); });
    for (let i = 0; i < n; i++) {
      for (let j = i; j < n; j++) {
        const value = num(tableS3[i][columns[j]]);
        if (value === null) throw new Error("Missing upper-triangle R2 at " + i + "," + j);
        matrix[i][j] = value;
        matrix[j][i] = value;
      }
      matrix[i][i] = 1;
    }
    let symmetric = true;
    let inRange = true;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if (Math.abs(matrix[i][j] - matrix[j][i]) > 1e-12) symmetric = false;
        if (matrix[i][j] < -1e-12 || matrix[i][j] > 1 + 1e-12) inRange = false;
      }
      if (Math.abs(matrix[i][i] - 1) > 1e-12) inRange = false;
    }
    if (!symmetric || !inRange || n !== 19) throw new Error("Published R2 matrix validation failed");
    return { variables: columns, matrix: matrix, symmetric: symmetric, inRange: inRange };
  }

  function computeMaomRanking(matrixData) {
    const index = matrixData.variables.indexOf("MAOM");
    if (index < 0) throw new Error("MAOM not found in R2 matrix");
    return matrixData.variables.map(function (variable, variableIndex) {
      return {
        variable: variable,
        r2: matrixData.matrix[index][variableIndex],
        sqrt_r2: Math.sqrt(matrixData.matrix[index][variableIndex])
      };
    }).filter(function (row) { return row.variable !== "MAOM"; })
      .sort(function (a, b) { return b.r2 - a.r2; })
      .map(function (row, rankIndex) {
        return {
          rank: rankIndex + 1,
          variable: row.variable,
          r2: row.r2,
          sqrt_r2: row.sqrt_r2,
          provenance: "replotted_from_published_table_s3"
        };
      });
  }

  function computePca(merged) {
    const result = pca(merged, PCA_VARIABLES);
    let cumulative = 0;
    result.variance.forEach(function (row) {
      cumulative += row.variancePct;
      row.cumulativePct = cumulative;
    });
    const loadingRows = PCA_VARIABLES.map(function (variable, variableIndex) {
      const row = {
        variable: variable.key,
        label: variable.label,
        mean: result.means[variableIndex],
        sd: result.sds[variableIndex]
      };
      result.variance.forEach(function (component, componentIndex) {
        row[component.component.toLowerCase() + "_loading"] = result.vectors[componentIndex][variableIndex];
        row[component.component.toLowerCase() + "_component_correlation"] = result.vectors[componentIndex][variableIndex] * Math.sqrt(Math.max(0, component.eigenvalue));
      });
      return row;
    });
    const scoreRows = merged.map(function (sample, sampleIndex) {
      const row = { sample: sample.sample, classification: sample.classification };
      result.variance.forEach(function (component, componentIndex) {
        row[component.component.toLowerCase()] = result.scores[sampleIndex][componentIndex];
      });
      return row;
    });
    return { raw: result, loadings: loadingRows, scores: scoreRows, variance: result.variance };
  }

  function buildChartData(merged, descriptives, correlations, signAudit, vif, pcaResult, matrixData, maomRanking, reportedRows) {
    const vpa = reportedRows.filter(function (row) { return row.category === "vpa"; }).map(function (row) {
      return {
        category: row.variable_x,
        label: ({
          environmental_factors: "环境因子",
          DOM_characteristics: "DOM 特征",
          microbial_traits: "微生物性状",
          salt_ions: "盐离子"
        })[row.variable_x] || row.variable_x,
        value: num(row.value),
        unit: "%",
        source: row.source_location,
        provenance: "replotted_from_published_text"
      };
    });
    return {
      meta: {
        title: "盐土碳转化的公开数据复现",
        paperDoi: "10.1016/j.still.2026.107589",
        sampleCount: merged.length,
        recomputedScope: "27-sample public means from Table 1 + Table S1",
        publishedScope: "Table S2, Table S3 and reported statistics from paper text"
      },
      drivers: DRIVERS,
      soilVariables: SOIL_VARIABLES,
      mergedSamples: merged,
      salinityClassCounts: CLASS_ORDER.map(function (name) { return { class: name, count: merged.filter(function (row) { return row.classification === name; }).length }; }),
      ionProfiles: CLASS_ORDER.map(function (name) {
        const subset = merged.filter(function (row) { return row.classification === name; });
        return {
          class: name,
          n: subset.length,
          caMg: mean(subset.map(function (row) { return row.ca_mg_share_pct; })),
          na: mean(subset.map(function (row) { return row.na_share_pct; })),
          so4: mean(subset.map(function (row) { return row.so4_share_pct; })),
          cl: mean(subset.map(function (row) { return row.cl_share_pct; })),
          other: mean(subset.map(function (row) { return 100 - row.ca_mg_share_pct - row.na_share_pct - row.so4_share_pct - row.cl_share_pct; }))
        };
      }),
      correlations: correlations,
      signAudit: signAudit,
      vifRecomputed: vif.recomputed,
      vifComparison: vif.comparison,
      pcaLoadings: pcaResult.loadings,
      pcaVariance: pcaResult.variance,
      publishedR2Variables: matrixData.variables,
      publishedR2Matrix: matrixData.matrix,
      maomRanking: maomRanking,
      vpa: vpa,
      reportedEvidence: reportedRows
    };
  }

  function runAnalysis(datasets) {
    if (!datasets || !Array.isArray(datasets.table1)) throw new Error("Dataset bundle is missing");
    const validated = validateAndMerge(datasets);
    const merged = validated.merged;
    const descriptives = computeDescriptives(merged);
    const correlations = computeCorrelations(merged);
    const signAudit = auditSigns(correlations);
    const vif = computeVif(merged, datasets.tableS2);
    const pcaResult = computePca(merged);
    const matrixData = parsePublishedMatrix(datasets.tableS3);
    const maomRanking = computeMaomRanking(matrixData);
    const vpaValues = datasets.paperReported.filter(function (row) { return row.category === "vpa"; }).map(function (row) {
      return {
        category: row.variable_x,
        label: ({
          environmental_factors: "环境因子",
          DOM_characteristics: "DOM 特征",
          microbial_traits: "微生物性状",
          salt_ions: "盐离子"
        })[row.variable_x] || row.variable_x,
        value: num(row.value),
        unit: row.unit_or_scale,
        source: row.source_location,
        provenance: "replotted_from_published_text"
      };
    });
    const chartData = buildChartData(
      merged, descriptives, correlations, signAudit, vif, pcaResult, matrixData, maomRanking, datasets.paperReported
    );

    const descriptiveColumns = ["scope", "variable", "label", "unit", "n", "mean", "sd", "median", "q1", "q3", "min", "max"];
    const correlationColumns = [
      "driver", "driver_label", "soil_property", "soil_label", "unit", "n", "r", "r2", "t",
      "p_value", "ci95_low", "ci95_high", "q_value", "significant_raw", "significant_fdr", "direction", "provenance"
    ];
    const mergedColumns = [
      "sample", "classification", "ece_ds_m", "ec1_5_ds_m", "k_mg_kg", "na_g_kg", "ca_g_kg", "mg_g_kg",
      "so4_g_kg", "hco3_co3_g_kg", "cl_mg_kg", "esp_pct", "ph_mean", "ph_sd", "som_g_kg_mean", "som_g_kg_sd",
      "tn_g_kg_mean", "tn_g_kg_sd", "tp_g_kg_mean", "tp_g_kg_sd", "nh4_n_mg_kg_mean", "nh4_n_mg_kg_sd",
      "no3_n_mg_kg_mean", "no3_n_mg_kg_sd", "ap_mg_kg_mean", "ap_mg_kg_sd", "cec_cmol_kg_mean", "cec_cmol_kg_sd",
      "silt_clay_pct_mean", "silt_clay_pct_sd", "ca_mg_g_kg", "k_g_kg", "cl_g_kg", "total_measured_ions_g_kg",
      "ca_mg_share_pct", "na_share_pct", "so4_share_pct", "cl_share_pct", "ca_mg_to_na_ratio", "esp_available"
    ];

    const files = {};
    files["data/processed/validation-report.json"] = JSON.stringify(validated.report, null, 2) + "\n";
    files["data/processed/merged_27_samples.csv"] = toCSV(merged, mergedColumns);
    files["results/tables/descriptive_statistics.csv"] = toCSV(descriptives, descriptiveColumns);
    files["results/tables/recomputed_correlations.csv"] = toCSV(correlations, correlationColumns);
    files["results/tables/sign_consistency_audit.csv"] = toCSV(signAudit, [
      "driver", "driver_label", "soil_property", "soil_label", "expected_direction", "recomputed_r",
      "p_value", "q_value", "status", "significant_raw"
    ]);
    files["results/tables/recomputed_vif.csv"] = toCSV(vif.recomputed, ["ion", "label", "vif", "tolerance", "high_collinearity", "provenance"]);
    files["results/tables/vif_comparison.csv"] = toCSV(vif.comparison, [
      "ion", "label", "recomputed_vif", "published_vif", "vif_abs_diff", "recomputed_tolerance",
      "published_tolerance", "tolerance_abs_diff", "both_high_vif", "provenance"
    ]);
    const pcaLoadingColumns = ["variable", "label", "mean", "sd"].concat(
      pcaResult.variance.flatMap(function (row) {
        const key = row.component.toLowerCase();
        return [key + "_loading", key + "_component_correlation"];
      })
    );
    const pcaScoreColumns = ["sample", "classification"].concat(pcaResult.variance.map(function (row) { return row.component.toLowerCase(); }));
    files["results/tables/pca_loadings.csv"] = toCSV(pcaResult.loadings, pcaLoadingColumns);
    files["results/tables/pca_scores.csv"] = toCSV(pcaResult.scores, pcaScoreColumns);
    files["results/tables/pca_variance.csv"] = toCSV(pcaResult.variance, ["component", "eigenvalue", "variancePct", "cumulativePct"]);
    files["results/tables/maom_r2_ranking.csv"] = toCSV(maomRanking, ["rank", "variable", "r2", "sqrt_r2", "provenance"]);
    files["results/tables/vpa_values.csv"] = toCSV(vpaValues, ["category", "label", "value", "unit", "source", "provenance"]);
    files["results/tables/chart-data.json"] = JSON.stringify(chartData, null, 2) + "\n";

    const summary = {
      validation: validated.report.status,
      n: merged.length,
      correlations: correlations.length,
      rawSignificant: correlations.filter(function (row) { return row.significant_raw; }).length,
      fdrSignificant: correlations.filter(function (row) { return row.significant_fdr; }).length,
      signAuditConsistent: signAudit.filter(function (row) { return row.status === "consistent_direction"; }).length,
      signAuditTotal: signAudit.length,
      highVifRecomputed: vif.recomputed.filter(function (row) { return row.high_collinearity; }).map(function (row) { return row.label; }),
      pcaPc1Variance: pcaResult.variance[0].variancePct,
      pcaPc2Variance: pcaResult.variance[1].variancePct,
      maomTopVariables: maomRanking.slice(0, 6)
    };

    return {
      files: files,
      summary: summary,
      data: {
        validation: validated.report,
        merged: merged,
        descriptive: descriptives,
        correlations: correlations,
        signAudit: signAudit,
        vifRecomputed: vif.recomputed,
        vifComparison: vif.comparison,
        pca: pcaResult,
        publishedMatrix: matrixData,
        maomRanking: maomRanking,
        vpa: vpaValues,
        chartData: chartData
      }
    };
  }

  return {
    runAnalysis: runAnalysis,
    utilities: {
      mean: mean,
      sampleSD: sampleSD,
      median: median,
      quantile: quantile,
      pearson: pearson,
      bhAdjust: bhAdjust,
      invertMatrix: invertMatrix,
      jacobiEigen: jacobiEigen,
      toCSV: toCSV,
      round: round
    }
  };
});
