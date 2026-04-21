const MODE_ORDER = ["app1", "app2", "app3", "free"];

const MODE_META = {
  app1: {
    label: "1. Uygulama",
    progressText:
      "Dik yamuğu farklı kenarları etrafında döndürerek hangi durumda dönel kesik koni oluştuğunu keşfedin.",
    sceneTitle: "Dönme ile Oluşum",
    sceneSubtitle:
      "Y eksenindeki kenarı seçin, 180° ya da 360° döndürün ve oluşan saydam cismi inceleyin.",
  },
  app2: {
    label: "2. Uygulama",
    progressText:
      "Kesik koninin açınımını inceleyin, yanal alan formülünü yorumlayın ve çözümü 3B model üzerinde takip edin.",
    sceneTitle: "Yanal Alanı Görselleştir",
    sceneSubtitle:
      "Kesik koniyi açınıma dönüştürün, taban yarıçaplarını ve ana doğruyu birlikte görün.",
  },
  app3: {
    label: "3. Uygulama",
    progressText:
      "Hacim formülünü keşfedin, örnek soruyu çözün ve farklı ölçülerdeki kesik konilerin hacimlerini oranlayın.",
    sceneTitle: "Hacim Keşfi",
    sceneSubtitle:
      "Çorba kasesi örneğini çözün; sonra yarıçap ve yüksekliği değiştirerek hacimlerin nasıl büyüdüğünü gözlemleyin.",
  },
  free: {
    label: "Serbest Mod",
    progressText:
      "Alt taban yarıçapı, üst taban yarıçapı ve yükseklik değerlerini değiştirin; açınımı, yanal alanı ve hacmi birlikte inceleyin.",
    sceneTitle: "Serbest Tasarım",
    sceneSubtitle:
      "Dik yamuktan kendi dönel kesik koninizi oluşturun; ölçüler değiştikçe formüllerin nasıl davrandığını anında görün.",
  },
};

const EDGE_ORDER = ["BC", "CD", "DA", "AB"];
const EDGE_MAP = {
  AB: ["A", "B"],
  BC: ["B", "C"],
  CD: ["C", "D"],
  DA: ["D", "A"],
};

const state = {
  mode: "app1",
  theme: "night",
  selectedEdge: "BC",
  rotationAngle: 0,
  showNet: false,
  toolbarOpen: false,
  modalType: "welcome",
  modalChoice: null,
  introAnswers: {
    app1Pot: "",
    app2Text: "",
    app2Choice: "",
    app3Text: "",
  },
  introsSeen: {
    app1: false,
    app2: false,
    app3: false,
  },
  app1: {
    answer: "",
    feedbackKind: "",
    realLifeHintVisible: false,
    discovered: false,
  },
  app2: {
    answer: "",
    checked: false,
    isCorrect: false,
    revealSolution: false,
    experiment: {
      bottomRadius: 3,
      topRadius: 2,
      height: 4,
    },
  },
  app3: {
    checked: false,
    selectedOption: "",
    experiment: {
      bottomRadius: 6,
      topRadius: 4.5,
      height: 5,
    },
  },
  free: {
    bottomRadius: 5.2,
    topRadius: 2.8,
    height: 5.6,
  },
};

const dom = {};

const sceneContext = {
  scene: null,
  camera: null,
  renderer: null,
  controls: null,
  staticGroup: null,
  dynamicGroup: null,
  axisLabels: null,
  animation: null,
  dirty: true,
};

let toastTimer = null;

window.addEventListener("DOMContentLoaded", () => {
  cacheDom();
  bindGlobalEvents();
  initThreeScene();
  renderEverything();
  openModal("welcome");
  animate();
});

function cacheDom() {
  dom.body = document.body;
  dom.modeSwitch = document.getElementById("modeSwitch");
  dom.themeToggle = document.getElementById("themeToggle");
  dom.themeToggleLabel = document.getElementById("themeToggleLabel");
  dom.progressTitle = document.getElementById("progressTitle");
  dom.progressFraction = document.getElementById("progressFraction");
  dom.progressBar = document.getElementById("progressBar");
  dom.progressText = document.getElementById("progressText");
  dom.sidebarContent = document.getElementById("sidebarContent");
  dom.sceneTitle = document.getElementById("sceneTitle");
  dom.sceneSubtitle = document.getElementById("sceneSubtitle");
  dom.sceneMount = document.getElementById("sceneMount");
  dom.sceneOverlay = document.getElementById("sceneOverlay");
  dom.toolbar = document.getElementById("toolbar");
  dom.edgeBadge = document.getElementById("edgeBadge");
  dom.mobileToolbarToggle = document.getElementById("mobileToolbarToggle");
  dom.modalRoot = document.getElementById("modalRoot");
  dom.toast = document.getElementById("toast");
}

function bindGlobalEvents() {
  dom.modeSwitch.addEventListener("click", (event) => {
    const button = event.target.closest("[data-mode]");
    if (!button) return;
    const nextMode = button.dataset.mode;
    switchMode(nextMode);
  });

  dom.themeToggle.addEventListener("click", () => {
    state.theme = state.theme === "night" ? "day" : "night";
    dom.body.classList.toggle("theme-day", state.theme === "day");
    dom.body.classList.toggle("theme-night", state.theme === "night");
    dom.themeToggleLabel.textContent =
      state.theme === "night" ? "Gece Modu" : "Gündüz Modu";
    buildStaticScene();
    markSceneDirty();
  });

  dom.toolbar.addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    handleToolbarAction(button.dataset.action);
  });

  dom.mobileToolbarToggle.addEventListener("click", () => {
    state.toolbarOpen = !state.toolbarOpen;
    dom.body.classList.toggle("toolbar-open", state.toolbarOpen);
    dom.mobileToolbarToggle.setAttribute(
      "aria-expanded",
      String(state.toolbarOpen),
    );
  });

  window.addEventListener("resize", handleResize);
}

function switchMode(mode) {
  state.mode = mode;
  state.showNet = false;
  state.rotationAngle = 0;
  state.app1.realLifeHintVisible = false;
  state.app1.feedbackKind = "";
  if (mode === "app2" || mode === "app3") {
    state.selectedEdge = "AB";
  }
  state.toolbarOpen = false;
  dom.body.classList.remove("toolbar-open");
  dom.mobileToolbarToggle.setAttribute("aria-expanded", "false");

  if (mode === "app1" && !state.introsSeen.app1) {
    openModal("app1-step1");
  } else if (mode === "app2" && !state.introsSeen.app2) {
    openModal("app2-intro");
  } else if (mode === "app3" && !state.introsSeen.app3) {
    openModal("app3-intro");
  } else {
    closeModal();
  }

  applyCameraPreset(mode);
  renderEverything();
}

function handleToolbarAction(action) {
  if (action === "zoomIn") {
    sceneContext.camera.position.multiplyScalar(0.88);
    sceneContext.controls.update();
    return;
  }

  if (action === "zoomOut") {
    sceneContext.camera.position.multiplyScalar(1.14);
    sceneContext.controls.update();
    return;
  }

  if (action === "toggleNet") {
    setNetVisibility(!state.showNet);
    return;
  }

  if (action === "rotate360") {
    startRotationAnimation(Math.PI * 2);
    return;
  }

  if (action === "rotate180") {
    startRotationAnimation(Math.PI);
    return;
  }

  if (action === "cycleEdge") {
    if (state.mode === "app2" || state.mode === "app3") {
      state.selectedEdge = "AB";
      updateToolbarEdgeLabel();
      showToast("Bu modda model AB ekseni etrafında inceleniyor.");
      return;
    }
    cycleEdge();
  }
}

function setNetVisibility(isVisible) {
  if (isVisible && state.mode === "free" && state.selectedEdge !== "AB") {
    showToast("Açınımı görmek için önce AB kenarını seçin.");
    return;
  }
  state.showNet = isVisible;
  applyCameraPreset(state.mode);
  buildStaticScene();
  renderSceneOverlay();
  renderAppSpecificChrome();
  renderSidebar();
  markSceneDirty();
}

function cycleEdge() {
  const currentIndex = EDGE_ORDER.indexOf(state.selectedEdge);
  const nextEdge = EDGE_ORDER[(currentIndex + 1) % EDGE_ORDER.length];
  setSelectedEdge(nextEdge);
}

function setSelectedEdge(edge) {
  state.selectedEdge = edge;
  state.rotationAngle = 0;
  state.app1.discovered = false;
  state.app1.feedbackKind = "";
  if (state.mode === "free" && edge !== "AB") {
    state.showNet = false;
    renderSceneOverlay();
    renderAppSpecificChrome();
    buildStaticScene();
  }
  updateToolbarEdgeLabel();
  renderSidebar();
  markSceneDirty();
}

function startRotationAnimation(targetAngle) {
  sceneContext.animation = {
    from: 0,
    to: targetAngle,
    start: performance.now(),
    duration: 1600,
  };
  state.rotationAngle = 0;
  markSceneDirty();
}

function openModal(type) {
  state.modalType = type;
  dom.modalRoot.classList.remove("hidden");
  renderModal();
}

function closeModal() {
  state.modalType = "";
  dom.modalRoot.classList.add("hidden");
  dom.modalRoot.innerHTML = "";
}

function renderEverything() {
  renderModeSwitch();
  renderProgress();
  renderSidebar();
  renderSceneHeader();
  buildStaticScene();
  renderSceneOverlay();
  renderAppSpecificChrome();
  updateToolbarEdgeLabel();
  markSceneDirty();
}

function renderModeSwitch() {
  dom.modeSwitch.querySelectorAll("[data-mode]").forEach((button) => {
    button.classList.toggle("active", button.dataset.mode === state.mode);
  });
}

function renderProgress() {
  const orderIndex = MODE_ORDER.indexOf(state.mode);
  const meta = MODE_META[state.mode];
  dom.progressTitle.textContent = meta.label;
  dom.progressFraction.textContent = `${orderIndex + 1}/4`;
  dom.progressBar.style.width = `${((orderIndex + 1) / 4) * 100}%`;
  dom.progressText.textContent = meta.progressText;
}

function renderSceneHeader() {
  const meta = MODE_META[state.mode];
  const hideTitle = state.mode === "app2";
  dom.sceneTitle.textContent = hideTitle ? "" : meta.sceneTitle;
  dom.sceneTitle.hidden = hideTitle;
  dom.sceneSubtitle.textContent = meta.sceneSubtitle;
  dom.edgeBadge.textContent = `Y eksenindeki kenar: ${state.selectedEdge}`;
}

