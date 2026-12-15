(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.SalineCharts = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const INK = "#173b34";
  const MUTED = "#687872";
  const LIGHT = "#fbfaf6";
  const LINE = "#d9d6ca";
  const CA = "#5e946a";
  const NA = "#df6b52";
  const SO4 = "#4f78c4";
  const CL = "#d5a547";
  const OTHER = "#c8c7bc";
  const VIOLET = "#7766b0";
  const FONT = "'Microsoft YaHei','PingFang SC','Noto Sans SC',Arial,sans-serif";

  const CLASS_LABELS = {
    Normal: "正常",
    Saline_I: "轻度 I",
    Saline_II: "中度 II",
    Saline_III: "高度 III",
    Saline_IV: "极重 IV"
  };

  const VARIABLE_LABELS = {
    "EC1:5": "EC1:5",
    "Ca2+Mg2+": "Ca²⁺ + Mg²⁺",
    "Na+": "Na⁺",
    SOM: "SOM",
    POM: "POM",
    DOM: "DOM",
    SUVA254: "SUVA₂₅₄",
    SUVA260: "SUVA₂₆₀",
    SUVA280: "SUVA₂₈₀",
    SR: "S_R",
    pH: "pH",
    TN: "TN",
    NH4N: "NH₄⁺-N",
    NO3N: "NO₃⁻-N",
    TP: "TP",
    AP: "AP",
    CEC: "CEC",
    SiltClay: "粉粒 + 黏粒"
  };

  function esc(value) {
    return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&apos;");
  }

  function fmt(value, digits) {
    if (!Number.isFinite(value)) return "—";
    return Number(value).toFixed(digits === undefined ? 2 : digits);
  }

  function text(x, y, value, attributes) {
    return "<text x='" + x + "' y='" + y + "' " + (attributes || "") + ">" + esc(value) + "</text>";
  }

  function line(x1, y1, x2, y2, attributes) {
    return "<line x1='" + x1 + "' y1='" + y1 + "' x2='" + x2 + "' y2='" + y2 + "' " + (attributes || "") + "/>";
  }

  function rect(x, y, width, height, rx, fill, extra) {
    return "<rect x='" + x + "' y='" + y + "' width='" + width + "' height='" + height + "' rx='" + rx + "' fill='" + fill + "' " + (extra || "") + "/>";
  }

  function circle(cx, cy, r, fill, extra) {
    return "<circle cx='" + cx + "' cy='" + cy + "' r='" + r + "' fill='" + fill + "' " + (extra || "") + "/>";
  }

  function wrapText(value, maxChars) {
    const result = [];
    const raw = String(value);
    for (let i = 0; i < raw.length; i += maxChars) result.push(raw.slice(i, i + maxChars));
    return result;
  }

  function shell(width, height, title, description, body) {
    return "<?xml version='1.0' encoding='UTF-8'?>\n" +
      "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 " + width + " " + height + "' width='" + width + "' height='" + height + "' role='img' aria-labelledby='svg-title svg-desc'>" +
      "<title id='svg-title'>" + esc(title) + "</title><desc id='svg-desc'>" + esc(description) + "</desc>" +
      "<defs>" +
      "<filter id='shadow' x='-20%' y='-20%' width='140%' height='140%'><feDropShadow dx='0' dy='6' stdDeviation='10' flood-color='#173b34' flood-opacity='.08'/></filter>" +
      "<linearGradient id='headerAccent' x1='0' x2='1'><stop offset='0' stop-color='#153c35'/><stop offset='1' stop-color='#70a26f'/></linearGradient>" +
      "<marker id='arrow' viewBox='0 0 10 10' refX='8' refY='5' markerWidth='7' markerHeight='7' orient='auto-start-reverse'><path d='M 0 0 L 10 5 L 0 10 z' fill='#64837a'/></marker>" +
      "</defs>" +
      "<style>" +
      "text{font-family:" + FONT + ";fill:" + INK + ";}" +
      ".title{font-size:32px;font-weight:800;letter-spacing:-.6px}.subtitle{font-size:13px;fill:" + MUTED + ";}" +
      ".section-title{font-size:18px;font-weight:750}.small{font-size:11px;fill:" + MUTED + "}.tiny{font-size:10px;fill:" + MUTED + "}" +
      ".label{font-size:12px;font-weight:650}.value{font-size:12px;font-weight:750}.mono{font-family:Consolas,'SFMono-Regular',monospace}" +
      ".panel{fill:#fffdf8;stroke:" + LINE + ";stroke-width:1}" +
      "</style>" +
      rect(0, 0, width, height, 0, LIGHT) +
      rect(0, 0, width, 8, 0, "url(#headerAccent)") +
      body +
      "</svg>";
  }

  function heading(title, subtitle, badge) {
    return text(64, 65, title, "class='title'") +
      text(64, 96, subtitle, "class='subtitle'") +
      "<g>" + rect(1200 - 64 - badge.length * 7.2 - 28, 44, badge.length * 7.2 + 28, 28, 14, "#e8f0df") +
      text(1200 - 64 - 14, 62, badge, "text-anchor='end' class='small' style='font-weight:700;fill:#4f7652'") + "</g>";
  }

  function mixColor(a, b, t) {
    function hex(value) { return [parseInt(value.slice(1, 3), 16), parseInt(value.slice(3, 5), 16), parseInt(value.slice(5, 7), 16)]; }
    const ca = hex(a);
    const cb = hex(b);
    const c = ca.map(function (v, i) { return Math.round(v + (cb[i] - v) * t); });
    return "#" + c.map(function (v) { return v.toString(16).padStart(2, "0"); }).join("");
  }

  function correlationColor(r) {
    const value = Math.max(-1, Math.min(1, Number(r) || 0));
    return value >= 0 ? mixColor("#f4f1e9", "#de684e", value) : mixColor("#f4f1e9", "#4e77bf", Math.abs(value));
  }

  function renderFig1(chartData) {
    const W = 1200;
    const H = 720;
    const counts = chartData.salinityClassCounts;
    const profiles = chartData.ionProfiles;
    let body = heading(
      "盐分等级与离子指纹",
      "27 个公开样本 · 盐分等级计数与实测离子相对组成 · 重新计算自 Table 1",
      "RECOMPUTED · n = 27"
    );

    body += rect(64, 142, 330, 500, 18, "#fffdf8", "class='panel' filter='url(#shadow)'");
    body += text(92, 183, "盐分等级分布", "class='section-title'");
    body += text(92, 205, "按原论文分类标准", "class='small'");

    const barBase = 566;
    const barMax = 310;
    const maxCount = Math.max.apply(null, counts.map(function (row) { return row.count; }));
    const colors = ["#b8c4b8", "#e8cf74", "#e5ad5e", "#de8160", "#c95345"];
    counts.forEach(function (row, index) {
      const x = 104 + index * 55;
      const h = row.count / maxCount * barMax;
      body += rect(x, barBase - h, 34, h, 8, colors[index]);
      body += text(x + 17, barBase - h - 10, row.count, "text-anchor='middle' class='value'");
      body += text(x + 17, barBase + 21, CLASS_LABELS[row.class].replace(" ", ""), "text-anchor='middle' class='tiny'");
    });
    body += line(92, barBase, 366, barBase, "stroke='" + LINE + "' stroke-width='1'");
    body += text(92, 621, "合计 27 个样本", "class='small'");

    body += rect(416, 142, 720, 500, 18, "#fffdf8", "class='panel' filter='url(#shadow)'");
    body += text(446, 183, "主要离子相对组成", "class='section-title'");
    body += text(446, 205, "组内样本均值 · 按实测离子总量归一化", "class='small'");
    const legend = [
      { label: "Ca²⁺+Mg²⁺", color: CA }, { label: "Na⁺", color: NA },
      { label: "SO₄²⁻", color: SO4 }, { label: "Cl⁻", color: CL }, { label: "其他", color: OTHER }
    ];
    legend.forEach(function (item, index) {
      const lx = 446 + index * 120;
      body += rect(lx, 228, 11, 11, 3, item.color);
      body += text(lx + 18, 238, item.label, "class='small'");
    });

    profiles.forEach(function (row, index) {
      const y = 278 + index * 62;
      body += text(446, y + 20, CLASS_LABELS[row.class], "class='label'");
      body += text(446, y + 37, "n=" + row.n, "class='tiny'");
      const barX = 548;
      const barW = 520;
      const barH = 29;
      const values = [
        { value: row.caMg, color: CA, label: "Ca+Mg" },
        { value: row.na, color: NA, label: "Na" },
        { value: row.so4, color: SO4, label: "SO4" },
        { value: row.cl, color: CL, label: "Cl" },
        { value: Math.max(0, row.other), color: OTHER, label: "其他" }
      ];
      let cursor = barX;
      body += "<clipPath id='bar-clip-" + index + "'><rect x='" + barX + "' y='" + y + "' width='" + barW + "' height='" + barH + "' rx='8'/></clipPath>";
      body += "<g clip-path='url(#bar-clip-" + index + ")'>";
      values.forEach(function (segment) {
        const width = Math.max(0, segment.value) / 100 * barW;
        body += rect(cursor, y, width + 0.5, barH, 0, segment.color);
        if (width > 42) {
          const textColor = segment.color === CL || segment.color === OTHER || segment.color === CA ? INK : "#ffffff";
          body += text(cursor + width / 2, y + 19, fmt(segment.value, 1) + "%", "text-anchor='middle' class='tiny' style='fill:" + textColor + ";font-weight:700'");
        }
        cursor += width;
      });
      body += "</g>";
    });

    body += text(64, 682, "数据来源：Yang et al. (2027), Table 1；K⁺ 与 Cl⁻ 由 mg kg⁻¹ 换算为 g kg⁻¹ 后参与组成计算。", "class='tiny'");
    body += text(1136, 682, "Provenance: recomputed", "text-anchor='end' class='tiny'");

    return shell(W, H, "盐分等级与离子指纹", "27 个公开样本的盐分等级计数和主要离子相对组成。", body);
  }

  function renderFig2(chartData) {
    const W = 1200;
    const H = 730;
    const drivers = chartData.drivers;
    const soils = chartData.soilVariables;
    const correlations = chartData.correlations;
    const lookup = new Map(correlations.map(function (row) { return [row.driver + "|" + row.soil_property, row]; }));
    let body = heading(
      "盐水驱动因子与土壤性质的重新关联",
      "27 个公开样本均值 · Pearson r · 显著性与方向来自本项目重新计算",
      "RECOMPUTED · Table 1 + S1"
    );

    const left = 184;
    const top = 190;
    const cellW = 97;
    const cellH = 105;
    body += rect(64, 136, 1072, 478, 18, "#fffdf8", "class='panel' filter='url(#shadow)'");
    body += text(94, 171, "与盐分驱动因子的相关系数", "class='section-title'");

    soils.forEach(function (soil, columnIndex) {
      const cx = left + columnIndex * cellW + cellW / 2;
      const label = soil.short;
      body += "<text x='" + cx + "' y='224' text-anchor='start' class='label' transform='rotate(-34 " + cx + " 224)'>" + esc(label) + "</text>";
    });

    drivers.forEach(function (driver, rowIndex) {
      const y = top + rowIndex * cellH + 32;
      body += text(168, y + cellH / 2 - 2, driver.label, "text-anchor='end' class='label'");
      body += text(168, y + cellH / 2 + 15, driver.short + " · 重新计算", "text-anchor='end' class='tiny'");
      soils.forEach(function (soil, columnIndex) {
        const row = lookup.get(driver.key + "|" + soil.key);
        const x = left + columnIndex * cellW;
        const fill = correlationColor(row.r);
        body += rect(x + 3, y + 3, cellW - 6, cellH - 6, 11, fill);
        const stars = (row.significant_raw ? "*" : "") + (row.significant_fdr ? "†" : "");
        const textColor = Math.abs(row.r) > 0.48 ? "#ffffff" : INK;
        body += text(x + cellW / 2, y + cellH / 2 + 4, fmt(row.r, 2), "text-anchor='middle' class='value' style='fill:" + textColor + ";font-size:14px'");
        if (stars) body += text(x + cellW / 2, y + cellH / 2 + 25, stars, "text-anchor='middle' class='small' style='fill:" + textColor + ";font-weight:800'");
      });
    });

    const rawCount = correlations.filter(function (row) { return row.significant_raw; }).length;
    const fdrCount = correlations.filter(function (row) { return row.significant_fdr; }).length;
    const audit = chartData.signAudit;
    const consistent = audit.filter(function (row) { return row.status === "consistent_direction"; }).length;

    body += text(96, 651, "图例", "class='small' style='font-weight:700;fill:" + INK + "'");
    body += rect(139, 641, 12, 12, 3, "#de684e");
    body += text(157, 651, "正相关", "class='small'");
    body += rect(214, 641, 12, 12, 3, "#4e77bf");
    body += text(232, 651, "负相关", "class='small'");
    body += text(304, 651, "* 原始 p < 0.05（" + rawCount + "/27）", "class='small'");
    body += text(490, 651, "† BH-FDR q < 0.05（" + fdrCount + "/27）", "class='small'");
    body += text(724, 651, "原文明确方向复核：" + consistent + "/" + audit.length + " 一致", "class='small' style='font-weight:700'");
    body += text(64, 699, "来源：Table 1 + Table S1；数值为样本均值的 Pearson r，相关不等于因果。", "class='tiny'");
    body += text(1136, 699, "Provenance: recomputed", "text-anchor='end' class='tiny'");
    return shell(W, H, "盐水驱动因子与土壤性质关联热图", "由 27 个公开样本均值重新计算的 Pearson 相关系数热图。", body);
  }

  function renderFig3(chartData) {
    const W = 1200;
    const H = 700;
    const rows = chartData.vifComparison;
    const maxValue = Math.max.apply(null, rows.flatMap(function (row) { return [row.published_vif, row.recomputed_vif]; }));
    const xMax = Math.max(15, Math.ceil(maxValue * 1.12));
    const left = 242;
    const right = 1080;
    const plotW = right - left;
    const scale = function (value) { return left + value / xMax * plotW; };
    let body = heading(
      "共线性审计：重新计算 vs 已发表结果",
      "6 个离子预测因子 · VIF > 10 表示高度共线 · 比较均值重算与补充 Table S2",
      "DUAL PROVENANCE"
    );
    body += rect(64, 136, 1072, 470, 18, "#fffdf8", "class='panel' filter='url(#shadow)'");
    body += text(94, 173, "方差膨胀因子 VIF", "class='section-title'");
    const legendY = 167;
    body += rect(780, legendY - 11, 14, 14, 4, "#9db1a1");
    body += text(802, legendY + 1, "已发表 Table S2", "class='small'");
    body += rect(938, legendY - 11, 14, 14, 4, "#e06d53");
    body += text(960, legendY + 1, "27 个样本均值重算", "class='small'");

    for (let tick = 0; tick <= xMax; tick += 5) {
      const x = scale(tick);
      body += line(x, 206, x, 540, "stroke='" + LINE + "' stroke-width='1'");
      body += text(x, 562, tick, "text-anchor='middle' class='small'");
    }
    const thresholdX = scale(10);
    body += line(thresholdX, 197, thresholdX, 548, "stroke='#c4483d' stroke-width='2' stroke-dasharray='7 6'");
    body += rect(thresholdX + 7, 188, 108, 22, 11, "#f8ddd6");
    body += text(thresholdX + 61, 203, "VIF = 10", "text-anchor='middle' class='tiny' style='fill:#a63e34;font-weight:800'");

    rows.forEach(function (row, index) {
      const y = 232 + index * 52;
      body += text(216, y + 11, row.label, "text-anchor='end' class='label'");
      const publishedW = row.published_vif / xMax * plotW;
      const recomputedW = row.recomputed_vif / xMax * plotW;
      body += rect(left, y - 14, publishedW, 13, 5, "#9db1a1");
      body += rect(left, y + 3, recomputedW, 13, 5, row.recomputed_vif > 10 ? "#e06d53" : "#eaa58f");
      body += text(left + publishedW + 7, y - 4, fmt(row.published_vif, 2), "class='tiny' style='fill:#496356;font-weight:700'");
      body += text(left + recomputedW + 7, y + 13, fmt(row.recomputed_vif, 2), "class='tiny' style='fill:#a84535;font-weight:700'");
    });

    const high = rows.filter(function (row) { return row.both_high_vif; }).map(function (row) { return row.label; });
    body += rect(92, 620, 1016, 46, 12, "#e9f1df");
    body += circle(118, 643, 6, CA);
    body += text(135, 648, "两组结果均显示高共线性： " + high.join("、") + "；Na⁺、K⁺、Cl⁻ 保持较低 VIF。", "class='label' style='fill:#365b3b'");
    body += text(64, 686, "来源：补充 Table S2 与 Table 1 的 27 个样本均值；样本均值会损失重复内变异，因此不要求与原文数值完全相同。", "class='tiny'");
    body += text(1136, 686, "Published + recomputed", "text-anchor='end' class='tiny'");
    return shell(W, H, "共线性审计图", "已发表 VIF 与基于 27 个样本均值重新计算 VIF 的对照。", body);
  }

  function renderFig4(chartData) {
    const W = 1200;
    const H = 850;
    const rows = chartData.maomRanking;
    const left = 284;
    const plotW = 650;
    const top = 178;
    const step = 31;
    let body = heading(
      "MAOM 关联证据排序",
      "补充 Table S3 的 R² 矩阵 · 18 个关联变量 · 条形长度 = √R²（关联强度，不含方向）",
      "REPLOTTED · Table S3"
    );
    body += rect(64, 136, 1072, 638, 18, "#fffdf8", "class='panel' filter='url(#shadow)'");
    body += text(94, 172, "与 MAOM 的已发表解释方差", "class='section-title'");
    body += text(94, 194, "前 6 位高亮；R² 无方向，不能把条形长度解释为促进或抑制。", "class='small'");
    body += text(left + plotW / 2, 219, "关联强度 √R²（= |r|）", "text-anchor='middle' class='small' style='font-weight:700'");

    [0, 0.25, 0.5, 0.75, 1].forEach(function (tick) {
      const x = left + tick * plotW;
      body += line(x, 232, x, 728, "stroke='" + LINE + "' stroke-width='1'");
      body += text(x, 750, tick === 0 ? "0" : fmt(tick, 2), "text-anchor='middle' class='small'");
    });

    rows.forEach(function (row, index) {
      const y = top + 50 + index * step;
      const label = VARIABLE_LABELS[row.variable] || row.variable;
      const width = row.sqrt_r2 * plotW;
      const color = index < 6 ? CA : index < 12 ? VIOLET : "#aeb7b1";
      const band = index < 6 ? "#eef5e8" : index < 12 ? "#f1eef8" : "transparent";
      if (band !== "transparent") body += rect(82, y - 19, 1036, 27, 7, band);
      body += text(left - 16, y, label, "text-anchor='end' class='label'");
      body += text(102, y, fmt(index + 1, 0).padStart(2, "0"), "class='tiny mono' style='fill:#9a9f99'");
      body += rect(left, y - 13, width, 16, 7, color);
      body += circle(left + width, y - 5, 5, "#fffdf8", "stroke='" + color + "' stroke-width='3'");
      body += text(left + width + 12, y, "R² = " + fmt(row.r2, 3), "class='tiny' style='font-weight:750;fill:" + INK + "'");
    });

    body += text(64, 805, "来源：Yang et al. (2027) 补充 Table S3；本图只重建已发表矩阵，不重新估计 MAOM 模型，也不附加原文未给出的正负方向。", "class='tiny'");
    body += text(1136, 805, "Provenance: replotted published", "text-anchor='end' class='tiny'");
    return shell(W, H, "MAOM 关联证据排序图", "基于补充 Table S3 的 MAOM 与 18 个变量的 R2 关联排序。", body);
  }

  function renderFig5(chartData) {
    const W = 1200;
    const H = 790;
    const vpa = chartData.vpa;
    const vpaColors = ["#5e946a", "#7766b0", "#d5a547", "#df6b52"];
    let body = heading(
      "从统计证据到三条机制路径",
      "左侧为已发表 VPA 结果的重新展示；右侧为原文解释框架，不是本项目重新估计的因果模型",
      "REPLOTTED + REPORTED"
    );

    body += rect(64, 142, 382, 520, 18, "#fffdf8", "class='panel' filter='url(#shadow)'");
    body += text(94, 181, "MAOM 变异的解释比例", "class='section-title'");
    body += text(94, 203, "方差分解分析（VPA）· 正文报告值", "class='small'");
    const chartX = 96;
    const chartW = 270;
    vpa.forEach(function (row, index) {
      const y = 252 + index * 86;
      body += text(chartX, y, row.label, "class='label'");
      body += text(432, y, fmt(row.value, 1) + "%", "text-anchor='end' class='value' style='fill:" + vpaColors[index] + "'");
      body += rect(chartX, y + 12, chartW, 16, 8, "#e9e6dd");
      body += rect(chartX, y + 12, row.value / 50 * chartW, 16, 8, vpaColors[index]);
    });
    body += rect(92, 588, 326, 52, 11, "#f4f0e4");
    body += text(108, 610, "口径说明", "class='tiny' style='font-weight:800;fill:" + INK + "'");
    body += text(108, 628, "VPA 数值来自原文 Section 3.6；公开数据不足以重跑。", "class='tiny'");

    body += rect(470, 142, 666, 520, 18, "#fffdf8", "class='panel' filter='url(#shadow)'");
    body += text(500, 181, "三条潜在促进路径与 Na⁺反向证据", "class='section-title'");
    body += text(500, 203, "Ca²⁺ / Mg²⁺ 为中心的二价阳离子路径", "class='small'");

    const paths = [
      {
        tag: "路径 1",
        title: "DOM 质量与矿物碳泵",
        detail: "芳香性、腐殖化、分子量↑ → 微生物分解抗性↑ 与矿物吸附↑",
        color: CA
      },
      {
        tag: "路径 2",
        title: "微生物碳泵与 CUE",
        detail: "C 限制↑、P 限制↓ → 微生物 CUE 与残体累积↑",
        color: VIOLET
      },
      {
        tag: "路径 3",
        title: "阳离子桥接",
        detail: "Ca²⁺ / Mg²⁺ 桥接 DOM 与微生物产物 → 矿物表面稳定化↑",
        color: SO4
      }
    ];
    paths.forEach(function (path, index) {
      const y = 226 + index * 104;
      body += rect(498, y, 602, 84, 14, "#f8f6ef", "stroke='" + LINE + "' stroke-width='1'");
      body += rect(516, y + 17, 86, 50, 12, path.color);
      body += text(559, y + 38, "Ca²⁺+Mg²⁺", "text-anchor='middle' class='tiny' style='fill:#fff;font-weight:800'");
      body += text(559, y + 55, path.tag, "text-anchor='middle' class='tiny' style='fill:#fff;opacity:.85'");
      body += line(612, y + 42, 648, y + 42, "stroke='#64837a' stroke-width='2' marker-end='url(#arrow)'");
      body += text(666, y + 31, path.title, "class='label'");
      body += text(666, y + 53, path.detail, "class='small'");
      body += line(1014, y + 42, 1050, y + 42, "stroke='#64837a' stroke-width='2' marker-end='url(#arrow)'");
      body += rect(1054, y + 18, 34, 48, 9, "#dff0b2");
      body += text(1071, y + 47, "↑", "text-anchor='middle' class='section-title' style='fill:#315b37'");
    });

    body += rect(498, 552, 602, 78, 14, "#fbe8e2", "stroke='#e9b3a5' stroke-width='1'");
    body += rect(516, 566, 86, 50, 12, NA);
    body += text(559, 587, "Na⁺", "text-anchor='middle' class='value' style='fill:#fff;font-weight:800'");
    body += text(559, 604, "反向路径", "text-anchor='middle' class='tiny' style='fill:#fff;opacity:.88'");
    body += line(612, 591, 648, 591, "stroke='#b95b48' stroke-width='2' marker-end='url(#arrow)'");
    body += text(666, 580, "微生物碳泵与矿物碳泵同时受抑", "class='label' style='fill:#9c4336'");
    body += text(666, 602, "Na⁺ 降低 CUE、分散胶体并削弱有机质—矿物结合", "class='small'");
    body += line(1014, 591, 1050, 591, "stroke='#b95b48' stroke-width='2' marker-end='url(#arrow)'");
    body += rect(1054, 567, 34, 48, 9, "#f4c5b9");
    body += text(1071, 596, "↓", "text-anchor='middle' class='section-title' style='fill:#9c4336'");

    body += rect(64, 690, 1072, 52, 12, "#173b34");
    body += text(88, 712, "证据状态", "class='tiny' style='fill:#d9f27f;font-weight:800'");
    body += text(88, 730, "样本级公开均值重算 + 已发表汇总统计量；PLS-PM / RF / 外酶指标需原始数据，机制仍待控制实验验证。", "class='small' style='fill:#d7e3dc'");
    body += text(64, 772, "来源：Yang et al. (2027), Section 2.5–3.6；机制描述为作者基于原文数据的解释，本项目未重新估计因果路径。", "class='tiny'");
    return shell(W, H, "VPA 与机制证据综合图", "已发表方差分解比例与原文报告的三条潜在促进路径及 Na+ 反向证据。", body);
  }

  function renderAll(result) {
    const chartData = result.data.chartData;
    return {
      files: {
        "results/figures/fig1_salinity_ion_profile.svg": renderFig1(chartData),
        "results/figures/fig2_recomputed_environment_heatmap.svg": renderFig2(chartData),
        "results/figures/fig3_vif_validation.svg": renderFig3(chartData),
        "results/figures/fig4_maom_evidence_ranking.svg": renderFig4(chartData),
        "results/figures/fig5_vpa_mechanism.svg": renderFig5(chartData)
      }
    };
  }

  return { renderAll: renderAll };
});
