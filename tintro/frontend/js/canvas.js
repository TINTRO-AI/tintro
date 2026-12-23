
/* =====================================
   TINTRO DESIGN EDITOR
===================================== */

const canvas = document.getElementById("designCanvas");

const fontFamily = document.getElementById("fontFamily");
const fontSize = document.getElementById("fontSize");
const textColor = document.getElementById("textColor");

const imageInput = document.getElementById("imageInput");

const addTextBtn = document.getElementById("addTextBtn");
const uploadImageBtn = document.getElementById("uploadImageBtn");
const gridBtn = document.getElementById("gridBtn");
const clearBtn = document.getElementById("clearBtn");

const undoBtn = document.getElementById("undoBtn");
const redoBtn = document.getElementById("redoBtn");
const saveBtn = document.getElementById("saveBtn");
const downloadBtn = document.getElementById("downloadBtn");

const zoomIn = document.getElementById("zoomIn");
const zoomOut = document.getElementById("zoomOut");
const zoomLevel = document.getElementById("zoomLevel");

let zoom = 100;
let saveTimer;

/* =====================================
   HELPER: REMOVE PLACEHOLDER
===================================== */

function removePlaceholder() {
    const placeholder = canvas.querySelector(".placeholder");

    if (placeholder) {
        placeholder.remove();
    }
}

/* =====================================
   HELPER: FOCUS CANVAS
===================================== */

function focusCanvas() {
    canvas.focus();
}

/* =====================================
   TEXT FORMATTING
===================================== */

document.querySelectorAll("[data-command]").forEach(button => {

    button.addEventListener("mousedown", event => {
        event.preventDefault();
    });

    button.addEventListener("click", () => {

        removePlaceholder();
        focusCanvas();

        const command = button.dataset.command;

        document.execCommand(command, false, null);

        scheduleSave();

    });

});

/* FONT FAMILY */

fontFamily.addEventListener("change", () => {

    removePlaceholder();
    focusCanvas();

    document.execCommand(
        "fontName",
        false,
        fontFamily.value
    );

    scheduleSave();

});

/* FONT SIZE */

fontSize.addEventListener("change", () => {

    removePlaceholder();
    focusCanvas();

    document.execCommand(
        "fontSize",
        false,
        "7"
    );

    canvas.querySelectorAll('font[size="7"]').forEach(font => {

        const span = document.createElement("span");

        span.style.fontSize = fontSize.value + "px";

        span.innerHTML = font.innerHTML;

        font.replaceWith(span);

    });

    scheduleSave();

});

/* TEXT COLOR */

textColor.addEventListener("input", () => {

    removePlaceholder();
    focusCanvas();

    document.execCommand(
        "foreColor",
        false,
        textColor.value
    );

    scheduleSave();

});

/* =====================================
   ADD TEXT
===================================== */

addTextBtn.addEventListener("click", () => {

    removePlaceholder();

    canvas.insertAdjacentHTML(
        "beforeend",
        '<h2 class="canvas-added-text">Your new text</h2>'
    );

    const newText = canvas.querySelector(
        ".canvas-added-text:last-child"
    );

    newText.focus();

    const range = document.createRange();
    range.selectNodeContents(newText);

    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);

    scheduleSave();

});

/* =====================================
   IMAGE UPLOAD
===================================== */

uploadImageBtn.addEventListener("click", () => {
    imageInput.click();
});

imageInput.addEventListener("change", event => {

    const file = event.target.files[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
        alert("Please select a valid image.");
        imageInput.value = "";
        return;
    }

    const reader = new FileReader();

    reader.onload = function(e) {

        removePlaceholder();

        const image = document.createElement("img");

        image.src = e.target.result;
        image.alt = file.name;

        canvas.appendChild(image);

        scheduleSave();

    };

    reader.readAsDataURL(file);

    // Allows selecting the same image again later
    imageInput.value = "";

});

/* =====================================
   GRID TOGGLE
===================================== */

gridBtn.addEventListener("click", () => {

    canvas.classList.toggle("show-grid");

    gridBtn.classList.toggle("active");

});

/* =====================================
   CLEAR CANVAS
===================================== */

clearBtn.addEventListener("click", () => {

    const confirmClear = confirm(
        "Are you sure you want to clear your design?"
    );

    if (!confirmClear) return;

    canvas.innerHTML = `
        <p class="placeholder">
            Start designing here...
        </p>
    `;

    scheduleSave();

});

/* =====================================
   UNDO AND REDO
===================================== */

undoBtn.addEventListener("click", () => {

    focusCanvas();

    document.execCommand("undo");

    scheduleSave();

});

redoBtn.addEventListener("click", () => {

    focusCanvas();

    document.execCommand("redo");

    scheduleSave();

});

/* =====================================
   ZOOM
===================================== */

function updateZoom() {

    canvas.style.transform = `scale(${zoom / 100})`;

    zoomLevel.textContent = zoom + "%";

}

zoomIn.addEventListener("click", () => {

    if (zoom < 150) {
        zoom += 10;
        updateZoom();
    }

});

zoomOut.addEventListener("click", () => {

    if (zoom > 50) {
        zoom -= 10;
        updateZoom();
    }

});

/* =====================================
   SAVE DESIGN
===================================== */

function saveDesign() {

    const design = {
        content: canvas.innerHTML,
        savedAt: new Date().toISOString()
    };

    try {
        localStorage.setItem(
            "tintroDesign",
            JSON.stringify(design)
        );

        saveBtn.innerHTML =
            '<i class="fa-solid fa-check"></i>';

        setTimeout(() => {
            saveBtn.innerHTML =
                '<i class="fa-solid fa-floppy-disk"></i>';
        }, 1200);

    } catch (error) {

        alert(
            "Could not save this design. Try removing large images."
        );

    }

}

function scheduleSave() {

    clearTimeout(saveTimer);

    saveTimer = setTimeout(saveDesign, 800);

}

saveBtn.addEventListener("click", saveDesign);

/* Autosave while editing */

canvas.addEventListener("input", scheduleSave);

/* Restore saved design */

function loadDesign() {

    try {

        const savedDesign = localStorage.getItem("tintroDesign");

        if (!savedDesign) return;

        const design = JSON.parse(savedDesign);

        if (design.content) {
            canvas.innerHTML = design.content;
        }

    } catch (error) {

        console.error("Could not restore saved design:", error);

    }

}

loadDesign();

/* =====================================
   DOWNLOAD AS PNG
===================================== */

downloadBtn.addEventListener("click", async () => {

    if (typeof html2canvas !== "function") {
        alert("Export library did not load. Check your internet connection.");
        return;
    }

    const oldText = downloadBtn.innerHTML;

    downloadBtn.innerHTML =
        '<i class="fa-solid fa-spinner fa-spin"></i> Exporting...';

    downloadBtn.disabled = true;

    try {

        const canvasImage = await html2canvas(canvas, {
            scale: 2,
            backgroundColor: "#ffffff",
            useCORS: true
        });

        const link = document.createElement("a");

        link.download = "tintro-design.png";

        link.href = canvasImage.toDataURL("image/png");

        link.click();

    } catch (error) {

        console.error("Export failed:", error);

        alert("Unable to export your design.");

    } finally {

        downloadBtn.innerHTML = oldText;
        downloadBtn.disabled = false;

    }

});

/* =====================================
   KEYBOARD SHORTCUTS
===================================== */

document.addEventListener("keydown", event => {

    if (!event.ctrlKey && !event.metaKey) return;

    const key = event.key.toLowerCase();

    if (key === "s") {

        event.preventDefault();
        saveDesign();

    }

});