function renderAppSpecificChrome() {
  const zoomInButton = dom.toolbar.querySelector('[data-action="zoomIn"]');
  const zoomOutButton = dom.toolbar.querySelector('[data-action="zoomOut"]');
  const cycleButton = dom.toolbar.querySelector('[data-action="cycleEdge"]');
  const netButton = dom.toolbar.querySelector('[data-action="toggleNet"]');
  const rotate360Button = dom.toolbar.querySelector('[data-action="rotate360"]');
  const rotate180Button = dom.toolbar.querySelector('[data-action="rotate180"]');
  const hideEdgeControls = state.mode === "app2";
  const allowedButtonsByMode = {
    app1: ["zoomIn", "zoomOut", "rotate360", "rotate180"],
    app2: ["zoomIn", "zoomOut", "toggleNet"],
    app3: ["zoomIn", "zoomOut"],
    free: ["zoomIn", "zoomOut", "rotate360", "rotate180", "toggleNet", "cycleEdge"],
  };
  const allowedButtons = new Set(allowedButtonsByMode[state.mode] || []);

  setToolButtonText(zoomInButton, "+", "Yakınlaştır", "Yakınlaştır");
  setToolButtonText(zoomOutButton, "-", "Uzaklaştır", "Uzaklaştır");
  if (zoomInButton) {
    zoomInButton.hidden = !allowedButtons.has("zoomIn");
  }
  if (zoomOutButton) {
    zoomOutButton.hidden = !allowedButtons.has("zoomOut");
  }

  if (rotate360Button) {
    rotate360Button.hidden = !allowedButtons.has("rotate360");
    setToolButtonText(rotate360Button, "360°", "360° Döndür", "360° döndür");
  }

  if (rotate180Button) {
    rotate180Button.hidden = !allowedButtons.has("rotate180");
    setToolButtonText(rotate180Button, "180°", "180° Döndür", "180° döndür");
  }

  if (cycleButton) {
    cycleButton.hidden = !allowedButtons.has("cycleEdge");
    setToolButtonText(cycleButton, "", "Kenar Seç", "Kenar seç");
  }
  if (netButton) {
    netButton.hidden = !allowedButtons.has("toggleNet");
    setToolButtonText(
      netButton,
      "",
      "Açınımı Göster",
      "Açınımı göster",
    );
  }
  dom.edgeBadge.hidden = hideEdgeControls;
}

function setToolButtonText(button, symbol, label, title) {
  if (!button) return;
  const symbolNode = button.querySelector("span");
  const labelNode = button.querySelector("small");
  if (symbolNode) {
    symbolNode.textContent = symbol;
  }
  if (labelNode) {
    labelNode.textContent = label;
  }
  if (title) {
    button.title = title;
  }
}

function renderSceneOverlay() {
  if (!dom.sceneOverlay) return;

  if (state.mode === "app2" && state.showNet) {
    dom.sceneOverlay.innerHTML = renderApp2NetOverlay();
    syncApp2NetOverlay();
    bindSceneOverlayEvents();
    return;
  }

  if (state.mode === "free" && state.showNet && state.selectedEdge === "AB") {
    dom.sceneOverlay.innerHTML = renderFreeNetOverlay();
    syncFreeNetOverlay();
    bindSceneOverlayEvents();
    return;
  }

  if (state.showNet) {
    dom.sceneOverlay.innerHTML = "";
    return;
  }
  dom.sceneOverlay.innerHTML = "";
}

function renderApp2NetOverlay() {
  return `
    <div class="net-overlay-top">
      <div class="net-overlay-heading">
        <strong>Kesik Koni Açınımı</strong>
        <span>Üst ve alt yarıçapı değiştirin; bu keşifte yükseklik 4 cm sabit tutulur.</span>
      </div>
      ${renderApp2MetricCard("Yanal Eğik Uzunluk (s)", "slant")}
      ${renderApp2MetricCard("Yanal Alan", "lateral")}
      ${renderApp2MetricCard("Tabanlar Alanı", "bases")}
      ${renderApp2MetricCard("Toplam Alan", "total")}
    </div>
    <div class="net-visual-card">
      <div class="net-visual-stage" data-app2-net-stage>
        ${renderApp2NetSvg(state.app2.experiment)}
      </div>
    </div>
    <div class="net-overlay-bottom">
      ${renderApp2OverlaySlider("topRadius", "Üst Yarıçap (r)", 1, 7.8, 0.1)}
      ${renderApp2OverlaySlider("bottomRadius", "Alt Yarıçap (R)", 1.2, 8, 0.1)}
    </div>
  `;
}

function renderFreeNetOverlay() {
  const sliderConfig = getFreeNetSliderConfig();
  return `
    <div class="net-overlay-top">
      <div class="net-overlay-heading">
        <strong>Kesik Koni Açınımı</strong>
        <span>Alt ve üst yarıçapı ya da yanal uzunluğu değiştirin; açınım ve ölçüler birlikte güncellensin.</span>
      </div>
      ${renderApp2MetricCard("Yanal Eğik Uzunluk (s)", "slant")}
      ${renderApp2MetricCard("Yanal Alan", "lateral")}
      ${renderApp2MetricCard("Tabanlar Alanı", "bases")}
      ${renderApp2MetricCard("Toplam Alan", "total")}
    </div>
    <div class="net-visual-card">
      <div class="net-visual-stage" data-free-net-stage>
        ${renderApp2NetSvg(state.free)}
      </div>
    </div>
    <div class="net-overlay-bottom free-net-controls">
      ${renderFreeOverlaySlider("topRadius", "Üst Yarıçap (r)", sliderConfig.topRadius)}
      ${renderFreeOverlaySlider("bottomRadius", "Alt Yarıçap (R)", sliderConfig.bottomRadius)}
      ${renderFreeOverlaySlider("slant", "Yanal Uzunluk (s)", sliderConfig.slant)}
    </div>
  `;
}

function renderApp2MetricCard(label, metricKey) {
  return `
    <div class="net-metric-card">
      <span>${label}</span>
      <strong data-app2-metric="${metricKey}"></strong>
    </div>
  `;
}

function renderApp2OverlaySlider(key, label, min, max, step) {
  const value = state.app2.experiment[key];
  return `
    <label class="net-slider-card" for="app2Overlay-${key}">
      <span class="net-slider-label">${label}</span>
      <input
        id="app2Overlay-${key}"
        type="range"
        min="${min}"
        max="${max}"
        step="${step}"
        value="${value}"
        data-app2-range="${key}"
      />
      <span class="net-slider-value" data-app2-value="${key}">${formatNumber(value, 1)}</span>
    </label>
  `;
}

function renderFreeOverlaySlider(key, label, config) {
  return `
    <label class="net-slider-card" for="freeOverlay-${key}">
      <span class="net-slider-label">${label}</span>
      <input
        id="freeOverlay-${key}"
        type="range"
        min="${config.min}"
        max="${config.max}"
        step="${config.step}"
        value="${config.value}"
        data-free-range="${key}"
      />
      <span class="net-slider-value" data-free-value="${key}">${formatNumber(config.value, key === "slant" ? 2 : 1)}</span>
    </label>
  `;
}

function bindSceneOverlayEvents() {
  if (state.mode === "app2" && state.showNet) {
    dom.sceneOverlay.querySelectorAll("[data-app2-range]").forEach((input) => {
      input.addEventListener("input", (event) => {
        updateApp2Experiment(event.target.dataset.app2Range, Number(event.target.value));
        syncApp2NetOverlay();
        markSceneDirty();
      });
    });
    return;
  }

  if (state.mode === "free" && state.showNet && state.selectedEdge === "AB") {
    dom.sceneOverlay.querySelectorAll("[data-free-range]").forEach((input) => {
      input.addEventListener("input", (event) => {
        updateFreeExperimentFromOverlay(event.target.dataset.freeRange, Number(event.target.value));
        syncFreeNetOverlay();
        renderSidebar();
        markSceneDirty();
      });
    });
  }
}

function updateApp2Experiment(key, nextValue) {
  if (key === "bottomRadius") {
    state.app2.experiment.bottomRadius = Math.max(
      nextValue,
      state.app2.experiment.topRadius + 0.2,
    );
  } else if (key === "topRadius") {
    state.app2.experiment.topRadius = Math.min(
      nextValue,
      state.app2.experiment.bottomRadius - 0.2,
    );
  } else if (key === "height") {
    state.app2.experiment.height = nextValue;
  }
}

function syncApp2NetOverlay() {
  if (!(state.mode === "app2" && state.showNet) || !dom.sceneOverlay) return;

  const { bottomRadius, topRadius, height } = state.app2.experiment;
  const slant = calculateSlantHeight(bottomRadius, topRadius, height);
  const lateral = calculateLateralArea(bottomRadius, topRadius, height);
  const bases = calculateBaseAreas(bottomRadius, topRadius);
  const total = lateral + bases;

  const metricValues = {
    slant: formatNumber(slant, 2),
    lateral: formatNumber(lateral, 2),
    bases: formatNumber(bases, 2),
    total: formatNumber(total, 2),
  };

  Object.entries(metricValues).forEach(([key, value]) => {
    const node = dom.sceneOverlay.querySelector(`[data-app2-metric="${key}"]`);
    if (node) {
      node.textContent = value;
    }
  });

  const stage = dom.sceneOverlay.querySelector("[data-app2-net-stage]");
  if (stage) {
    stage.innerHTML = renderApp2NetSvg(state.app2.experiment);
  }

  Object.entries(state.app2.experiment).forEach(([key, value]) => {
    const slider = dom.sceneOverlay.querySelector(`[data-app2-range="${key}"]`);
    const pill = dom.sceneOverlay.querySelector(`[data-app2-value="${key}"]`);
    if (slider) {
      slider.value = String(value);
    }
    if (pill) {
      pill.textContent = formatNumber(value, 1);
    }
  });
}

function syncFreeNetOverlay() {
  if (!(state.mode === "free" && state.showNet && state.selectedEdge === "AB") || !dom.sceneOverlay) return;

  const { bottomRadius, topRadius, height } = state.free;
  const slant = calculateSlantHeight(bottomRadius, topRadius, height);
  const lateral = calculateLateralArea(bottomRadius, topRadius, height);
  const bases = calculateBaseAreas(bottomRadius, topRadius);
  const total = lateral + bases;
  const sliderConfig = getFreeNetSliderConfig();
  const metricValues = {
    slant: formatNumber(slant, 2),
    lateral: formatNumber(lateral, 2),
    bases: formatNumber(bases, 2),
    total: formatNumber(total, 2),
  };

  Object.entries(metricValues).forEach(([key, value]) => {
    const node = dom.sceneOverlay.querySelector(`[data-app2-metric="${key}"]`);
    if (node) {
      node.textContent = value;
    }
  });

  const stage = dom.sceneOverlay.querySelector("[data-free-net-stage]");
  if (stage) {
    stage.innerHTML = renderApp2NetSvg(state.free);
  }

  Object.entries(sliderConfig).forEach(([key, config]) => {
    const slider = dom.sceneOverlay.querySelector(`[data-free-range="${key}"]`);
    const pill = dom.sceneOverlay.querySelector(`[data-free-value="${key}"]`);
    if (slider) {
      slider.min = String(config.min);
      slider.max = String(config.max);
      slider.step = String(config.step);
      slider.value = String(config.value);
    }
    if (pill) {
      pill.textContent = formatNumber(config.value, key === "slant" ? 2 : 1);
    }
  });
}

function updateFreeExperimentFromOverlay(key, nextValue) {
  if (key === "bottomRadius") {
    state.free.bottomRadius = Math.max(nextValue, state.free.topRadius + 0.2);
    return;
  }

  if (key === "topRadius") {
    state.free.topRadius = Math.min(nextValue, state.free.bottomRadius - 0.2);
    return;
  }

  if (key === "slant") {
    const delta = Math.abs(state.free.bottomRadius - state.free.topRadius);
    const minSlant = Math.sqrt(delta ** 2 + 2 ** 2);
    const maxSlant = Math.sqrt(delta ** 2 + 10 ** 2);
    const clamped = clamp(nextValue, minSlant, maxSlant);
    state.free.height = Math.sqrt(Math.max(clamped ** 2 - delta ** 2, 0));
  }
}

