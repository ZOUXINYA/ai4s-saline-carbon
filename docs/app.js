(function () {
  "use strict";

  const data = window.SALINE_CHART_DATA;
  const doc = document;
  const $ = (selector, root) => (root || doc).querySelector(selector);
  const $$ = (selector, root) => Array.from((root || doc).querySelectorAll(selector));

  const CLASS_LABELS = {
    Normal: "正常",
    Saline_I: "轻度 I",
    Saline_II: "中度 II",
    Saline_III: "高度 III",
    Saline_IV: "极重 IV"
  };

  const RANK_LABELS = {
    "EC1:5": "EC1:5",
    "Ca2+Mg2+": "Ca²⁺ + Mg²⁺",
    "Na+": "Na⁺",
    SOM: "SOM",
    POM: "POM",
    MAOM: "MAOM",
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

  const toastEl = $("#toast");
  let toastTimer = null;
  function showToast(message) {
    if (!toastEl) return;
    clearTimeout(toastTimer);
    toastEl.textContent = message;
    toastEl.classList.add("show");
    toastTimer = setTimeout(function () { toastEl.classList.remove("show"); }, 2200);
  }

  // Mobile navigation
  const menuButton = $("#menuButton");
  const primaryNav = $("#primaryNav");
  if (menuButton && primaryNav) {
    menuButton.addEventListener("click", function () {
      const open = primaryNav.classList.toggle("open");
      menuButton.setAttribute("aria-expanded", String(open));
    });
    $$("a", primaryNav).forEach(function (link) {
      link.addEventListener("click", function () {
        primaryNav.classList.remove("open");
        menuButton.setAttribute("aria-expanded", "false");
      });
    });
  }

  // Active nav section
  const navLinks = $$(".primary-nav a");
  const sections = navLinks.map(function (link) { return $(link.getAttribute("href")); }).filter(Boolean);
  function updateActiveNav() {
    let current = null;
    sections.forEach(function (section) {
      if (section.getBoundingClientRect().top <= 150) current = section;
    });
    navLinks.forEach(function (link) {
      link.classList.toggle("active", Boolean(current) && link.getAttribute("href") === "#" + current.id);
    });
  }
  window.addEventListener("scroll", updateActiveNav, { passive: true });
  updateActiveNav();

  // Evidence boundary tabs
  $$("[data-evidence]").forEach(function (tab) {
    tab.addEventListener("click", function () {
      const key = tab.dataset.evidence;
      $$("[data-evidence]").forEach(function (other) {
        const active = other === tab;
        other.classList.toggle("active", active);
        other.setAttribute("aria-selected", String(active));
      });
      $$("[data-evidence-panel]").forEach(function (panel) {
        panel.classList.toggle("active", panel.dataset.evidencePanel === key);
      });
    });
  });

  if (!data) {
    showToast("图表数据未加载");
    return;
  }

  // Salinity profile explorer
  const classTabs = $("#classTabs");
  const profileBars = $("#profileBars");
  const profileClass = $("#profileClass");
  const profileN = $("#profileN");
  const profileInsight = $("#profileInsight");
  let activeProfile = "Normal";

  const profileDefinitions = [
    { key: "caMg", label: "Ca²⁺ + Mg²⁺", color: "#5e946a" },
    { key: "na", label: "Na⁺", color: "#df6b52" },
    { key: "so4", label: "SO₄²⁻", color: "#4f78c4" },
    { key: "cl", label: "Cl⁻", color: "#d5a547" },
    { key: "other", label: "其他（K⁺ + HCO₃⁻/CO₃²⁻）", color: "#c5c7be" }
  ];

  function profileInsightText(profile) {
    if (profile.class === "Normal") return "Ca²⁺ + Mg²⁺ 为优势离子，Na⁺ 仅占 " + profile.na.toFixed(1) + "%。";
    if (profile.class === "Saline_I") return "Ca²⁺ + Mg²⁺ 仍占优势，SO₄²⁻ 占比升至 " + profile.so4.toFixed(1) + "%。";
    if (profile.class === "Saline_II") return "SO₄²⁻ 成为占比最高的离子，Na⁺ 升至 " + profile.na.toFixed(1) + "%。";
    if (profile.class === "Saline_III") return "SO₄²⁻ 接近一半，Na⁺ 达到五组中的最高平均值 " + profile.na.toFixed(1) + "%。";
    return "SO₄²⁻ 占 " + profile.so4.toFixed(1) + "%，Na⁺ 均值较高度盐土回落。";
  }

  function renderProfile() {
    const profile = data.ionProfiles.find(function (row) { return row.class === activeProfile; }) || data.ionProfiles[0];
    profileClass.textContent = CLASS_LABELS[profile.class];
    profileN.textContent = "n = " + profile.n;
    profileInsight.textContent = profileInsightText(profile);
    profileBars.innerHTML = profileDefinitions.map(function (item) {
      const value = Math.max(0, Number(profile[item.key]) || 0);
      return "<div class='profile-row'><span>" + item.label + "</span><div class='profile-track'><i style='--w:" + Math.min(100, value).toFixed(1) + "%;--color:" + item.color + "'></i></div><strong>" + value.toFixed(1) + "%</strong></div>";
    }).join("");
  }

  classTabs.innerHTML = data.ionProfiles.map(function (row) {
    return "<button class='class-tab" + (row.class === activeProfile ? " active" : "") + "' type='button' role='tab' aria-selected='" + (row.class === activeProfile) + "' data-class='" + row.class + "'>" + CLASS_LABELS[row.class] + "<span>n = " + row.n + "</span></button>";
  }).join("");
  $$(".class-tab", classTabs).forEach(function (button) {
    button.addEventListener("click", function () {
      activeProfile = button.dataset.class;
      $$(".class-tab", classTabs).forEach(function (other) {
        const active = other === button;
        other.classList.toggle("active", active);
        other.setAttribute("aria-selected", String(active));
      });
      renderProfile();
    });
  });
  renderProfile();

  // Correlation heatmap
  const heatmap = $("#heatmap");
  const correlations = data.correlations;
  const corrLookup = new Map(correlations.map(function (row) { return [row.driver + "|" + row.soil_property, row]; }));
  const signAuditLookup = new Map(data.signAudit.map(function (row) { return [row.driver + "|" + row.soil_property, row]; }));

  function mixColor(a, b, amount) {
    function hex(value) {
      return [parseInt(value.slice(1, 3), 16), parseInt(value.slice(3, 5), 16), parseInt(value.slice(5, 7), 16)];
    }
    const ca = hex(a);
    const cb = hex(b);
    const result = ca.map(function (value, index) { return Math.round(value + (cb[index] - value) * amount); });
    return "#" + result.map(function (value) { return value.toString(16).padStart(2, "0"); }).join("");
  }

  function corrColor(value) {
    const r = Math.max(-1, Math.min(1, Number(value) || 0));
    return r >= 0 ? mixColor("#f4f1e9", "#de684e", r) : mixColor("#f4f1e9", "#4e77bf", Math.abs(r));
  }

  function formatP(value) {
    if (!Number.isFinite(value)) return "—";
    if (value < 0.0001) return "<0.0001";
    return value.toFixed(4);
  }

  function selectHeatCell(driverKey, soilKey, button) {
    const row = corrLookup.get(driverKey + "|" + soilKey);
    if (!row) return;
    $$(".heat-cell", heatmap).forEach(function (cell) { cell.classList.remove("active"); });
    if (button) button.classList.add("active");
    $("#detailPair").textContent = row.driver_label + " × " + row.soil_label;
    $("#detailR").textContent = (row.r > 0 ? "+" : row.r < 0 ? "−" : "") + Math.abs(row.r).toFixed(3);
    $("#detailN").textContent = String(row.n);
    $("#detailR2").textContent = row.r2.toFixed(3);
    $("#detailP").textContent = formatP(row.p_value);
    $("#detailQ").textContent = formatP(row.q_value);
    $("#detailCI").textContent = "[" + row.ci95_low.toFixed(3) + ", " + row.ci95_high.toFixed(3) + "]";

    const flags = [];
    flags.push("<span class='flag " + (row.significant_raw ? "sig" : "") + "'>原始 p " + (row.significant_raw ? "< 0.05" : "≥ 0.05") + "</span>");
    flags.push("<span class='flag " + (row.significant_fdr ? "sig" : "") + "'>BH q " + (row.significant_fdr ? "< 0.05" : "≥ 0.05") + "</span>");
    flags.push("<span class='flag " + (row.r > 0 ? "" : "warn") + "'>" + (row.r > 0 ? "正相关" : "负相关") + "</span>");
    if (Math.abs(row.r) > 0.9) flags.push("<span class='flag warn'>检查近完全共线</span>");
    $("#detailFlags").innerHTML = flags.join("");

    const audit = signAuditLookup.get(driverKey + "|" + soilKey);
    if (audit) {
      $("#detailNote").textContent = audit.status === "consistent_direction"
        ? "与原文明确报告的方向一致。该方向复核用于检查均值重算是否保留核心关联结构。"
        : "该组合的方向与原文明确陈述不一致；需检查数据口径、均值汇总或模型差异。";
    } else {
      $("#detailNote").textContent = "原文未在方向复核清单中对该组合给出单一句式，因此仅报告重新计算值，不做一致性判定。";
    }
  }

  let heatHTML = "<div class='heat-corner'>驱动因子 × 土壤性质</div>";
  data.soilVariables.forEach(function (soil) {
    heatHTML += "<div class='heat-col'>" + soil.short + "</div>";
  });
  data.drivers.forEach(function (driver) {
    heatHTML += "<div class='heat-row-label'><strong>" + driver.label + "</strong><small>" + (driver.short === "Ca+Mg" ? "Ca + Mg" : driver.label) + " · 重算</small></div>";
    data.soilVariables.forEach(function (soil) {
      const row = corrLookup.get(driver.key + "|" + soil.key);
      const stars = (row.significant_raw ? "*" : "") + (row.significant_fdr ? "†" : "");
      const light = Math.abs(row.r) > 0.48;
      heatHTML += "<button class='heat-cell" + (light ? " light-text" : "") + "' type='button' role='gridcell' data-driver='" + driver.key + "' data-soil='" + soil.key + "' style='background:" + corrColor(row.r) + "' aria-label='" + row.driver_label + " 与 " + row.soil_label + "，r=" + row.r.toFixed(2) + "'><strong>" + row.r.toFixed(2) + "</strong><small>" + stars + "</small></button>";
    });
  });
  heatmap.innerHTML = heatHTML;
  $$(".heat-cell", heatmap).forEach(function (button) {
    button.addEventListener("click", function () { selectHeatCell(button.dataset.driver, button.dataset.soil, button); });
  });
  const initialCell = $(".heat-cell[data-driver='ec1_5_ds_m'][data-soil='ph_mean']", heatmap);
  selectHeatCell("ec1_5_ds_m", "ph_mean", initialCell);

  // VIF plot
  const vifPlot = $("#vifPlot");
  const vifRows = data.vifComparison;
  let vifMode = "comparison";
  function renderVif() {
    const maxVif = 15;
    vifPlot.innerHTML = vifRows.map(function (row) {
      const pubWidth = Math.min(100, row.published_vif / maxVif * 100);
      const recWidth = Math.min(100, row.recomputed_vif / maxVif * 100);
      let bars = "";
      if (vifMode !== "recomputed") bars += "<span class='vif-pub' style='width:" + pubWidth + "%'></span>";
      if (vifMode !== "published") bars += "<span class='vif-rec" + (row.recomputed_vif > 10 ? "" : " safe") + "' style='width:" + recWidth + "%'></span>";
      let values = "";
      if (vifMode !== "recomputed") values += "<span>已发表 " + row.published_vif.toFixed(2) + "</span>";
      if (vifMode !== "published") values += "<strong>重算 " + row.recomputed_vif.toFixed(2) + "</strong>";
      return "<div class='vif-row'><span class='vif-name'>" + row.label + "</span><div class='vif-track'><span class='vif-threshold' style='--x:" + (10 / maxVif * 100) + "%'><span>VIF = 10</span></span>" + bars + "</div><div class='vif-values'>" + values + "</div></div>";
    }).join("") + "<div class='vif-axis'><span>0</span><span>5</span><span>10</span><span>15</span></div>";
  }
  $$("#vifToggle button").forEach(function (button) {
    button.addEventListener("click", function () {
      vifMode = button.dataset.vif;
      $$("#vifToggle button").forEach(function (other) { other.classList.toggle("active", other === button); });
      renderVif();
    });
  });
  renderVif();

  // Published evidence view toggle
  $$("#publishedToggle button").forEach(function (button) {
    button.addEventListener("click", function () {
      const key = button.dataset.published;
      $$("#publishedToggle button").forEach(function (other) {
        const active = other === button;
        other.classList.toggle("active", active);
        other.setAttribute("aria-selected", String(active));
      });
      $$("[data-published-panel]").forEach(function (panel) {
        panel.classList.toggle("active", panel.dataset.publishedPanel === key);
      });
    });
  });

  // MAOM R2 ranking filter
  const rankList = $("#rankList");
  let rankFilter = "all";
  function matchesFilter(row) {
    if (rankFilter === "high") return row.r2 >= 0.4;
    if (rankFilter === "mid") return row.r2 >= 0.2 && row.r2 < 0.4;
    if (rankFilter === "low") return row.r2 < 0.2;
    return true;
  }
  function renderRanking() {
    const visible = data.maomRanking.filter(matchesFilter);
    rankList.innerHTML = visible.map(function (row) {
      const tier = row.r2 >= 0.4 ? "top" : row.r2 >= 0.2 ? "mid" : "low";
      const color = tier === "top" ? "#5e946a" : tier === "mid" ? "#7766b0" : "#aeb7b1";
      const label = RANK_LABELS[row.variable] || row.variable;
      return "<div class='rank-row " + tier + "'><span class='rank-num'>" + String(row.rank).padStart(2, "0") + "</span><span class='rank-name'>" + label + "</span><span class='rank-track'><i class='rank-bar' style='--w:" + (row.sqrt_r2 * 100).toFixed(1) + "%;--color:" + color + "'></i></span><span class='rank-value'>R² <strong>" + row.r2.toFixed(3) + "</strong></span></div>";
    }).join("");
  }
  $$("#rankFilters button").forEach(function (button) {
    button.addEventListener("click", function () {
      rankFilter = button.dataset.filter;
      $$("#rankFilters button").forEach(function (other) { other.classList.toggle("active", other === button); });
      renderRanking();
    });
  });
  renderRanking();

  // Mechanism cards
  const mechanismContent = [
    {
      explain: "Ca²⁺ / Mg²⁺ 升高时，DOM 浓度下降而芳香性、腐殖化和分子量提高，使溶解性有机质更难被微生物快速分解，并更易与矿物表面结合。",
      verify: "公开样本均值显示 Ca²⁺ + Mg²⁺ 与 pH 负相关、与粉粒 + 黏粒正相关；Table S3 中 MAOM 与 SUVA₂₈₀、SUVA₂₆₀、SUVA₂₅₄ 的 R² 分别为 0.440、0.378、0.349。",
      gap: "DOM 光谱、MAOM 与 POM 的样本级配对观测未公开，相关方向与因果链不能仅由汇总 R² 独立验证。"
    },
    {
      explain: "Ca²⁺ / Mg²⁺ 相关条件可能增强微生物 C 限制并缓解 P 限制，使微生物把更多同化碳分配给生物量，提高 CUE，并通过残体累积贡献 MAOM。",
      verify: "原文报告 Ca²⁺ + Mg²⁺ 与矢量长度 R² = 0.225、与矢量角 R² = 0.208（p < 0.001），并据此提出该路径；这些数值在正文中可核对。",
      gap: "四种外酶、MBC / MBN / MBP、CUE、kOM 与养分限制模型的样本级输入未公开，本项目不能重算该路径。"
    },
    {
      explain: "二价阳离子可作为带负电矿物表面与有机阴离子之间的阳离子桥，促进微生物来源产物和难降解 DOM 的吸附、团聚与长期稳定化。",
      verify: "重新计算发现 Ca²⁺ + Mg²⁺ 与粉粒 + 黏粒正相关（r = 0.697，q = 0.0005），且原文报告 MAOM 与 CEC（R² = 0.640）和粉粒 + 黏粒（R² = 0.601）强关联。",
      gap: "阳离子桥接的直接化学证据、矿物表面性质与微生物残体的样本级数据不在公开表中，PLS-PM 路径不能由本项目重新估计。"
    }
  ];
  const mechanismDetail = {
    explain: $("#mechExplain"),
    verify: $("#mechVerify"),
    gap: $("#mechGap")
  };
  $$(".mechanism-card").forEach(function (card) {
    card.addEventListener("click", function () {
      const index = Number(card.dataset.mechanism);
      $$(".mechanism-card").forEach(function (other) {
        const active = other === card;
        other.classList.toggle("active", active);
        other.setAttribute("aria-expanded", String(active));
      });
      mechanismDetail.explain.textContent = mechanismContent[index].explain;
      mechanismDetail.verify.textContent = mechanismContent[index].verify;
      mechanismDetail.gap.textContent = mechanismContent[index].gap;
    });
  });
  mechanismDetail.explain.textContent = mechanismContent[0].explain;
  mechanismDetail.verify.textContent = mechanismContent[0].verify;
  mechanismDetail.gap.textContent = mechanismContent[0].gap;

  // Lightbox
  const lightbox = $("#lightbox");
  const lightboxImage = $("#lightboxImage");
  const lightboxTitle = $("#lightboxTitle");
  const lightboxDownload = $("#lightboxDownload");
  function openLightbox(src, title) {
    lightboxImage.src = src;
    lightboxImage.alt = title;
    lightboxTitle.textContent = title;
    lightboxDownload.href = src;
    lightboxDownload.setAttribute("download", src.split("/").pop());
    if (typeof lightbox.showModal === "function") lightbox.showModal();
    else lightbox.setAttribute("open", "");
    doc.body.classList.add("modal-open");
  }
  function closeLightbox() {
    if (typeof lightbox.close === "function") lightbox.close();
    else lightbox.removeAttribute("open");
    doc.body.classList.remove("modal-open");
  }
  $$("[data-lightbox-src]").forEach(function (trigger) {
    trigger.addEventListener("click", function () {
      openLightbox(trigger.dataset.lightboxSrc, trigger.dataset.lightboxTitle || "图表预览");
    });
  });
  $("#lightboxClose").addEventListener("click", closeLightbox);
  lightbox.addEventListener("click", function (event) {
    if (event.target === lightbox) closeLightbox();
  });
  lightbox.addEventListener("close", function () { doc.body.classList.remove("modal-open"); });

  // Copy command
  const copyCommand = $("#copyCommand");
  const commandText = "powershell -NoProfile -ExecutionPolicy Bypass -File scripts/run-analysis.ps1";
  copyCommand.addEventListener("click", async function () {
    try {
      await navigator.clipboard.writeText(commandText);
    } catch (error) {
      const textarea = doc.createElement("textarea");
      textarea.value = commandText;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      doc.body.appendChild(textarea);
      textarea.select();
      doc.execCommand("copy");
      textarea.remove();
    }
    const label = $("span", copyCommand);
    label.textContent = "已复制";
    showToast("复现命令已复制到剪贴板");
    setTimeout(function () { label.textContent = "复制运行命令"; }, 1800);
  });

  // Back to top
  const backTop = $("#backTop");
  window.addEventListener("scroll", function () {
    backTop.classList.toggle("show", window.scrollY > 650);
  }, { passive: true });
  backTop.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });

  // Scroll-in reveal for cards
  if ("IntersectionObserver" in window) {
    const revealTargets = $$(".paper-card, .salinity-explorer, .heatmap-card, .vif-card, .rank-list, .vpa-layout, .conclusion-card");
    revealTargets.forEach(function (el) {
      el.style.opacity = "0";
      el.style.transform = "translateY(12px)";
      el.style.transition = "opacity .55s ease, transform .55s ease";
    });
    const observer = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.style.opacity = "1";
          entry.target.style.transform = "translateY(0)";
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08 });
    revealTargets.forEach(function (el) { observer.observe(el); });
  }
})();
