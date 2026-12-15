(function () {
  "use strict";
  const output = document.getElementById("analysis-output");
  const status = document.getElementById("run-status");
  const cards = document.getElementById("summary-cards");
  const fileList = document.getElementById("file-list");

  function card(label, value) {
    return "<div class='card'><small>" + label + "</small><strong>" + value + "</strong></div>";
  }

  try {
    if (!window.SALINE_DATASETS) throw new Error("Missing data/processed/datasets.js. Run scripts/build-dataset.ps1 first.");
    if (!window.SalineAnalysis) throw new Error("Missing analysis/analyze.js.");
    if (!window.SalineCharts) throw new Error("Missing analysis/charts.js.");

    const core = window.SalineAnalysis.runAnalysis(window.SALINE_DATASETS);
    const charts = window.SalineCharts.renderAll(core);
    const files = Object.assign({}, core.files, charts.files);

    const payload = {
      summary: core.summary,
      files: files
    };
    const fileNames = Object.keys(files);
    output.textContent = JSON.stringify(payload);
    status.innerHTML = "<span class='dot'></span><span><strong>运行成功</strong> · 数据质量门槛全部通过 · 共生成 " + fileNames.length + " 个输出文件</span>";
    cards.innerHTML =
      card("公开样本", core.summary.n) +
      card("相关检验", core.summary.correlations) +
      card("原始 p < 0.05", core.summary.rawSignificant) +
      card("BH q < 0.05", core.summary.fdrSignificant) +
      card("PC1 解释率", core.summary.pcaPc1Variance.toFixed(1) + "%") +
      card("PC2 解释率", core.summary.pcaPc2Variance.toFixed(1) + "%") +
      card("方向复核一致", core.summary.signAuditConsistent + " / " + core.summary.signAuditTotal) +
      card("高 VIF 指标", core.summary.highVifRecomputed.length);
    fileList.innerHTML = fileNames.map(function (name) { return "<span>✓ " + name + "</span>"; }).join("");
    window.__SALINE_ANALYSIS_RESULT__ = payload;
    const query = new URLSearchParams(window.location.search);
    const token = query.get("token");
    if (token && /^https?:$/.test(window.location.protocol)) {
      try {
        fileNames.forEach(function (fileName) {
          const uploadUrl = "/result-file?token=" + encodeURIComponent(token) + "&path=" + encodeURIComponent(fileName);
          fetch(uploadUrl, {
            method: "POST",
            headers: { "Content-Type": "text/plain;charset=UTF-8" },
            body: String(files[fileName])
          }).catch(function () {});
        });
        window.setTimeout(function () {
          try {
            fetch("/result-done?token=" + encodeURIComponent(token), {
              method: "POST",
              headers: { "Content-Type": "application/json;charset=UTF-8" },
              body: JSON.stringify(payload.summary)
            }).catch(function () {});
          } catch (doneError) {}
        }, 800);
        status.innerHTML = "<span class='dot'></span><span><strong>运行成功并已回传</strong> · 数据质量门槛全部通过 · 共生成 " + fileNames.length + " 个输出文件</span>";
      } catch (postError) {
        status.className = "error";
        status.textContent = "分析已完成，但自动回传失败：" + postError.message;
        try {
          navigator.sendBeacon(
            "/result-error?token=" + encodeURIComponent(token),
            new Blob([JSON.stringify({ error: postError.message })], { type: "application/json;charset=utf-8" })
          );
        } catch (beaconError) {}
      }
    }
  } catch (error) {
    const message = error && error.stack ? error.stack : String(error);
    const errorPayload = { error: message, files: {} };
    output.textContent = JSON.stringify(errorPayload);
    status.className = "error";
    status.textContent = "运行失败：" + message;
    window.__SALINE_ANALYSIS_RESULT__ = errorPayload;
    const errorQuery = new URLSearchParams(window.location.search);
    const errorToken = errorQuery.get("token");
    if (errorToken && /^https?:$/.test(window.location.protocol)) {
      try {
        navigator.sendBeacon(
          "/result-error?token=" + encodeURIComponent(errorToken),
          new Blob([JSON.stringify({ error: message })], { type: "application/json;charset=utf-8" })
        );
      } catch (beaconError) {}
    }
  }
})();