function getFreeNetSliderConfig() {
  const delta = Math.abs(state.free.bottomRadius - state.free.topRadius);
  const slant = calculateSlantHeight(state.free.bottomRadius, state.free.topRadius, state.free.height);
  return {
    topRadius: {
      min: 1,
      max: Math.max(state.free.bottomRadius - 0.2, 1.2),
      step: 0.1,
      value: state.free.topRadius,
    },
    bottomRadius: {
      min: Math.max(state.free.topRadius + 0.2, 2),
      max: 9,
      step: 0.1,
      value: state.free.bottomRadius,
    },
    slant: {
      min: Math.sqrt(delta ** 2 + 2 ** 2),
      max: Math.sqrt(delta ** 2 + 10 ** 2),
      step: 0.1,
      value: slant,
    },
  };
}

function renderApp2NetSvg(params) {
  const width = 1000;
  const height = 640;
  const paddingX = 110;
  const centerX = width / 2;
  const centerY = 52;
  const delta = Math.max(params.bottomRadius - params.topRadius, 0.001);
  const slant = calculateSlantHeight(params.bottomRadius, params.topRadius, params.height);
  const outerRaw = (slant * params.bottomRadius) / delta;
  const innerRaw = (slant * params.topRadius) / delta;
  const theta = (Math.PI * 2 * delta) / slant;
  const halfWidthRaw = outerRaw * Math.sin(theta / 2);
  const widthScale = (width / 2 - paddingX) / Math.max(halfWidthRaw, 0.001);
  const heightScale = (height - 72 - params.bottomRadius * 2) / Math.max(outerRaw + params.bottomRadius * 2, 0.001);
  const scale = Math.min(widthScale, heightScale);
  const outerRadius = outerRaw * scale;
  const innerRadius = innerRaw * scale;
  const topRadius = params.topRadius * scale;
  const bottomRadius = params.bottomRadius * scale;
  const halfTheta = theta / 2;
  const outerPoints = buildNetArcPoints(centerX, centerY, outerRadius, halfTheta, 90);
  const innerPoints = buildNetArcPoints(centerX, centerY, innerRadius, halfTheta, 90);
  const leftInner = innerPoints[0];
  const leftOuter = outerPoints[0];
  const rightOuter = outerPoints[outerPoints.length - 1];
  const rightInner = innerPoints[innerPoints.length - 1];
  const sectorPath = [
    `M ${pointToSvg(leftInner)}`,
    `L ${pointToSvg(leftOuter)}`,
    ...outerPoints.slice(1).map((point) => `L ${pointToSvg(point)}`),
    `L ${pointToSvg(rightInner)}`,
    ...innerPoints
      .slice(0, -1)
      .reverse()
      .map((point) => `L ${pointToSvg(point)}`),
    "Z",
  ].join(" ");
  const innerBottomY = centerY + innerRadius;
  const outerBottomY = centerY + outerRadius;
  const topCenterY = innerBottomY - topRadius;
  const bottomCenterY = outerBottomY + bottomRadius;
  const slantMid = {
    x: (rightInner.x + rightOuter.x) / 2 + 70,
    y: (rightInner.y + rightOuter.y) / 2 - 8,
  };
  const yanalLabel = {
    x: centerX,
    y: centerY + outerRadius * 0.68,
  };
  const palette = state.theme === "day"
    ? {
      stageBg: "#ffffff",
      sectorFill: "#dfe8fb",
      sectorStroke: "#1c5fd3",
      topFill: "#cdd9fb",
      topStroke: "#245fcc",
      bottomFill: "#d8e8d1",
      bottomStroke: "#0a7a18",
      text: "#1b2d48",
      pillFill: "#ffffff",
      pillStroke: "#2d2d2d",
      slantStroke: "#3a6dbd",
    }
    : {
      stageBg: "#0d1731",
      sectorFill: "#223760",
      sectorStroke: "#7fd2ff",
      topFill: "#36538d",
      topStroke: "#90c6ff",
      bottomFill: "#2f5933",
      bottomStroke: "#86e092",
      text: "#eef7ff",
      pillFill: "#ffffff",
      pillStroke: "#2d2d2d",
      slantStroke: "#9fd5ff",
    };

  return `
    <svg viewBox="0 0 ${width} ${height}" class="net-svg" role="img" aria-label="Kesik koninin açınımı">
      <rect x="0" y="0" width="${width}" height="${height}" rx="28" fill="${palette.stageBg}"></rect>
      <path d="${sectorPath}" fill="${palette.sectorFill}" stroke="${palette.sectorStroke}" stroke-width="4"></path>
      <circle cx="${formatSvg(centerX)}" cy="${formatSvg(topCenterY)}" r="${formatSvg(topRadius)}" fill="${palette.topFill}" stroke="${palette.topStroke}" stroke-width="4"></circle>
      <circle cx="${formatSvg(centerX)}" cy="${formatSvg(bottomCenterY)}" r="${formatSvg(bottomRadius)}" fill="${palette.bottomFill}" stroke="${palette.bottomStroke}" stroke-width="4"></circle>
      <line
        x1="${formatSvg(rightInner.x)}"
        y1="${formatSvg(rightInner.y)}"
        x2="${formatSvg(rightOuter.x)}"
        y2="${formatSvg(rightOuter.y)}"
        stroke="${palette.slantStroke}"
        stroke-width="4"
        stroke-dasharray="10 8"
      ></line>
      ${renderSvgPill(centerX, topCenterY, `r = ${formatNumber(params.topRadius, 1)}`, palette)}
      ${renderSvgPill(centerX, bottomCenterY, `R = ${formatNumber(params.bottomRadius, 1)}`, palette)}
      ${renderSvgPill(slantMid.x, slantMid.y, `s = ${formatNumber(slant, 2)}`, palette)}
      <text
        x="${formatSvg(yanalLabel.x)}"
        y="${formatSvg(yanalLabel.y)}"
        fill="${palette.text}"
        text-anchor="middle"
        font-family="Space Grotesk, sans-serif"
        font-size="34"
        font-weight="700"
      >Yanal Yüzey</text>
    </svg>
  `;
}

function buildNetArcPoints(centerX, centerY, radius, halfTheta, steps) {
  const points = [];
  for (let index = 0; index <= steps; index += 1) {
    const offset = -halfTheta + (index / steps) * (halfTheta * 2);
    points.push({
      x: centerX + Math.sin(offset) * radius,
      y: centerY + Math.cos(offset) * radius,
    });
  }
  return points;
}

function renderSvgPill(centerX, centerY, label, palette) {
  const width = Math.max(142, label.length * 12 + 34);
  const height = 58;
  const x = centerX - width / 2;
  const y = centerY - height / 2;

  return `
    <g>
      <rect
        x="${formatSvg(x)}"
        y="${formatSvg(y)}"
        width="${formatSvg(width)}"
        height="${formatSvg(height)}"
        rx="28"
        fill="${palette.pillFill}"
        stroke="${palette.pillStroke}"
        stroke-width="3"
      ></rect>
      <text
        x="${formatSvg(centerX)}"
        y="${formatSvg(centerY + 8)}"
        fill="#222222"
        text-anchor="middle"
        font-family="Manrope, sans-serif"
        font-size="26"
        font-weight="700"
      >${escapeHtml(label)}</text>
    </g>
  `;
}

function pointToSvg(point) {
  return `${formatSvg(point.x)} ${formatSvg(point.y)}`;
}

function formatSvg(value) {
  return Number(value).toFixed(2);
}

function renderSidebar() {
  let html = "";

  if (state.mode === "app1") {
    html = renderApp1Sidebar();
  } else if (state.mode === "app2") {
    html = renderApp2Sidebar();
  } else if (state.mode === "app3") {
    html = renderApp3Sidebar();
  } else {
    html = renderFreeSidebar();
  }

  dom.sidebarContent.innerHTML = html;
  bindSidebarEvents();
  typesetMath(dom.sidebarContent);
}

function renderApp1Sidebar() {
  return `
    <section class="card">
      <p class="eyebrow">Döndürme Kontrolü</p>
      <h3>Y eksenindeki kenarı seçin</h3>
      <p class="helper-text">Sağdaki sahnede seçtiğiniz kenar Y eksenine yerleşir. Sonra 180° ya da 360° döndürmeyi deneyin.</p>
      <div class="edge-chip-row">
        ${EDGE_ORDER.map(
          (edge) => `
            <button class="edge-chip ${state.selectedEdge === edge ? "active" : ""}" data-edge="${edge}" type="button">
              ${edge} kenarı
            </button>
          `,
        ).join("")}
      </div>
      ${
        state.selectedEdge === "AB" && state.app1.discovered
          ? `
        <div class="feedback">
          <strong>Keşif tamamlandı</strong>
          <p>AB ekseni etrafında tam tur döndürünce oluşan saydam cisim bir dönel kesik konidir.</p>
        </div>
      `
          : ""
      }
    </section>

    <section class="card">
      <p class="eyebrow">Oluşumu Bul</p>
      <h3 class="question-title">Dik yamuğu hangi kenarından 360 derece döndürürsek dönel kesik koni elde ederiz?</h3>
      <div class="stack">
        <input
          id="app1AnswerInput"
          class="input"
          type="text"
          placeholder="Cevabınızı yazın"
          value="${escapeHtml(state.app1.answer)}"
        />
        <button id="app1CheckButton" class="button" type="button">Cevapla</button>
        ${
          state.app1.feedbackKind === "correct"
            ? `
          <div class="feedback">
            <p>Yamuğu dik kenarı olan AB kenarından döndürdüğümüzde kesik koni elde ederiz.</p>
          </div>
        `
            : ""
        }
        ${
          state.app1.feedbackKind === "wrong"
          ? `
        <div class="feedback warning">
          <strong>Henüz değil</strong>
          <p>Önce üstteki Döndürme Kontrolü bölümünden bir kenar seçip 360° döndürmeyi deneyin.</p>
          <p>İpucu: Tam tur sonunda hangi eksende iki dairesel taban ve eğik bir yan yüz oluşuyor?</p>
        </div>
      `
          : ""
      }
      </div>
    </section>
  `;
}

