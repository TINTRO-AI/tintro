(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);

  const canvas = $("designCanvas");
  const stageZoom = $("stageZoom");
  const layersList = $("layersList");
  const toast = $("toast");
  const imageInput = $("imageInput");

  const STORAGE_KEY = "tintroStudioDesignV2";

  let selected = null;
  let zoom = 80;
  let history = [];
  let historyIndex = -1;
  let saveTimer = null;
  let toastTimer = null;
  let dragState = null;
  let resizeState = null;
  let restoring = false;

  const controls = {
    save: $("saveBtn"),
    download: $("downloadBtn"),
    name: $("designName"),
    font: $("fontFamily"),
    size: $("fontSize"),
    color: $("textColor"),
    background: $("backgroundColor"),
    shapeColor: $("shapeColor"),
    opacity: $("elementOpacity"),
    opacityValue: $("opacityValue"),
    lock: $("lockElement")
  };

  /* TOAST MESSAGE */

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
      toast.classList.remove("show");
    }, 2200);
  }

  /* EMPTY CANVAS STATE */

  function updateEmptyState() {
    const empty = $("canvasEmpty");

    if (empty) {
      empty.style.display = canvas.querySelector(".design-element")
        ? "none"
        : "flex";
    }
  }

  /* CLEAN CANVAS HTML */

  function cleanCanvasHTML() {
    const clone = canvas.cloneNode(true);

    clone.querySelectorAll(".resize-handle").forEach(el => el.remove());

    clone.querySelectorAll(".selected").forEach(el => {
      el.classList.remove("selected");
    });

    const empty = clone.querySelector("#canvasEmpty");

    if (empty) empty.remove();

    clone.querySelectorAll("[contenteditable]").forEach(el => {
      el.removeAttribute("contenteditable");
    });

    return clone.innerHTML;
  }

  /* UNDO / REDO HISTORY */

  function snapshot() {
    if (restoring) return;

    const state = {
      html: cleanCanvasHTML(),
      background: canvas.style.backgroundColor || "#ffffff",
      name: controls.name.value || "Untitled design"
    };

    const serialized = JSON.stringify(state);

    if (history[historyIndex] === serialized) return;

    history = history.slice(0, historyIndex + 1);

    history.push(serialized);

    if (history.length > 60) {
      history.shift();
    }

    historyIndex = history.length - 1;

    updateHistoryButtons();
    scheduleSave();
    renderLayers();
  }

  function updateHistoryButtons() {
    $("undoBtn").disabled = historyIndex <= 0;
    $("redoBtn").disabled = historyIndex >= history.length - 1;

    $("undoBtn").style.opacity =
      $("undoBtn").disabled ? ".35" : "1";

    $("redoBtn").style.opacity =
      $("redoBtn").disabled ? ".35" : "1";
  }

  function restoreSnapshot(index) {
    if (index < 0 || index >= history.length) return;

    restoring = true;

    const state = JSON.parse(history[index]);

    deselect();

    canvas.innerHTML = state.html;
    canvas.style.backgroundColor = state.background;

    controls.background.value =
      state.background.startsWith("#")
        ? state.background
        : "#ffffff";

    controls.name.value = state.name;

    historyIndex = index;

    restoring = false;

    updateEmptyState();
    renderLayers();
    updateHistoryButtons();
    scheduleSave();
  }

  /* SAVE DESIGN */

  function scheduleSave() {
    clearTimeout(saveTimer);

    $("saveStatus").innerHTML =
      '<i class="fa-solid fa-rotate fa-spin"></i> Saving…';

    saveTimer = setTimeout(saveDesign, 650);
  }

  function saveDesign() {
    try {
      const data = {
        html: cleanCanvasHTML(),
        background: canvas.style.backgroundColor || "#ffffff",
        name: controls.name.value || "Untitled design",
        savedAt: new Date().toISOString()
      };

      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(data)
      );

      $("saveStatus").innerHTML =
        '<i class="fa-solid fa-cloud-check"></i> Saved locally';

    } catch (error) {
      $("saveStatus").textContent = "Could not save";

      showToast(
        "Storage is full. Try using smaller images."
      );
    }
  }

  /* RESTORE DESIGN */

  function loadDesign() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);

      if (!saved) return false;

      const data = JSON.parse(saved);

      restoring = true;

      canvas.innerHTML = data.html || "";

      canvas.style.backgroundColor =
        data.background || "#ffffff";

      controls.name.value =
        data.name || "Untitled design";

      if ((data.background || "").startsWith("#")) {
        controls.background.value = data.background;
      }

      restoring = false;

      updateEmptyState();

      return true;

    } catch (error) {
      console.warn(
        "Unable to load saved Tintro design",
        error
      );

      restoring = false;

      return false;
    }
  }

  /* DESELECT ELEMENT */

  function deselect() {
    if (selected) {
      selected.classList.remove("selected");

      selected.querySelectorAll(".resize-handle").forEach(handle => {
        handle.remove();
      });
    }

    selected = null;

    $("selectionCard").innerHTML = `
      <i class="fa-solid fa-arrow-pointer"></i>
      <b>No element selected</b>
      <span>Click an item on your canvas to edit it.</span>
    `;

    $("selectedProperties").style.opacity = ".45";

    controls.opacity.disabled = true;
    controls.lock.disabled = true;

    renderLayers();
  }

  /* SELECT ELEMENT */

  function selectElement(element) {
    if (
      !element ||
      !element.classList.contains("design-element")
    ) return;

    if (selected && selected !== element) {
      selected.classList.remove("selected");

      selected.querySelectorAll(".resize-handle").forEach(handle => {
        handle.remove();
      });
    }

    selected = element;

    selected.classList.add("selected");

    addResizeHandles(element);

    const type = element.dataset.type || "element";
    const label = element.dataset.label || type;

    $("selectionCard").innerHTML = `
      <i class="fa-solid ${
        type === "image"
          ? "fa-image"
          : type === "text"
          ? "fa-font"
          : "fa-shapes"
      }"></i>

      <b>${escapeHTML(label)}</b>

      <span>
        ${type.charAt(0).toUpperCase() + type.slice(1)}
        layer selected
      </span>
    `;

    $("selectedProperties").style.opacity = "1";

    controls.opacity.disabled = false;
    controls.lock.disabled = false;

    controls.opacity.value = Math.round(
      Number(element.style.opacity || 1) * 100
    );

    controls.opacityValue.textContent =
      controls.opacity.value + "%";

    controls.lock.checked =
      element.dataset.locked === "true";

    if (type === "text") {
      controls.font.value =
        element.style.fontFamily.replaceAll('"', "") || "DM Sans";

      const px = parseInt(element.style.fontSize, 10);

      if ([16,20,24,32,40,48,64,80].includes(px)) {
        controls.size.value = String(px);
      }

      controls.color.value =
        rgbToHex(getComputedStyle(element).color) || "#25243a";
    }

    renderLayers();
  }

  /* HTML ESCAPING */

  function escapeHTML(value) {
    return String(value).replace(
      /[&<>"']/g,
      char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      }[char])
    );
  }

  /* RGB TO HEX */

  function rgbToHex(color) {
    const match = color.match(/\d+/g);

    if (!match || match.length < 3) return null;

    return "#" +
      match.slice(0, 3)
        .map(n => Number(n).toString(16).padStart(2, "0"))
        .join("");
  }

  /* RESIZE HANDLES */

  function addResizeHandles(element) {
    element.querySelectorAll(".resize-handle").forEach(handle => {
      handle.remove();
    });

    ["nw", "ne", "sw", "se"].forEach(position => {
      const handle = document.createElement("span");

      handle.className = "resize-handle " + position;

      handle.dataset.handle = position;

      element.appendChild(handle);
    });
  }

  /* CREATE ELEMENT */

  function createElement(type, options = {}) {
    const el = document.createElement(
      type === "image" ? "img" : "div"
    );

    el.classList.add("design-element");

    el.classList.add(
      type === "text"
        ? "text-element"
        : type === "image"
        ? "image-element"
        : "shape-element"
    );

    el.dataset.type = type;

    el.dataset.label =
      options.label ||
      (type === "text"
        ? "Text"
        : type === "image"
        ? "Image"
        : "Shape");

    el.style.left = (options.left ?? 380) + "px";
    el.style.top = (options.top ?? 250) + "px";

    el.style.width =
      (options.width ?? (type === "text" ? 320 : 180)) + "px";

    el.style.height =
      (options.height ?? (type === "text" ? 70 : 130)) + "px";

    el.style.opacity = "1";

    if (type === "text") {
      el.textContent = options.text || "Your text";

      el.style.fontFamily = options.font || "DM Sans";

      el.style.fontSize =
        (options.fontSize || 32) + "px";

      el.style.fontWeight = options.weight || "600";

      el.style.color = options.color || "#25243a";

      el.style.lineHeight = "1.2";

      el.style.textAlign = options.align || "left";

      el.style.cursor = "move";

    } else if (type === "shape") {
      el.style.backgroundColor =
        options.color || controls.shapeColor.value;

      if (options.shape === "circle") {
        el.style.borderRadius = "50%";
      }

      if (options.shape === "line") {
        el.style.height = "6px";
        el.style.borderRadius = "10px";
      }

      el.dataset.shape = options.shape || "rectangle";

      el.dataset.label =
        options.label || (options.shape || "Rectangle");
    }

    canvas.appendChild(el);

    updateEmptyState();

    selectElement(el);

    snapshot();

    return el;
  }

  /* ADD TEXT */

  function addText(kind = "heading") {
    const settings = {
      heading: {
        text: "Your big idea starts here",
        fontSize: 48,
        weight: "700",
        width: 620,
        height: 125,
        label: "Heading"
      },

      subheading: {
        text: "Add a little more detail to your design",
        fontSize: 28,
        weight: "600",
        width: 570,
        height: 90,
        label: "Subheading"
      },

      body: {
        text: "Write something wonderful…",
        fontSize: 20,
        weight: "400",
        width: 520,
        height: 100,
        label: "Body text"
      }
    };

    const el = createElement("text", settings[kind]);

    el.style.left = "230px";

    el.style.top =
      kind === "heading" ? "230px" : "290px";

    snapshot();

    el.focus();

    return el;
  }

  /* RENDER LAYERS */

  function renderLayers() {
    const elements = [
      ...canvas.querySelectorAll(".design-element")
    ].reverse();

    $("layerCount").textContent = elements.length;

    if (!elements.length) {
      layersList.innerHTML =
        '<p class="empty-layers">Your layers will appear here.</p>';

      return;
    }

    layersList.innerHTML = "";

    elements.forEach(el => {
      const row = document.createElement("button");

      row.type = "button";

      row.className =
        "layer-row" + (el === selected ? " active" : "");

      const icon =
        el.dataset.type === "text"
          ? "fa-font"
          : el.dataset.type === "image"
          ? "fa-image"
          : "fa-shapes";

      const name =
        el.dataset.label || el.dataset.type || "Layer";

      row.innerHTML = `
        <i class="fa-solid ${icon}"></i>
        <span>${escapeHTML(name)}</span>
        <i class="fa-solid fa-grip-lines"></i>
      `;

      row.addEventListener("click", () => {
        selectElement(el);
      });

      layersList.appendChild(row);
    });
  }

  /* DELETE SELECTED ELEMENT */

  function deleteSelected() {
    if (!selected) {
      return showToast("Select an element first.");
    }

    selected.remove();

    selected = null;

    deselect();

    updateEmptyState();

    snapshot();

    showToast("Element deleted");
  }

  /* ZOOM */

  function setZoom(value) {
    zoom = Math.max(50, Math.min(120, Number(value)));

    stageZoom.style.transform =
      `scale(${zoom / 80})`;

    $("zoomLevel").textContent = zoom + "%";

    $("zoomRange").value = zoom;
  }

  /* SIDEBAR PANEL NAVIGATION */

  function setPanel(panelName) {
    document.querySelectorAll(".panel-section").forEach(section => {
      section.classList.toggle(
        "hidden",
        section.dataset.content !== panelName
      );
    });

    const titles = {
      templates: "Your design",
      text: "Add text",
      elements: "Elements",
      uploads: "Uploads",
      background: "Background"
    };

    $("panelTitle").textContent =
      titles[panelName] || "Your design";

    document.querySelectorAll(".rail-tool").forEach(button => {
      button.classList.toggle(
        "active",
        button.dataset.panel === panelName
      );
    });

    if (window.innerWidth <= 760) {
      $("assetPanel").classList.add("mobile-open");
    }
  }

  /* ADD TOOL ACTIONS */

  $("addHeadingBtn").addEventListener("click", () => {
    addText("heading");
  });

  $("addSubheadingBtn").addEventListener("click", () => {
    addText("subheading");
  });

  $("addBodyBtn").addEventListener("click", () => {
    addText("body");
  });

  $("emptyAddText").addEventListener("click", () => {
    addText("heading");
  });

  $("addRectBtn").addEventListener("click", () => {
    createElement("shape", {
      shape: "rectangle",
      label: "Rectangle"
    });
  });

  $("addCircleBtn").addEventListener("click", () => {
    createElement("shape", {
      shape: "circle",
      label: "Circle",
      width: 150,
      height: 150
    });
  });

  $("addLineBtn").addEventListener("click", () => {
    createElement("shape", {
      shape: "line",
      label: "Line",
      width: 220,
      height: 6
    });
  });

  $("uploadImageBtn").addEventListener("click", () => {
    imageInput.click();
  });

  /* IMAGE UPLOAD */

  imageInput.addEventListener("change", event => {
    const file = event.target.files && event.target.files[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      showToast("Please choose an image file.");
      imageInput.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showToast("Please choose an image smaller than 5 MB.");
      imageInput.value = "";
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      const image = createElement("image", {
        label: file.name,
        width: 360,
        height: 240
      });

      image.src = reader.result;

      image.style.objectFit = "contain";

      image.addEventListener("load", snapshot, {
        once: true
      });

      showToast("Image added to your canvas");
    };

    reader.readAsDataURL(file);

    imageInput.value = "";
  });

  /* CANVAS SELECTION, DRAGGING AND RESIZING */

  canvas.addEventListener("pointerdown", event => {
    const handle = event.target.closest(".resize-handle");

    const element = event.target.closest(".design-element");

    if (handle && element) {
      event.preventDefault();

      selectElement(element);

      const canvasRect = canvas.getBoundingClientRect();

      resizeState = {
        element,
        handle: handle.dataset.handle,
        startX: event.clientX,
        startY: event.clientY,
        left: parseFloat(element.style.left),
        top: parseFloat(element.style.top),
        width: element.offsetWidth,
        height: element.offsetHeight,
        scale: canvasRect.width / 1080
      };

      return;
    }

    if (element) {
      selectElement(element);

      if (
        element.dataset.locked === "true" ||
        event.target.isContentEditable
      ) return;

      if (event.button !== 0) return;

      const canvasRect = canvas.getBoundingClientRect();

      dragState = {
        element,
        startX: event.clientX,
        startY: event.clientY,
        left: parseFloat(element.style.left),
        top: parseFloat(element.style.top),
        scale: canvasRect.width / 1080
      };

      event.preventDefault();

    } else {
      deselect();
    }
  });

  window.addEventListener("pointermove", event => {
    if (dragState) {
      const dx =
        (event.clientX - dragState.startX) / dragState.scale;

      const dy =
        (event.clientY - dragState.startY) / dragState.scale;

      dragState.element.style.left =
        Math.max(
          0,
          Math.min(
            1080 - dragState.element.offsetWidth,
            dragState.left + dx
          )
        ) + "px";

      dragState.element.style.top =
        Math.max(
          0,
          Math.min(
            700 - dragState.element.offsetHeight,
            dragState.top + dy
          )
        ) + "px";
    }

    if (resizeState) {
      const s = resizeState;

      const dx =
        (event.clientX - s.startX) / s.scale;

      const dy =
        (event.clientY - s.startY) / s.scale;

      let left = s.left;
      let top = s.top;
      let width = s.width;
      let height = s.height;

      if (s.handle.includes("e")) {
        width = Math.max(25, s.width + dx);
      }

      if (s.handle.includes("s")) {
        height = Math.max(20, s.height + dy);
      }

      if (s.handle.includes("w")) {
        width = Math.max(25, s.width - dx);
        left = s.left + (s.width - width);
      }

      if (s.handle.includes("n")) {
        height = Math.max(20, s.height - dy);
        top = s.top + (s.height - height);
      }

      s.element.style.left = left + "px";
      s.element.style.top = top + "px";
      s.element.style.width = width + "px";
      s.element.style.height = height + "px";
    }
  });

  window.addEventListener("pointerup", () => {
    if (dragState || resizeState) {
      snapshot();
    }

    dragState = null;
    resizeState = null;
  });

  /* DOUBLE CLICK TO EDIT TEXT */

  canvas.addEventListener("dblclick", event => {
    const element = event.target.closest(".text-element");

    if (!element) return;

    selectElement(element);

    element.setAttribute("contenteditable", "true");

    element.focus();

    const range = document.createRange();

    range.selectNodeContents(element);

    const selection = window.getSelection();

    selection.removeAllRanges();

    selection.addRange(range);
  });

  /* FINISH TEXT EDITING */

  canvas.addEventListener("focusout", event => {
    const el = event.target.closest(
      ".text-element[contenteditable='true']"
    );

    if (el) {
      el.removeAttribute("contenteditable");

      snapshot();
    }
  });

  canvas.addEventListener("input", event => {
    if (event.target.closest(".text-element")) {
      event.target.style.height = "auto";

      event.target.style.height =
        Math.max(30, event.target.scrollHeight) + "px";

      scheduleSave();
    }
  });

  /* TEXT STYLE CONTROLS */

  function selectedText() {
    if (!selected || selected.dataset.type !== "text") {
      showToast("Select a text layer first.");
      return null;
    }

    return selected;
  }

  controls.font.addEventListener("change", () => {
    const el = selectedText();

    if (!el) return;

    el.style.fontFamily = controls.font.value;

    snapshot();
  });

  controls.size.addEventListener("change", () => {
    const el = selectedText();

    if (!el) return;

    el.style.fontSize = controls.size.value + "px";

    snapshot();
  });

  controls.color.addEventListener("input", () => {
    if (selected && selected.dataset.type === "text") {
      selected.style.color = controls.color.value;
    }
  });

  controls.color.addEventListener("change", snapshot);

  document.querySelectorAll("[data-format]").forEach(button => {
    button.addEventListener("click", () => {
      const el = selectedText();

      if (!el) return;

      const property =
        button.dataset.format === "bold"
          ? "fontWeight"
          : "fontStyle";

      if (property === "fontWeight") {
        el.style.fontWeight =
          getComputedStyle(el).fontWeight === "700"
            ? "400"
            : "700";
      } else {
        el.style.fontStyle =
          getComputedStyle(el).fontStyle === "italic"
            ? "normal"
            : "italic";
      }

      snapshot();
    });
  });

  document.querySelectorAll("[data-align]").forEach(button => {
    button.addEventListener("click", () => {
      const el = selectedText();

      if (!el) return;

      el.style.textAlign = button.dataset.align;

      snapshot();
    });
  });

  /* BACKGROUND, GRID, OPACITY, LOCK AND LAYERS */

  controls.background.addEventListener("input", () => {
    canvas.style.backgroundColor = controls.background.value;

    scheduleSave();
  });

  controls.background.addEventListener("change", snapshot);

  document.querySelectorAll("[data-bg]").forEach(button => {
    button.addEventListener("click", () => {
      canvas.style.backgroundColor = button.dataset.bg;

      if (button.dataset.bg.startsWith("#")) {
        controls.background.value = button.dataset.bg;
      }

      snapshot();
    });
  });

  $("gridToggle").addEventListener("change", () => {
    canvas.classList.toggle(
      "show-grid",
      $("gridToggle").checked
    );
  });

  controls.shapeColor.addEventListener("change", () => {
    if (selected && selected.dataset.type === "shape") {
      selected.style.backgroundColor = controls.shapeColor.value;

      snapshot();
    }
  });

  controls.opacity.addEventListener("input", () => {
    if (!selected) return;

    selected.style.opacity =
      Number(controls.opacity.value) / 100;

    controls.opacityValue.textContent =
      controls.opacity.value + "%";
  });

  controls.opacity.addEventListener("change", snapshot);

  controls.lock.addEventListener("change", () => {
    if (!selected) return;

    selected.dataset.locked =
      String(controls.lock.checked);

    selected.classList.toggle(
      "locked",
      controls.lock.checked
    );

    snapshot();
  });

  $("deleteBtn").addEventListener("click", deleteSelected);

  $("clearBtn").addEventListener("click", () => {
    if (!canvas.querySelector(".design-element")) {
      return showToast("The canvas is already empty.");
    }

    if (!confirm("Clear every element from this design?")) {
      return;
    }

    canvas.querySelectorAll(".design-element").forEach(el => {
      el.remove();
    });

    deselect();

    updateEmptyState();

    snapshot();

    showToast("Canvas cleared");
  });

  $("bringForwardBtn").addEventListener("click", () => {
    if (!selected) {
      return showToast("Select a layer first.");
    }

    const max = Math.max(
      0,
      ...[...canvas.querySelectorAll(".design-element")]
        .map(el => Number(el.style.zIndex) || 1)
    );

    selected.style.zIndex = max + 1;

    snapshot();
  });

  $("sendBackwardBtn").addEventListener("click", () => {
    if (!selected) {
      return showToast("Select a layer first.");
    }

    const min = Math.min(
      1,
      ...[...canvas.querySelectorAll(".design-element")]
        .map(el => Number(el.style.zIndex) || 1)
    );

    selected.style.zIndex = Math.max(0, min - 1);

    snapshot();
  });

  /* ZOOM AND HISTORY BUTTONS */

  $("zoomIn").addEventListener("click", () => {
    setZoom(zoom + 10);
  });

  $("zoomOut").addEventListener("click", () => {
    setZoom(zoom - 10);
  });

  $("zoomRange").addEventListener("input", event => {
    setZoom(event.target.value);
  });

  $("undoBtn").addEventListener("click", () => {
    restoreSnapshot(historyIndex - 1);
  });

  $("redoBtn").addEventListener("click", () => {
    restoreSnapshot(historyIndex + 1);
  });

  /* SAVE BUTTON */

  $("saveBtn").addEventListener("click", () => {
    saveDesign();

    showToast("Design saved in this browser");
  });

  controls.name.addEventListener("input", scheduleSave);

  controls.name.addEventListener("change", snapshot);

  /* DOWNLOAD CANVAS AS PNG */

  $("downloadBtn").addEventListener("click", async () => {
    if (typeof window.html2canvas !== "function") {
      return showToast(
        "Export library did not load. Check your internet connection."
      );
    }

    const button = $("downloadBtn");

    const old = button.innerHTML;

    button.disabled = true;

    button.innerHTML =
      '<i class="fa-solid fa-spinner fa-spin"></i><span>Exporting</span>';

    deselect();

    try {
      const image = await window.html2canvas(canvas, {
        scale: 2,
        backgroundColor: null,
        useCORS: true,
        logging: false
      });

      const link = document.createElement("a");

      const safeName =
        (controls.name.value || "tintro-design")
          .trim()
          .replace(/[^a-z0-9-_]+/gi, "-");

      link.download =
        (safeName || "tintro-design") + ".png";

      link.href = image.toDataURL("image/png");

      link.click();

      showToast("PNG downloaded");

    } catch (error) {
      console.error(error);

      showToast("Could not export this design.");

    } finally {
      button.disabled = false;

      button.innerHTML = old;
    }
  });

  /* SIDEBAR PANEL NAVIGATION */

  document.querySelectorAll(".rail-tool").forEach(button => {
    button.addEventListener("click", () => {
      setPanel(button.dataset.panel);
    });
  });

  $("closePanelBtn").addEventListener("click", () => {
    $("assetPanel").classList.remove("mobile-open");
  });

  /* KEYBOARD SHORTCUTS */

  document.addEventListener("keydown", event => {
    const key = event.key.toLowerCase();

    const typing = event.target.matches(
      "input,textarea,select,[contenteditable='true']"
    );

    if (
      (event.ctrlKey || event.metaKey) &&
      key === "s"
    ) {
      event.preventDefault();

      saveDesign();

      showToast("Design saved");
    }

    if (
      (event.ctrlKey || event.metaKey) &&
      key === "z" &&
      !typing
    ) {
      event.preventDefault();

      restoreSnapshot(historyIndex - 1);
    }

    if (
      (event.ctrlKey || event.metaKey) &&
      key === "y" &&
      !typing
    ) {
      event.preventDefault();

      restoreSnapshot(historyIndex + 1);
    }

    if (
      (event.key === "Delete" || event.key === "Backspace") &&
      !typing &&
      selected
    ) {
      event.preventDefault();

      deleteSelected();
    }

    if (event.key === "Escape") {
      deselect();

      $("assetPanel").classList.remove("mobile-open");
    }
  });

  /* INITIAL SETUP */

  $("selectedProperties").style.opacity = ".45";

  controls.opacity.disabled = true;
  controls.lock.disabled = true;

  const hadSaved = loadDesign();

  updateEmptyState();

  setZoom(80);

  if (hadSaved) {
    showToast("Your last saved design was restored");
  }

  snapshot();

})();