function renderApp2Sidebar() {
  const hintCard =
    state.app2.checked && !state.app2.isCorrect
      ? `
    <section class="card">
      <p class="eyebrow">Gözlem</p>
      <h3>Açınım ne anlatıyor?</h3>
      <p>Yanal alanı hesaplarken sağdaki açınımı inceleyin. Ortadaki halka dilimi yan yüzü, üstteki küçük daire üst tabanı ve alttaki büyük daire alt tabanı temsil eder.</p>
    </section>
  `
      : "";

  const canShowSolution = state.app2.checked && (state.app2.isCorrect || state.app2.revealSolution);
  const revealButtonBlock =
    state.app2.checked && !state.app2.isCorrect && !state.app2.revealSolution
      ? `
        <div class="inline-actions">
          <button id="app2RevealButton" class="secondary-button" type="button">Cevabı Göster</button>
        </div>
      `
      : "";

  const resultBlock = canShowSolution
    ? `
      <div class="feedback ${state.app2.isCorrect ? "" : "warning"}">
        <strong>${state.app2.isCorrect ? "Yanıt uygun" : "Cevap ve çözüm"}</strong>
        <p>Yan yüzey alanı formülü her durumda <strong class="math-line">\\(A = \\pi(R + r)s\\)</strong> olur.</p>
      </div>
      <div class="formula-box">
        <p class="formula-line math-line">R = 3 cm, r = 2 cm, h = 4 cm</p>
        <p class="formula-line math-line">\\(s = \\sqrt{(R-r)^2 + h^2} = \\sqrt{17}\\)</p>
        <p class="formula-line math-line">\\(A = \\pi(3 + 2)\\sqrt{17} = 5\\pi\\sqrt{17}\\,\\text{cm}^2\\)</p>
        <p>Yaklaşık değer: <strong>${formatNumber(5 * Math.PI * Math.sqrt(17), 2)} cm²</strong></p>
      </div>
    `
    : "";

  return `
    <section class="card">
      <p class="eyebrow">Yüzey Alanı Sorusu</p>
      <h3 class="question-title">Taban çap uzunlukları 6 cm ve 4 cm, yüksekliği 4 cm olan dik dairesel kesik koni şeklindeki cam kasenin yan yüzey alanı kaç santimetrekaredir?</h3>
      <div class="stack">
        <input
          id="app2AnswerInput"
          class="input"
          type="text"
          placeholder="Cevabınızı yazın"
          value="${escapeHtml(state.app2.answer)}"
        />
        <div class="inline-actions">
          <button id="app2CheckButton" class="button" type="button">Cevapla</button>
          <button id="app2NetButton" class="secondary-button ${state.showNet ? "active" : ""}" type="button">Açınımı ${state.showNet ? "Kapat" : "Göster"}</button>
        </div>
        ${revealButtonBlock}
        ${resultBlock}
      </div>
    </section>

    ${hintCard}
  `;
}

function renderApp3Sidebar() {
  const questionVolume = (555 / 4) * Math.PI;
  const experimentVolume = calculateVolume(
    state.app3.experiment.bottomRadius,
    state.app3.experiment.topRadius,
    state.app3.experiment.height,
  );
  const ratio = experimentVolume / questionVolume;
  const options = [
    { value: "525/4 π santimetreküp", html: `\\(\\dfrac{525\\pi}{4}\\,\\text{cm}^3\\)` },
    { value: "555/4 π santimetreküp", html: `\\(\\dfrac{555\\pi}{4}\\,\\text{cm}^3\\)` },
    { value: "585/4 π santimetreküp", html: `\\(\\dfrac{585\\pi}{4}\\,\\text{cm}^3\\)` },
    { value: "615/4 π santimetreküp", html: `\\(\\dfrac{615\\pi}{4}\\,\\text{cm}^3\\)` },
  ];

  return `
    <section class="card">
      <p class="eyebrow">Hacim Sorusu</p>
      <h3 class="question-title">Taban çap uzunlukları 12 cm ve 9 cm, yüksekliği 5 cm olan dik dairesel kesik koni şeklindeki cam kase en fazla kaç santimetreküp çorba doldurulabilir?</h3>
      <div class="option-list">
        ${options
          .map(
            (option) => `
              <button class="option-button ${state.app3.selectedOption === option.value ? "active" : ""}" data-volume-option="${escapeHtml(
                option.value,
              )}" type="button">
                ${option.html}
              </button>
            `,
          )
          .join("")}
      </div>
      <div class="modal-actions">
        <button id="app3CheckButton" class="button" type="button">Seçimi Kontrol Et</button>
      </div>
      ${
        state.app3.checked
          ? `
        <div class="feedback ${
          state.app3.selectedOption === "555/4 π santimetreküp" ? "" : "warning"
        }">
          <strong>${state.app3.selectedOption === "555/4 π santimetreküp" ? "Doğru seçim" : "Çözüm açıklaması"}</strong>
          <p>Dik dairesel kesik koninin hacmi <strong class="math-line">\\(V = \\dfrac{\\pi h}{3}(R^2 + Rr + r^2)\\)</strong> formülüyle bulunur.</p>
        </div>
        <div class="formula-box">
          <p class="formula-line math-line">R = 6 cm, r = 4.5 cm, h = 5 cm</p>
          <p class="formula-line math-line">\\(V = \\dfrac{5\\pi}{3}(36 + 27 + 20.25)\\)</p>
          <p class="formula-line math-line">\\(V = 138.75\\pi = \\dfrac{555\\pi}{4}\\,\\text{cm}^3\\)</p>
          <p>Yaklaşık değer: <strong>${formatNumber(questionVolume, 2)} cm³</strong></p>
        </div>
      `
          : ""
      }
    </section>

    <section class="card">
      <p class="eyebrow">Hacim Deneyi</p>
      <h3>Ölçüleri değiştir, oranı incele</h3>
      <div class="slider-grid">
        ${renderSlider(
          "app3BottomRadius",
          "Alt taban yarıçapı",
          state.app3.experiment.bottomRadius,
          3,
          9,
          0.1,
          "cm",
        )}
        ${renderSlider(
          "app3TopRadius",
          "Üst taban yarıçapı",
          state.app3.experiment.topRadius,
          2,
          8,
          0.1,
          "cm",
        )}
        ${renderSlider(
          "app3Height",
          "Yükseklik",
          state.app3.experiment.height,
          3,
          9,
          0.1,
          "cm",
        )}
      </div>
      <div class="metric-grid">
        <div class="metric">
          <span>Yeni hacim</span>
          <strong>${formatNumber(experimentVolume, 2)} cm³</strong>
        </div>
        <div class="metric">
          <span>Örnek soruya oranı</span>
          <strong>${formatNumber(ratio, 2)} kat</strong>
        </div>
      </div>
    </section>
  `;
}

function renderFreeSidebar() {
  const { bottomRadius, topRadius, height } = state.free;
  const slantHeight = calculateSlantHeight(bottomRadius, topRadius, height);
  const lateralArea = calculateLateralArea(bottomRadius, topRadius, height);
  const volume = calculateVolume(bottomRadius, topRadius, height);
  const canCalculate = state.selectedEdge === "AB";

  return `
    <section class="card">
      <p class="eyebrow">Serbest İnşa</p>
      <h3>Yamuk ölçülerini değiştir</h3>
      <div class="slider-grid">
        ${renderSlider("freeBottomRadius", "Alt taban yarıçapı", bottomRadius, 2, 9, 0.1, "cm")}
        ${renderSlider("freeTopRadius", "Üst taban yarıçapı", topRadius, 1, 8, 0.1, "cm")}
        ${renderSlider("freeHeight", "Yükseklik", height, 2, 10, 0.1, "cm")}
      </div>
      <div class="inline-actions">
        <button id="freeResetButton" class="secondary-button" type="button">Varsayılan ölçüler</button>
      </div>
    </section>

    <section class="card">
      <p class="eyebrow">Canlı Ölçümler</p>
      <h3>Alan ve hacim</h3>
      ${
        canCalculate
          ? `
        <div class="metric-grid">
          <div class="metric">
            <span>Ana doğru</span>
            <strong>${formatNumber(slantHeight, 2)} cm</strong>
          </div>
          <div class="metric">
            <span>Yanal alan</span>
            <strong>${formatNumber(lateralArea, 2)} cm²</strong>
          </div>
          <div class="metric">
            <span>Hacim</span>
            <strong>${formatNumber(volume, 2)} cm³</strong>
          </div>
          <div class="metric">
            <span>Toplam yükseklik</span>
            <strong>${formatNumber(height, 1)} cm</strong>
          </div>
        </div>
        <div class="formula-box">
          <p class="formula-line math-line">\\(A = \\pi(R + r)s\\)</p>
          <p class="formula-line math-line">\\(V = \\dfrac{\\pi h}{3}(R^2 + Rr + r^2)\\)</p>
        </div>
      `
          : `
        <div class="feedback warning">
          <strong>Hesaplar neden durdu?</strong>
          <p>Yanal alan ve hacim hesapları, dik yamuğu AB kenarı etrafında döndürdüğümüzde oluşan dönel kesik koni için gösterilir. Hesapları yeniden görmek için AB kenarını seçin.</p>
        </div>
      `
      }
    </section>
  `;
}

function renderSlider(id, label, value, min, max, step, unit) {
  return `
    <div class="slider-row">
      <label for="${id}">
        <span>${label}</span>
        <span>${formatNumber(value, 1)} ${unit}</span>
      </label>
      <input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${value}" />
    </div>
  `;
}

function bindSidebarEvents() {
  if (state.mode === "app1") {
    const answerInput = document.getElementById("app1AnswerInput");
    const checkButton = document.getElementById("app1CheckButton");

    answerInput?.addEventListener("input", (event) => {
      state.app1.answer = event.target.value;
    });

    checkButton?.addEventListener("click", () => {
      if (!state.app1.answer.trim()) {
        showToast("Önce kısa bir tahmin yazın.");
        return;
      }
      state.app1.feedbackKind = isApp1AnswerCorrect(state.app1.answer)
        ? "correct"
        : "wrong";
      renderSidebar();
    });

    dom.sidebarContent.querySelectorAll("[data-edge]").forEach((button) => {
      button.addEventListener("click", () => {
        setSelectedEdge(button.dataset.edge);
      });
    });
  }

  if (state.mode === "app2") {
    const answerInput = document.getElementById("app2AnswerInput");
    const checkButton = document.getElementById("app2CheckButton");
    const netButton = document.getElementById("app2NetButton");
    const revealButton = document.getElementById("app2RevealButton");

    answerInput?.addEventListener("input", (event) => {
      state.app2.answer = event.target.value;
      state.app2.revealSolution = false;
    });

    checkButton?.addEventListener("click", () => {
      if (!state.app2.answer.trim()) {
        showToast("Bir değer ya da cebirsel ifade yazabilirsiniz.");
        return;
      }
      state.app2.checked = true;
      state.app2.isCorrect = isApp2AnswerCorrect(state.app2.answer);
      state.app2.revealSolution = state.app2.isCorrect;
      renderSidebar();
    });

    netButton?.addEventListener("click", () => {
      setNetVisibility(!state.showNet);
    });

    revealButton?.addEventListener("click", () => {
      state.app2.revealSolution = true;
      renderSidebar();
    });
  }

  if (state.mode === "app3") {
    dom.sidebarContent.querySelectorAll("[data-volume-option]").forEach((button) => {
      button.addEventListener("click", () => {
        state.app3.selectedOption = button.dataset.volumeOption;
        renderSidebar();
      });
    });

    document.getElementById("app3CheckButton")?.addEventListener("click", () => {
      if (!state.app3.selectedOption) {
        showToast("Önce bir seçenek işaretleyin.");
        return;
      }
      state.app3.checked = true;
      renderSidebar();
    });

    bindRange("app3BottomRadius", (value) => {
      state.app3.experiment.bottomRadius = Math.max(value, state.app3.experiment.topRadius + 0.2);
      if (state.app3.experiment.bottomRadius !== value) {
        state.app3.experiment.topRadius = Math.min(
          state.app3.experiment.topRadius,
          state.app3.experiment.bottomRadius - 0.2,
        );
      }
      renderSidebar();
      markSceneDirty();
    });

    bindRange("app3TopRadius", (value) => {
      state.app3.experiment.topRadius = Math.min(value, state.app3.experiment.bottomRadius - 0.2);
      renderSidebar();
      markSceneDirty();
    });

    bindRange("app3Height", (value) => {
      state.app3.experiment.height = value;
      renderSidebar();
      markSceneDirty();
    });
  }

  if (state.mode === "free") {
    bindRange("freeBottomRadius", (value) => {
      state.free.bottomRadius = Math.max(value, state.free.topRadius + 0.2);
      renderSidebar();
      renderSceneOverlay();
      markSceneDirty();
    });

    bindRange("freeTopRadius", (value) => {
      state.free.topRadius = Math.min(value, state.free.bottomRadius - 0.2);
      renderSidebar();
      renderSceneOverlay();
      markSceneDirty();
    });

    bindRange("freeHeight", (value) => {
      state.free.height = value;
      renderSidebar();
      renderSceneOverlay();
      markSceneDirty();
    });

    document.getElementById("freeResetButton")?.addEventListener("click", () => {
      state.free.bottomRadius = 5.2;
      state.free.topRadius = 2.8;
      state.free.height = 5.6;
      renderSidebar();
      renderSceneOverlay();
      markSceneDirty();
    });
  }
}

function bindRange(id, callback) {
  document.getElementById(id)?.addEventListener("input", (event) => {
    callback(Number(event.target.value));
  });
}

function renderModal() {
  if (!state.modalType) return;

  let html = "";

  if (state.modalType === "welcome") {
    html = `
      <div class="modal-card">
        <h2>Dönel Kesik Koni Materyali</h2>
        <p>Bu materyalde dönme hareketiyle oluşan kesik koniyi adım adım keşfedecek, yanal alan ve hacim ilişkilerini 3B model üstünde inceleyeceksiniz.</p>
        <div class="modal-list">
          <div class="modal-list-item"><strong>1. Uygulama:</strong> Dik Yamuğu Döndürüyorum</div>
          <div class="modal-list-item"><strong>2. Uygulama:</strong> Dönel Kesik Koninin Yüzey Alanı</div>
          <div class="modal-list-item"><strong>3. Uygulama:</strong> Dönel Kesik Koninin Hacmi</div>
          <div class="modal-list-item"><strong>Serbest Mod:</strong> Dik yamuğun kenar uzunluklarını değiştirerek kendi kesik koninizi oluşturun.</div>
        </div>
        <div class="modal-actions centered">
          <button id="welcomeStartButton" class="button" type="button">Başla</button>
        </div>
      </div>
    `;
  }

  if (state.modalType === "app1-step1") {
    html = `
      <div class="modal-card">
        <p class="eyebrow">1. Uygulama</p>
        <h2>Dik Yamuğu Döndürüyorum</h2>
        <div class="feature-illustration">
          <img src="./saksi.png" alt="Saksı görseli" />
        </div>
        <p>Evlerimizde yetiştirdiğimiz çiçeklerin saksıları genellikle hangi geometrik cisme benzer?</p>
        <div class="stack">
          <input id="app1IntroInput" class="input" type="text" placeholder="Kısa bir tahmin yazın" value="${escapeHtml(
            state.introAnswers.app1Pot,
          )}" />
          <button id="app1IntroAnswerButton" class="button" type="button">Cevapla</button>
          ${
            state.introAnswers.app1Pot.trim()
              ? `
            <div class="feedback">
              <p>Bu saksılar genellikle bir koninin ucunun kesilmiş halini anımsatmaz mı?</p>
            </div>
            <div class="modal-actions">
              <button id="app1IntroNextButton" class="button" type="button">İlerle</button>
            </div>
          `
              : ""
          }
        </div>
      </div>
    `;
  }

  if (state.modalType === "app1-step2") {
    html = `
      <div class="modal-card">
        <p class="eyebrow">1. Uygulama</p>
        <h2>Kesik Koni Modelleri</h2>
        <div class="gallery-grid">
          ${renderGalleryItem("./abajur.png", "Abajur")}
          ${renderGalleryItem("./saksi.png", "Saksı")}
          ${renderGalleryItem("./corbakasesi.png", "Çorba kasesi")}
          ${renderGalleryItem("./kahvebardagi.png", "Kahve bardağı")}
        </div>
        <p>Bu nesnelerin hepsi birer kesik koni modelidir.</p>
        <div class="modal-actions">
          <button id="app1StartButton" class="button" type="button">1. Uygulamaya Başla</button>
        </div>
      </div>
    `;
  }

  if (state.modalType === "app2-intro") {
    const introText = state.introAnswers.app2Text.trim();
    const selected = state.introAnswers.app2Choice;
    const isCorrect = selected === "E";
    const showHint = selected && !isCorrect;

    html = `
      <div class="modal-card">
        <p class="eyebrow">2. Uygulama</p>
        <h2>Dönel Kesik Koninin Yüzey Alanı</h2>
        <div class="feature-illustration feature-illustration-large">
          <img src="./abajur.png" alt="Abajur görseli" />
        </div>
        <p>Resimde görünen abajuru kaplamak için sizce ne kadar kumaşa ihtiyacımız olduğunu nasıl hesaplayabiliriz?</p>
        <div class="stack">
          <input
            id="app2IntroInput"
            class="input"
            type="text"
            placeholder="Kısa bir tahmin yazın"
            value="${escapeHtml(state.introAnswers.app2Text)}"
          />
          <button id="app2IntroAnswerButton" class="button" type="button">Cevapla</button>
          ${
            introText
              ? `
            <div class="feedback">
              <p>Kaplamak için ne kadar kumaşa ihtiyacımız olduğu kesik koninin yanal alan bilgisi ile bulanabilir.</p>
            </div>
            <p>Kesik koninin açılımında yan yüzünün nasıl bir şekil olmasını beklersiniz?</p>
            <div class="option-list">
              ${[
                ["A", "Dikdörtgen"],
                ["B", "Yamuk"],
                ["C", "Paralelkenar"],
                ["D", "Daire"],
                ["E", "Hiçbiri"],
              ]
                .map(
                  ([value, label]) => `
                    <button class="option-button ${
                      selected === value ? "active" : ""
                    }" data-intro-choice="${value}" type="button">
                      ${value}) ${label}
                    </button>
                  `,
                )
                .join("")}
            </div>
            <div data-app2-choice-feedback>
              ${
                showHint
                  ? `<div class="feedback warning"><strong>İpucu</strong><p>Koninin alt tabanını ve üst tabanını dikkatle inceleyin.</p></div>`
                  : ""
              }
              ${
                isCorrect
                  ? `<div class="feedback"><strong>Cevap</strong><p>Doğru seçenek <strong>Hiçbiri</strong>. Açınımdaki yan yüz, iki yayla sınırlanmış halka dilimine benzer.</p></div>`
                  : ""
              }
              <div class="modal-actions">
                <button id="app2StartButton" class="button" type="button">2. Uygulamaya Başla</button>
              </div>
            </div>
          `
              : ""
          }
        </div>
      </div>
    `;
  }

  if (state.modalType === "app3-intro") {
    html = `
      <div class="modal-card">
        <p class="eyebrow">3. Uygulama</p>
        <h2>Dönel Kesik Koninin Hacmi</h2>
        <div class="feature-illustration feature-illustration-large">
          <img src="./topraksaksi.png" alt="Toprak dolu saksı görseli" />
        </div>
        <p>Dönel kesik koni biçimindeki bir saksıyı tamamen toprakla doldurmak için gerekli toprak miktarına nasıl karar verirdiniz?</p>
        <textarea id="app3IntroText" class="textarea" placeholder="Kısa düşüncenizi yazın">${escapeHtml(
          state.introAnswers.app3Text,
        )}</textarea>
        <div class="modal-actions">
          <button id="app3StartButton" class="button" type="button">3. Uygulamaya Başla</button>
        </div>
      </div>
    `;
  }

  dom.modalRoot.innerHTML = html;
  bindModalEvents();
  typesetMath(dom.modalRoot);
}

function bindModalEvents() {
  document.getElementById("welcomeStartButton")?.addEventListener("click", () => {
    state.mode = "app1";
    renderEverything();
    openModal("app1-step1");
  });

  document.getElementById("app1IntroInput")?.addEventListener("input", (event) => {
    state.introAnswers.app1Pot = event.target.value;
  });

  document.getElementById("app1IntroAnswerButton")?.addEventListener("click", () => {
    const input = document.getElementById("app1IntroInput");
    state.introAnswers.app1Pot = input?.value || "";
    if (!state.introAnswers.app1Pot.trim()) {
      showToast("Kısa bir tahmin yazmanız yeterli.");
      return;
    }
    renderModal();
  });

  document.getElementById("app1IntroNextButton")?.addEventListener("click", () => {
    openModal("app1-step2");
  });

  document.getElementById("app1StartButton")?.addEventListener("click", () => {
    state.introsSeen.app1 = true;
    closeModal();
    renderEverything();
  });

  document.getElementById("app2IntroInput")?.addEventListener("input", (event) => {
    state.introAnswers.app2Text = event.target.value;
  });

  document.getElementById("app2IntroAnswerButton")?.addEventListener("click", () => {
    const input = document.getElementById("app2IntroInput");
    state.introAnswers.app2Text = input?.value || "";
    if (!state.introAnswers.app2Text.trim()) {
      showToast("Kısa bir tahmin yazmanız yeterli.");
      return;
    }
    renderModal();
  });

  dom.modalRoot.querySelectorAll("[data-intro-choice]").forEach((button) => {
    button.addEventListener("click", () => {
      state.introAnswers.app2Choice = button.dataset.introChoice;
      renderModal();
      scrollModalToSelector("[data-app2-choice-feedback]");
    });
  });

  document.getElementById("app2StartButton")?.addEventListener("click", () => {
    state.introsSeen.app2 = true;
    closeModal();
    renderEverything();
  });

  document.getElementById("app3IntroText")?.addEventListener("input", (event) => {
    state.introAnswers.app3Text = event.target.value;
  });

  document.getElementById("app3StartButton")?.addEventListener("click", () => {
    state.introsSeen.app3 = true;
    closeModal();
    renderEverything();
  });
}

function renderGalleryItem(src, label) {
  return `
    <div class="gallery-item">
      <img src="${src}" alt="${label}" />
      <span>${label}</span>
    </div>
  `;
}

function showToast(message) {
  dom.toast.textContent = message;
  dom.toast.classList.remove("hidden");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    dom.toast.classList.add("hidden");
  }, 2600);
}

function initThreeScene() {
  if (!window.THREE) {
    showToast("Three.js yüklenemedi. İnternet bağlantısını kontrol edin.");
    return;
  }

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(
    42,
    dom.sceneMount.clientWidth / dom.sceneMount.clientHeight,
    0.1,
    1000,
  );
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(dom.sceneMount.clientWidth, dom.sceneMount.clientHeight);
  renderer.outputEncoding = THREE.sRGBEncoding;
  dom.sceneMount.appendChild(renderer.domElement);

  const controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.maxDistance = 40;
  controls.minDistance = 4;

  const ambientLight = new THREE.AmbientLight(0xffffff, 0.94);
  const keyLight = new THREE.DirectionalLight(0xffffff, 1.2);
  keyLight.position.set(12, 18, 12);
  const fillLight = new THREE.DirectionalLight(0x4ec6ff, 0.7);
  fillLight.position.set(-10, 12, -8);
  scene.add(ambientLight, keyLight, fillLight);

  const staticGroup = new THREE.Group();
  const dynamicGroup = new THREE.Group();
  scene.add(staticGroup, dynamicGroup);

  sceneContext.scene = scene;
  sceneContext.camera = camera;
  sceneContext.renderer = renderer;
  sceneContext.controls = controls;
  sceneContext.staticGroup = staticGroup;
  sceneContext.dynamicGroup = dynamicGroup;

  buildStaticScene();
  applyCameraPreset(state.mode);
}

function buildStaticScene() {
  if (!window.THREE || !sceneContext.staticGroup) return;
  clearGroup(sceneContext.staticGroup);

  if ((state.mode === "app2" && state.showNet) || (state.mode === "free" && state.showNet && state.selectedEdge === "AB")) {
    return;
  }

  const grid = new THREE.GridHelper(36, 24, getThemeColor("gridLine"), getThemeColor("gridLine"));
  grid.material.transparent = true;
  grid.material.opacity = 0.28;
  sceneContext.staticGroup.add(grid);

  const xAxis = buildArrow(
    new THREE.Vector3(-10, 0, 0),
    new THREE.Vector3(1, 0, 0),
    20,
    0xff5347,
  );
  const yAxis = buildArrow(
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 1, 0),
    11,
    0x37e06f,
  );
  const zAxis = buildArrow(
    new THREE.Vector3(0, 0, -10),
    new THREE.Vector3(0, 0, 1),
    20,
    0x5ca5ff,
  );

  sceneContext.staticGroup.add(xAxis, yAxis, zAxis);

  const labelGroup = new THREE.Group();
  labelGroup.add(createLabelSprite("X", "#ff5347", new THREE.Vector3(10.8, 0.4, 0)));
  labelGroup.add(createLabelSprite("Y", "#37e06f", new THREE.Vector3(0.35, 11.5, 0)));
  labelGroup.add(createLabelSprite("Z", "#5ca5ff", new THREE.Vector3(0.25, 0.45, 10.8)));
  sceneContext.staticGroup.add(labelGroup);
}

function buildArrow(origin, direction, length, color) {
  const arrow = new THREE.ArrowHelper(direction.normalize(), origin, length, color, 0.6, 0.25);
  return arrow;
}

function applyCameraPreset(mode) {
  if (!sceneContext.camera || !sceneContext.controls) return;

  if (mode === "app1" || mode === "free") {
    sceneContext.camera.position.set(13, 8, 14);
    sceneContext.controls.target.set(2.8, 2.4, 0);
  } else if (mode === "app2" && state.showNet) {
    sceneContext.camera.position.set(0, 0.8, 18);
    sceneContext.controls.target.set(0, 0.8, 0);
  } else {
    sceneContext.camera.position.set(12, 8, 12);
    sceneContext.controls.target.set(0, 3.2, 0);
  }

  sceneContext.controls.update();
}

function handleResize() {
  if (!sceneContext.renderer || !sceneContext.camera) return;
  const width = dom.sceneMount.clientWidth;
  const height = dom.sceneMount.clientHeight;
  sceneContext.camera.aspect = width / height;
  sceneContext.camera.updateProjectionMatrix();
  sceneContext.renderer.setSize(width, height);
  markSceneDirty();
}

function animate(now = performance.now()) {
  requestAnimationFrame(animate);

  if (sceneContext.animation) {
    const { start, duration, from, to } = sceneContext.animation;
    const elapsed = Math.min((now - start) / duration, 1);
    const eased = easeInOutCubic(elapsed);
    state.rotationAngle = from + (to - from) * eased;
    markSceneDirty();

    if (elapsed >= 1) {
      sceneContext.animation = null;
      if (state.mode === "app1" && state.selectedEdge === "AB" && to >= Math.PI * 2 - 0.01) {
        state.app1.discovered = true;
        renderSidebar();
      }
    }
  }

  if (sceneContext.dirty) {
    refreshDynamicScene();
    sceneContext.dirty = false;
  }

  sceneContext.controls?.update();
  sceneContext.renderer?.render(sceneContext.scene, sceneContext.camera);
}

function refreshDynamicScene() {
  clearGroup(sceneContext.dynamicGroup);

  if (!sceneContext.scene) return;

  if (state.mode === "app1") {
    buildApp1Scene();
  } else if (state.mode === "app2") {
    buildApp2Scene();
  } else if (state.mode === "app3") {
    buildApp3Scene();
  } else {
    buildFreeScene();
  }
}

function buildApp1Scene() {
  const params = { bottomRadius: 4.1, topRadius: 2.35, height: 5.2 };
  const localVertices = getLocalVertices(state.selectedEdge, params);

  sceneContext.dynamicGroup.add(createTrapezoidVisualization(localVertices));
  sceneContext.dynamicGroup.add(createAxisGuide(localVertices));

  if (state.rotationAngle > 0.05) {
    sceneContext.dynamicGroup.add(
      createRotationSolid(localVertices, state.rotationAngle, {
        color: state.selectedEdge === "AB"
          ? (state.theme === "day" ? 0x1f86d4 : 0x7ae8ff)
          : (state.theme === "day" ? 0x5b78cf : 0x8db8ff),
        opacity: state.theme === "day" ? 0.92 : 0.58,
        edgeOpacity: state.theme === "day" ? 0.82 : 0.42,
        capOpacity: state.theme === "day" ? 0.72 : 0.38,
      }),
    );
  }
}

function buildApp2Scene() {
  const questionParams = { bottomRadius: 3, topRadius: 2, height: 4 };
  const modelGroup = new THREE.Group();
  modelGroup.rotation.y = state.showNet ? 0 : state.rotationAngle;

  if (!state.showNet) {
    const frustum = createFrustumMesh(questionParams, Math.PI * 2, {
      opacity: 0.48,
      color: 0x7ae8ff,
    });
    modelGroup.add(frustum, createMeasurementGroup(questionParams));
  }
  sceneContext.dynamicGroup.add(modelGroup);
}

function buildApp3Scene() {
  const params = {
    bottomRadius: state.app3.experiment.bottomRadius,
    topRadius: state.app3.experiment.topRadius,
    height: state.app3.experiment.height,
  };

  const modelGroup = new THREE.Group();
  modelGroup.rotation.y = state.rotationAngle;

  const frustum = createFrustumMesh(params, Math.PI * 2, {
    opacity: 0.46,
    color: 0x88e5ff,
  });
  modelGroup.add(frustum, createMeasurementGroup(params), createLiquidGroup(params));
  sceneContext.dynamicGroup.add(modelGroup);

  const baseLabel = createLabelSprite(
    "Hacim modeli",
    getThemeTextColor(),
    new THREE.Vector3(0, params.height + 1.4, 0),
    { scale: 1.9 },
  );
  sceneContext.dynamicGroup.add(baseLabel);
}

function buildFreeScene() {
  const params = {
    bottomRadius: state.free.bottomRadius,
    topRadius: state.free.topRadius,
    height: state.free.height,
  };

  if (state.showNet && state.selectedEdge === "AB") {
    return;
  }

  const localVertices = getLocalVertices(state.selectedEdge, params);

  sceneContext.dynamicGroup.add(createTrapezoidVisualization(localVertices));
  sceneContext.dynamicGroup.add(createAxisGuide(localVertices));

  if (state.rotationAngle > 0.05) {
    sceneContext.dynamicGroup.add(
      createRotationSolid(localVertices, state.rotationAngle, {
        color: state.theme === "day" ? 0x268edb : 0x78d9ff,
        opacity: state.theme === "day" ? 0.82 : 0.48,
        edgeOpacity: state.theme === "day" ? 0.68 : 0.32,
        capOpacity: state.theme === "day" ? 0.58 : 0.3,
      }),
    );
  }
}

function createAxisGuide(localVertices) {
  const [startName, endName] = EDGE_MAP[state.selectedEdge];
  const start = localVertices[startName];
  const end = localVertices[endName];
  const geometry = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(start.x, start.y, 0),
    new THREE.Vector3(end.x, end.y, 0),
  ]);
  const material = new THREE.LineDashedMaterial({
    color: 0x27c2ff,
    linewidth: 2,
    dashSize: 0.3,
    gapSize: 0.2,
    transparent: true,
    opacity: 0.9,
  });
  const line = new THREE.Line(geometry, material);
  line.computeLineDistances();

  const group = new THREE.Group();
  group.add(line);
  return group;
}

function createTrapezoidVisualization(localVertices) {
  const group = new THREE.Group();
  const ordered = ["A", "B", "C", "D"].map((key) => localVertices[key]);
  const shape = new THREE.Shape();
  shape.moveTo(ordered[0].x, ordered[0].y);
  for (let i = 1; i < ordered.length; i += 1) {
    shape.lineTo(ordered[i].x, ordered[i].y);
  }
  shape.closePath();

  const geometry = new THREE.ShapeGeometry(shape);
  const fill = new THREE.Mesh(
    geometry,
    new THREE.MeshPhysicalMaterial({
      color: 0xff8c8c,
      transparent: true,
      opacity: state.theme === "day" ? 0.9 : 0.42,
      side: THREE.DoubleSide,
      roughness: 0.42,
      transmission: 0.1,
    }),
  );

  const lineGeometry = new THREE.BufferGeometry().setFromPoints([
    ...ordered.map((point) => new THREE.Vector3(point.x, point.y, 0)),
    new THREE.Vector3(ordered[0].x, ordered[0].y, 0),
  ]);

  const outline = new THREE.Line(
    lineGeometry,
    new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: state.theme === "day" ? 0.88 : 0.7,
    }),
  );

  group.add(fill, outline);

  ["A", "B", "C", "D"].forEach((name) => {
    const point = localVertices[name];
    group.add(
      createLabelSprite(name, "#07ddff", new THREE.Vector3(point.x + 0.25, point.y + 0.25, 0.18)),
    );
  });

  return group;
}

function createSweepCopies(localVertices, angle) {
  const ordered = ["A", "B", "C", "D"].map((key) => localVertices[key]);
  const shape = new THREE.Shape();
  shape.moveTo(ordered[0].x, ordered[0].y);
  ordered.slice(1).forEach((point) => shape.lineTo(point.x, point.y));
  shape.closePath();

  const meshGeometry = new THREE.ShapeGeometry(shape);
  const lineGeometry = new THREE.BufferGeometry().setFromPoints([
    ...ordered.map((point) => new THREE.Vector3(point.x, point.y, 0)),
    new THREE.Vector3(ordered[0].x, ordered[0].y, 0),
  ]);

  const sweepGroup = new THREE.Group();
  const steps = Math.max(8, Math.floor((angle / (Math.PI * 2)) * 28));
  const tint = state.selectedEdge === "AB" ? 0x6cf6ff : 0xc7a6ff;

  for (let i = 1; i <= steps; i += 1) {
    const fraction = i / steps;
    const currentAngle = fraction * angle;
    const meshOpacity =
      state.theme === "day" ? 0.42 + fraction * 0.3 : 0.1 + fraction * 0.16;
    const lineOpacity =
      state.theme === "day" ? 0.62 + fraction * 0.24 : 0.18 + fraction * 0.14;
    const mesh = new THREE.Mesh(
      meshGeometry,
      new THREE.MeshBasicMaterial({
        color: tint,
        transparent: true,
        opacity: meshOpacity,
        side: THREE.DoubleSide,
      }),
    );

    const outline = new THREE.Line(
      lineGeometry,
      new THREE.LineBasicMaterial({
        color: tint,
        transparent: true,
        opacity: lineOpacity,
      }),
    );

    const copy = new THREE.Group();
    copy.add(mesh, outline);
    copy.rotation.y = currentAngle;
    sweepGroup.add(copy);
  }

  return sweepGroup;
}

function createFrustumMesh(params, angle, options = {}) {
  const group = new THREE.Group();
  const geometry = new THREE.CylinderGeometry(
    params.topRadius,
    params.bottomRadius,
    params.height,
    80,
    1,
    false,
    0,
    angle,
  );

  const material = new THREE.MeshPhysicalMaterial({
    color: options.color || 0x7ae8ff,
    transparent: true,
    opacity: options.opacity || 0.42,
    roughness: 0.28,
    transmission: 0.16,
    clearcoat: 0.8,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.y = params.height / 2;

  const edge = new THREE.LineSegments(
    new THREE.EdgesGeometry(geometry, 18),
    new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: options.edgeOpacity ?? (state.theme === "day" ? 0.3 : 0.24),
    }),
  );
  edge.position.copy(mesh.position);

  group.add(mesh, edge);
  return group;
}

function createRotationSolid(localVertices, angle, options = {}) {
  const group = new THREE.Group();
  const orderedKeys = ["A", "B", "C", "D", "A"];
  const orderedPoints = orderedKeys.map((key) => localVertices[key]);
  const profilePoints = orderedPoints.map(
    (point) => new THREE.Vector2(Math.max(point.x, 0), point.y),
  );
  const segments = Math.max(48, Math.round((angle / (Math.PI * 2)) * 96));
  const latheGeometry = new THREE.LatheGeometry(profilePoints, segments, 0, angle);
  const latheMaterial = new THREE.MeshPhysicalMaterial({
    color: options.color || 0x7ae8ff,
    transparent: true,
    opacity: options.opacity ?? 0.62,
    roughness: 0.24,
    transmission: 0.12,
    clearcoat: 0.82,
    side: THREE.DoubleSide,
  });
  const latheMesh = new THREE.Mesh(latheGeometry, latheMaterial);
  const latheEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(latheGeometry, 18),
    new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: options.edgeOpacity ?? 0.42,
    }),
  );
  group.add(latheMesh, latheEdges);

  if (angle < Math.PI * 2 - 0.001) {
    const shape = new THREE.Shape();
    shape.moveTo(orderedPoints[0].x, orderedPoints[0].y);
    for (let i = 1; i < orderedPoints.length; i += 1) {
      shape.lineTo(orderedPoints[i].x, orderedPoints[i].y);
    }
    shape.closePath();

    const capGeometry = new THREE.ShapeGeometry(shape);
    const capMaterial = new THREE.MeshBasicMaterial({
      color: options.color || 0x7ae8ff,
      transparent: true,
      opacity: options.capOpacity ?? 0.34,
      side: THREE.DoubleSide,
    });

    const startCap = new THREE.Mesh(capGeometry, capMaterial);
    const endCap = new THREE.Mesh(capGeometry, capMaterial.clone());
    endCap.rotation.y = angle;

    const startOutline = new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(
        orderedPoints.map((point) => new THREE.Vector3(point.x, point.y, 0)),
      ),
      new THREE.LineBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: options.edgeOpacity ?? 0.42,
      }),
    );
    const endOutline = startOutline.clone();
    endOutline.rotation.y = angle;

    group.add(startCap, endCap, startOutline, endOutline);
  }

  return group;
}

function createMeasurementGroup(params, offset = new THREE.Vector3(0, 0, 0)) {
  const group = new THREE.Group();

  const heightLine = createMeasurementLine(
    new THREE.Vector3(-(params.bottomRadius + 0.8), 0, 0),
    new THREE.Vector3(-(params.bottomRadius + 0.8), params.height, 0),
    0x4ce38f,
  );
  const bottomLine = createMeasurementLine(
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(params.bottomRadius, 0, 0),
    0xffb458,
  );
  const topLine = createMeasurementLine(
    new THREE.Vector3(0, params.height, 0),
    new THREE.Vector3(params.topRadius, params.height, 0),
    0xff8f8f,
  );

  group.add(heightLine, bottomLine, topLine);
  group.add(
    createLabelSprite(
      `h = ${formatNumber(params.height, 1)}`,
      "#4ce38f",
      new THREE.Vector3(-(params.bottomRadius + 1.35), params.height / 2, 0.1),
      { scale: 1.6 },
    ),
  );
  group.add(
    createLabelSprite(
      `R = ${formatNumber(params.bottomRadius, 1)}`,
      "#ffb458",
      new THREE.Vector3(params.bottomRadius / 2, -0.55, 0.1),
      { scale: 1.6 },
    ),
  );
  group.add(
    createLabelSprite(
      `r = ${formatNumber(params.topRadius, 1)}`,
      "#ff8f8f",
      new THREE.Vector3(params.topRadius / 2, params.height + 0.55, 0.1),
      { scale: 1.6 },
    ),
  );

  group.position.copy(offset);
  return group;
}

function createMeasurementLine(start, end, color) {
  const geometry = new THREE.BufferGeometry().setFromPoints([start, end]);
  return new THREE.Line(
    geometry,
    new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity: 0.9,
    }),
  );
}

function createCirclePoints(radius, segments = 72) {
  const points = [];
  for (let index = 0; index < segments; index += 1) {
    const angle = (index / segments) * Math.PI * 2;
    points.push(new THREE.Vector3(Math.cos(angle) * radius, Math.sin(angle) * radius, 0));
  }
  return points;
}

function createNetGroup(params) {
  const group = new THREE.Group();
  const delta = Math.abs(params.bottomRadius - params.topRadius);
  const slant = calculateSlantHeight(params.bottomRadius, params.topRadius, params.height);
  const isCylinder = delta < 0.05;
  const gap = 0.08;
  const outlineColor = state.theme === "day" ? 0x1b5fd4 : 0x7ed5ff;
  const fillColor = state.theme === "day" ? 0xd9e5ff : 0x8fd8ff;
  const topFill = state.theme === "day" ? 0xd5e4ff : 0xb6ceff;
  const bottomFill = state.theme === "day" ? 0xdbead5 : 0xb7e1ba;

  if (isCylinder) {
    const width = Math.PI * 2 * params.bottomRadius;
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(width, params.height),
      new THREE.MeshBasicMaterial({
        color: fillColor,
        transparent: true,
        opacity: state.theme === "day" ? 0.8 : 0.36,
        side: THREE.DoubleSide,
      }),
    );
    plane.position.y = 0.9;
    group.add(plane);

    const topDisk = new THREE.Mesh(
      new THREE.CircleGeometry(params.topRadius, 64),
      new THREE.MeshBasicMaterial({
        color: topFill,
        transparent: true,
        opacity: state.theme === "day" ? 0.88 : 0.46,
        side: THREE.DoubleSide,
      }),
    );
    topDisk.position.set(0, params.height / 2 + params.topRadius + gap, 0);

    const bottomDisk = new THREE.Mesh(
      new THREE.CircleGeometry(params.bottomRadius, 64),
      new THREE.MeshBasicMaterial({
        color: bottomFill,
        transparent: true,
        opacity: state.theme === "day" ? 0.84 : 0.44,
        side: THREE.DoubleSide,
      }),
    );
    bottomDisk.position.set(0, -params.height / 2 - params.bottomRadius - gap, 0);

    group.add(topDisk, bottomDisk);
    group.add(
      createLabelSprite(`r = ${formatNumber(params.topRadius, 1)}`, getThemeTextColor(), topDisk.position.clone().setZ(0.1), {
        scale: 1.45,
      }),
    );
    group.add(
      createLabelSprite(`R = ${formatNumber(params.bottomRadius, 1)}`, getThemeTextColor(), bottomDisk.position.clone().setZ(0.1), {
        scale: 1.45,
      }),
    );
    group.add(
      createLabelSprite("Yanal Yüzey", getThemeTextColor(), new THREE.Vector3(0, 0.8, 0.1), {
        scale: 1.85,
      }),
    );
    return group;
  } else {
    const outerRadius = (slant * params.bottomRadius) / delta;
    const innerRadius = (slant * params.topRadius) / delta;
    const theta = (Math.PI * 2 * delta) / slant;
    const displayScale = outerRadius > 8.6 ? 8.6 / outerRadius : 1;
    const startAngle = -Math.PI / 2 - theta / 2;
    const endAngle = -Math.PI / 2 + theta / 2;
    const scaledOuter = outerRadius * displayScale;
    const scaledInner = innerRadius * displayScale;
    const innerTangentY = scaledOuter - scaledInner;

    const shape = new THREE.Shape();
    shape.absarc(0, 0, outerRadius, startAngle, endAngle, false);
    shape.lineTo(innerRadius * Math.cos(endAngle), innerRadius * Math.sin(endAngle));
    const hole = new THREE.Path();
    hole.absarc(0, 0, innerRadius, endAngle, startAngle, true);
    shape.holes.push(hole);

    const sectorGeometry = new THREE.ShapeGeometry(shape);

    const sector = new THREE.Mesh(
      sectorGeometry,
      new THREE.MeshBasicMaterial({
        color: fillColor,
        transparent: true,
        opacity: state.theme === "day" ? 0.82 : 0.34,
        side: THREE.DoubleSide,
      }),
    );

    const outline = new THREE.LineSegments(
      new THREE.EdgesGeometry(sectorGeometry),
      new THREE.LineBasicMaterial({
        color: outlineColor,
        transparent: true,
        opacity: state.theme === "day" ? 0.96 : 0.8,
      }),
    );

    const sectorGroup = new THREE.Group();
    sectorGroup.add(sector, outline);
    sectorGroup.scale.setScalar(displayScale);
    sectorGroup.position.y = scaledOuter;
    group.add(sectorGroup);

    const topDisk = new THREE.Mesh(
      new THREE.CircleGeometry(params.topRadius, 64),
      new THREE.MeshBasicMaterial({
        color: topFill,
        transparent: true,
        opacity: state.theme === "day" ? 0.9 : 0.5,
        side: THREE.DoubleSide,
      }),
    );
    topDisk.position.set(0, innerTangentY + params.topRadius + gap, 0);

    const bottomDisk = new THREE.Mesh(
      new THREE.CircleGeometry(params.bottomRadius, 64),
      new THREE.MeshBasicMaterial({
        color: bottomFill,
        transparent: true,
        opacity: state.theme === "day" ? 0.88 : 0.48,
        side: THREE.DoubleSide,
      }),
    );
    bottomDisk.position.set(0, -(params.bottomRadius + gap), 0);

    const topOutline = new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(createCirclePoints(params.topRadius)),
      new THREE.LineBasicMaterial({
        color: outlineColor,
        transparent: true,
        opacity: state.theme === "day" ? 0.96 : 0.82,
      }),
    );
    topOutline.position.copy(topDisk.position);

    const bottomOutline = new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(createCirclePoints(params.bottomRadius)),
      new THREE.LineBasicMaterial({
        color: state.theme === "day" ? 0x0d7d1e : 0x7cdf89,
        transparent: true,
        opacity: state.theme === "day" ? 0.96 : 0.82,
      }),
    );
    bottomOutline.position.copy(bottomDisk.position);

    const slantStart = new THREE.Vector3(
      innerRadius * Math.cos(endAngle) * displayScale,
      innerRadius * Math.sin(endAngle) * displayScale + scaledOuter,
      0.05,
    );
    const slantEnd = new THREE.Vector3(
      outerRadius * Math.cos(endAngle) * displayScale,
      outerRadius * Math.sin(endAngle) * displayScale + scaledOuter,
      0.05,
    );
    const slantGeometry = new THREE.BufferGeometry().setFromPoints([slantStart, slantEnd]);
    const slantLine = new THREE.Line(
      slantGeometry,
      new THREE.LineDashedMaterial({
        color: outlineColor,
        dashSize: 0.22,
        gapSize: 0.12,
        transparent: true,
        opacity: state.theme === "day" ? 0.88 : 0.72,
      }),
    );
    slantLine.computeLineDistances();

    group.add(topDisk, bottomDisk, topOutline, bottomOutline, slantLine);
    group.add(
      createLabelSprite(`r = ${formatNumber(params.topRadius, 1)}`, getThemeTextColor(), topDisk.position.clone().setZ(0.1), {
        scale: 1.45,
      }),
    );
    group.add(
      createLabelSprite(`R = ${formatNumber(params.bottomRadius, 1)}`, getThemeTextColor(), bottomDisk.position.clone().setZ(0.1), {
        scale: 1.45,
      }),
    );
    group.add(
      createLabelSprite(
        `s = ${formatNumber(slant, 2)}`,
        getThemeTextColor(),
        slantEnd.clone().add(new THREE.Vector3(1.1, -0.1, 0.1)),
        { scale: 1.35 },
      ),
    );
    group.add(
      createLabelSprite(
        "Yanal Yüzey",
        state.theme === "day" ? "#1a2d4e" : "#eef7ff",
        new THREE.Vector3(0, innerTangentY * 0.52, 0.1),
        { scale: 1.95 },
      ),
    );
  }

  return group;
}

function createSplitNetGroup(params) {
  const group = new THREE.Group();
  const material = new THREE.MeshPhysicalMaterial({
    color: 0x7ae8ff,
    transparent: true,
    opacity: state.theme === "day" ? 0.56 : 0.42,
    roughness: 0.18,
    transmission: 0.1,
    side: THREE.DoubleSide,
  });

  const halves = [
    {
      thetaStart: 0,
      thetaLength: Math.PI,
      position: new THREE.Vector3(-2.8, params.height / 2, 0),
      rotationY: -1.1,
    },
    {
      thetaStart: Math.PI,
      thetaLength: Math.PI,
      position: new THREE.Vector3(2.8, params.height / 2, 0),
      rotationY: 1.1,
    },
  ];

  halves.forEach((half) => {
    const geometry = new THREE.CylinderGeometry(
      params.topRadius,
      params.bottomRadius,
      params.height,
      72,
      1,
      true,
      half.thetaStart,
      half.thetaLength,
    );
    const shell = new THREE.Mesh(geometry, material.clone());
    shell.position.copy(half.position);
    shell.rotation.y = half.rotationY;

    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(geometry, 18),
      new THREE.LineBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: state.theme === "day" ? 0.42 : 0.26,
      }),
    );
    edges.position.copy(shell.position);
    edges.rotation.copy(shell.rotation);
    group.add(shell, edges);
  });

  const topDisk = new THREE.Mesh(
    new THREE.CircleGeometry(params.topRadius, 48),
    new THREE.MeshBasicMaterial({
      color: 0xff8f8f,
      transparent: true,
      opacity: 0.26,
      side: THREE.DoubleSide,
    }),
  );
  topDisk.position.set(0, params.height + 1.8, 0);

  const bottomDisk = new THREE.Mesh(
    new THREE.CircleGeometry(params.bottomRadius, 48),
    new THREE.MeshBasicMaterial({
      color: 0xffb458,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
    }),
  );
  bottomDisk.position.set(0, -1.8, 0);

  group.add(topDisk, bottomDisk);
  return group;
}

function createLiquidGroup(params) {
  const innerTop = Math.max(params.topRadius - 0.08, 0.1);
  const innerBottom = Math.max(params.bottomRadius - 0.08, 0.12);
  const geometry = new THREE.CylinderGeometry(
    innerTop,
    innerBottom,
    Math.max(params.height - 0.08, 0.2),
    56,
    1,
    false,
  );
  const liquid = new THREE.Mesh(
    geometry,
    new THREE.MeshPhysicalMaterial({
      color: 0xffbf56,
      transparent: true,
      opacity: 0.42,
      roughness: 0.16,
      transmission: 0.18,
      side: THREE.DoubleSide,
    }),
  );
  liquid.position.y = params.height / 2;

  const topCircle = new THREE.Mesh(
    new THREE.CircleGeometry(innerTop, 48),
    new THREE.MeshBasicMaterial({
      color: 0xffdd86,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
    }),
  );
  topCircle.rotation.x = -Math.PI / 2;
  topCircle.position.y = params.height - 0.01;

  const group = new THREE.Group();
  group.add(liquid, topCircle);
  return group;
}

function getLocalVertices(edgeKey, params) {
  const points = {
    A: { x: 0, y: 0 },
    B: { x: 0, y: params.height },
    C: { x: params.topRadius, y: params.height },
    D: { x: params.bottomRadius, y: 0 },
  };

  const [startKey, endKey] = EDGE_MAP[edgeKey];
  const start = points[startKey];
  const end = points[endKey];
  const axis = normalize2D({ x: end.x - start.x, y: end.y - start.y });

  const nonAxisPoints = Object.entries(points).filter(
    ([key]) => key !== startKey && key !== endKey,
  );
  let sign = 1;
  const signedDistances = nonAxisPoints.map(([, point]) =>
    axis.x * (point.y - start.y) - axis.y * (point.x - start.x),
  );
  const average = signedDistances.reduce((sum, value) => sum + value, 0) / signedDistances.length;
  if (average < 0) sign = -1;

  const local = {};

  Object.entries(points).forEach(([key, point]) => {
    const dx = point.x - start.x;
    const dy = point.y - start.y;
    const projected = dx * axis.x + dy * axis.y;
    const perpendicular = sign * (axis.x * dy - axis.y * dx);
    local[key] = {
      x: Math.abs(perpendicular) < 1e-4 ? 0 : perpendicular,
      y: projected,
    };
  });

  return local;
}

function normalize2D(vector) {
  const length = Math.hypot(vector.x, vector.y) || 1;
  return { x: vector.x / length, y: vector.y / length };
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function createLabelSprite(text, color, position, options = {}) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  const fontSize = options.fontSize || 54;
  context.font = `800 ${fontSize}px ${getComputedStyle(document.body).getPropertyValue("--font-display") || "Arial"}`;
  const metrics = context.measureText(text);
  canvas.width = Math.ceil(metrics.width + 54);
  canvas.height = fontSize + 34;

  const drawContext = canvas.getContext("2d");
  drawContext.font = `800 ${fontSize}px ${getComputedStyle(document.body).getPropertyValue("--font-display") || "Arial"}`;
  drawContext.fillStyle = "rgba(0, 0, 0, 0.0)";
  drawContext.fillRect(0, 0, canvas.width, canvas.height);
  drawContext.fillStyle = color;
  drawContext.textBaseline = "middle";
  drawContext.fillText(text, 14, canvas.height / 2);

  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;

  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
    }),
  );

  const scale = options.scale || 1.25;
  sprite.scale.set((canvas.width / canvas.height) * scale, scale, 1);
  sprite.position.copy(position);
  return sprite;
}

function markSceneDirty() {
  sceneContext.dirty = true;
}

function updateToolbarEdgeLabel() {
  const cycleButton = dom.toolbar.querySelector('[data-action="cycleEdge"] span');
  if (cycleButton) {
    cycleButton.textContent = state.mode === "free" ? "" : state.selectedEdge;
  }
  dom.edgeBadge.textContent = `Y eksenindeki kenar: ${state.selectedEdge}`;
}

function typesetMath(root) {
  if (!root || !window.MathJax?.typesetPromise) return;
  window.MathJax.typesetPromise([root]).catch(() => {});
}

function scrollModalToSelector(selector) {
  const modalCard = dom.modalRoot.querySelector(".modal-card");
  const target = dom.modalRoot.querySelector(selector);
  if (!modalCard || !target) return;
  requestAnimationFrame(() => {
    modalCard.scrollTop = Math.max(target.offsetTop - 24, 0);
  });
}

function clearGroup(group) {
  while (group && group.children.length) {
    const child = group.children[0];
    group.remove(child);
    disposeThreeObject(child);
  }
}

function disposeThreeObject(object) {
  object.traverse?.((item) => {
    if (item.geometry) {
      item.geometry.dispose?.();
    }
    if (item.material) {
      if (Array.isArray(item.material)) {
        item.material.forEach((material) => {
          material.map?.dispose?.();
          material.dispose?.();
        });
      } else {
        item.material.map?.dispose?.();
        item.material.dispose?.();
      }
    }
  });
}

function calculateSlantHeight(bottomRadius, topRadius, height) {
  return Math.sqrt((bottomRadius - topRadius) ** 2 + height ** 2);
}

function calculateLateralArea(bottomRadius, topRadius, height) {
  return Math.PI * (bottomRadius + topRadius) * calculateSlantHeight(bottomRadius, topRadius, height);
}

function calculateBaseAreas(bottomRadius, topRadius) {
  return Math.PI * (bottomRadius ** 2 + topRadius ** 2);
}

function calculateVolume(bottomRadius, topRadius, height) {
  return (
    (Math.PI * height) /
    3 *
    (bottomRadius ** 2 + bottomRadius * topRadius + topRadius ** 2)
  );
}

function isApp2AnswerCorrect(answer) {
  const normalized = answer
    .toLowerCase()
    .replaceAll(" ", "")
    .replaceAll("π", "pi")
    .replaceAll("√", "sqrt")
    .replaceAll("kök", "sqrt");

  if (
    (normalized.includes("5pi") || normalized.includes("5*pi")) &&
    normalized.includes("sqrt17")
  ) {
    return true;
  }

  const numeric = Number(normalized.replace(",", "."));
  return Number.isFinite(numeric) && Math.abs(numeric - 5 * Math.PI * Math.sqrt(17)) < 0.8;
}

function easeInOutCubic(value) {
  return value < 0.5
    ? 4 * value * value * value
    : 1 - ((-2 * value + 2) ** 3) / 2;
}

function formatNumber(value, digits = 1) {
  return Number(value).toLocaleString("tr-TR", {
    minimumFractionDigits: value % 1 === 0 ? 0 : digits,
    maximumFractionDigits: digits,
  });
}

function isApp1AnswerCorrect(answer) {
  const normalized = answer
    .toLowerCase()
    .replaceAll(" ", "")
    .replaceAll(".", "")
    .replaceAll("ı", "i");

  return (
    normalized.includes("ab") ||
    normalized.includes("dikkenar") ||
    normalized.includes("abkenari") ||
    normalized.includes("abkenarindan")
  );
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function getThemeTextColor() {
  return state.theme === "night" ? "#eef7ff" : "#14304e";
}

function getThemeColor(name) {
  if (name === "gridLine") {
    return state.theme === "night" ? 0x21416d : 0x9ec7e4;
  }
  return 0xffffff;
}
