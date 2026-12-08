// ===== Cookbook =====
//
// How the book works:
// - The book is a stack of "leaves" (sheets of paper). Each leaf has a front and a back.
// - A leaf sits on the right half. Turning it rotates it to the left half, showing its back.
// - "faces" is the list of every page side in order: cover, contents, recipes..., add page.
//   Face 0 is the cover (front of leaf 0), face 1 is the back of leaf 0, and so on.
// - Recipes are saved in this browser (localStorage), so every person has their own book.

const STORAGE_KEY = "cookbook-recipes";

// ---------- Saving and loading ----------
function loadRecipes() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return JSON.parse(saved);
  } catch (e) { /* storage blocked: just use the samples */ }
  return [];
}

function saveRecipes() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(recipes));
    return true;
  } catch (e) {
    showToast("Couldn't save: the book is full. Try a smaller photo.");
    return false;
  }
}

// ---------- State ----------
let recipes = loadRecipes();
let turned = 0;          // how many leaves have been turned over
let leaves = [];         // the leaf elements
let faces = [];          // what goes on each page side
let editingId = null;    // id of the recipe being edited, or null
let draft = emptyDraft();// what's typed on the add page so far

function emptyDraft() {
  return { title: "", photo: "", ingredients: "", steps: "" };
}

const book = document.getElementById("book");

// ---------- Building the book ----------
function buildFaces() {
  const list = [{ type: "cover" }, { type: "contents" }];
  for (const r of recipes) list.push({ type: "recipe", recipe: r });
  list.push({ type: "add" });
  // the book ends with the back cover, which has to be the back of the last leaf
  // (an even number of faces), so add an empty page first if needed
  if (list.length % 2 === 0) list.push({ type: "blank" });
  list.push({ type: "back-cover" });
  return list;
}

function buildBook() {
  faces = buildFaces();
  book.innerHTML = "";
  leaves = [];

  for (let i = 0; i < faces.length / 2; i++) {
    const leaf = document.createElement("div");
    leaf.className = "leaf";

    const front = document.createElement("div");
    front.className = "face front";
    front.appendChild(renderFace(2 * i));

    const back = document.createElement("div");
    back.className = "face back";
    back.appendChild(renderFace(2 * i + 1));

    leaf.append(front, back);
    book.appendChild(leaf);
    leaves.push(leaf);
  }
  updateBook(false);
}

// Put every leaf in the right place (turned or not) and stack them correctly
function updateBook(animate = true) {
  if (!animate) book.classList.add("no-anim");
  leaves.forEach((leaf, i) => {
    const isTurned = i < turned;
    leaf.classList.toggle("turned", isTurned);
    // unturned leaves: the first one is on top. turned leaves: the last one turned is on top.
    leaf.style.zIndex = isTurned ? i + 1 : leaves.length - i;
    // only the two open pages can be seen, so hide every other sheet.
    // (Hidden 3D layers can show up as thin lines when the browser redraws, e.g. while typing.)
    const isOpenPage = i === turned || i === turned - 1;
    leaf.style.visibility = isOpenPage ? "" : "hidden";
  });
  book.classList.toggle("closed", turned === 0);
  book.classList.toggle("ended", turned === leaves.length);
  if (!animate) {
    book.offsetHeight;                      // let the browser apply it without animating
    book.classList.remove("no-anim");
  }
}

// Turn one page forward or back
function turnTo(target) {
  target = Math.max(0, Math.min(leaves.length, target));
  if (target === turned) return;
  const step = target > turned ? 1 : -1;
  let delay = 0;
  // while pages are turning, show every sheet so you can see them move
  leaves.forEach(leaf => (leaf.style.visibility = ""));
  // turn one leaf at a time, slightly after each other, so several pages "riffle"
  while (turned !== target) {
    const index = step === 1 ? turned : turned - 1;
    const leaf = leaves[index];
    turned += step;
    const t = turned;
    setTimeout(() => {
      leaf.classList.add("moving");
      updateLeaf(leaf, index, t);
      setTimeout(() => {
        // landed: put it in its normal place in the stack
        leaf.style.zIndex = index < t ? index + 1 : leaves.length - index;
        leaf.classList.remove("moving");
      }, 900);
    }, delay);
    delay += 140;
  }
  setTimeout(() => updateBook(), delay + 900);
  book.classList.toggle("closed", turned === 0);
  book.classList.toggle("ended", turned === leaves.length);
}

function updateLeaf(leaf, index, turnedNow) {
  leaf.classList.toggle("turned", index < turnedNow);
}

function next() { turnTo(turned + 1); }
function prev() { turnTo(turned - 1); }

// Which "turned" value shows a face: fronts are on the right, backs on the left
function turnedForFace(f) {
  return f % 2 === 0 ? f / 2 : (f + 1) / 2;
}
function goToFace(f) { turnTo(turnedForFace(f)); }

// Page numbers start at 1 on the contents page (face 1)
function pageNumber(f) { return f; }

// ---------- Drawing each kind of page ----------
function renderFace(f) {
  const face = faces[f];
  if (face.type === "cover") return coverPage();
  if (face.type === "back-cover") return backCover();

  const page = document.createElement("div");
  page.className = "page";
  const body = document.createElement("div");
  body.className = "page-body";

  if (face.type === "contents") body.appendChild(contentsPage());
  else if (face.type === "recipe") {
    body.appendChild(face.recipe.id === editingId ? editorPage(f, face.recipe) : recipePage(face.recipe));
  }
  else if (face.type === "add") body.appendChild(editorPage(f, null));
  else body.classList.add("blank-page");     // an empty page before the back cover

  page.append(body, pageFoot(f));
  return page;
}

function coverPage() {
  const cover = document.createElement("div");
  cover.className = "cover";
  cover.innerHTML = `
    <div class="cover-emoji">🍲</div>
    <h1></h1>
    <p></p>
    <span class="open-hint">click to open ›</span>`;
  cover.querySelector("h1").textContent = CONFIG.bookTitle;
  cover.querySelector("p").textContent = CONFIG.bookSubtitle;
  cover.addEventListener("click", next);
  return cover;
}

function backCover() {
  const cover = document.createElement("div");
  cover.className = "cover back-cover";
  // a button to turn back, so you're never stuck at the end of the book
  const btn = document.createElement("button");
  btn.className = "corner prev";
  btn.textContent = "‹";
  btn.title = "Previous page";
  btn.addEventListener("click", prev);
  cover.appendChild(btn);
  return cover;
}

// footer: page number, plus a turn button in the outer corner
function pageFoot(f) {
  const foot = document.createElement("div");
  foot.className = "page-foot";
  const isRightPage = f % 2 === 0;
  if (faces[f].type !== "blank") foot.textContent = pageNumber(f);

  const btn = document.createElement("button");
  btn.className = "corner " + (isRightPage ? "next" : "prev");
  btn.textContent = isRightPage ? "›" : "‹";
  btn.title = isRightPage ? "Next page" : "Previous page";
  btn.addEventListener("click", isRightPage ? next : prev);
  foot.appendChild(btn);
  return foot;
}

function contentsPage() {
  const wrap = document.createElement("div");
  wrap.className = "contents";
  wrap.innerHTML = `<h2>Contents</h2><ol></ol>`;
  const list = wrap.querySelector("ol");

  recipes.forEach((r, i) => {
    const f = i + 2;                          // recipe faces start at 2
    list.appendChild(contentsRow(r.title, f));
  });
  list.appendChild(contentsRow("✚ Add a new recipe", recipes.length + 2));
  return wrap;
}

function contentsRow(title, f) {
  const li = document.createElement("li");
  li.innerHTML = `<span class="c-title"></span><span class="dots"></span><span class="c-num"></span>`;
  li.querySelector(".c-title").textContent = title;
  li.querySelector(".c-num").textContent = pageNumber(f);
  li.addEventListener("click", () => goToFace(f));
  return li;
}

// A finished recipe: title, photo, ingredients, method
function recipePage(r) {
  const wrap = document.createElement("div");
  wrap.className = "recipe";
  wrap.style.cssText = "display:flex;flex-direction:column;height:100%";
  wrap.innerHTML = `
    <div class="page-tools">
      <button class="tool edit" title="Edit recipe">✏️</button>
      <button class="tool del" title="Delete recipe">🗑️</button>
    </div>
    <h2 class="r-title"></h2>
    <div class="r-middle">
      <div class="r-photo"></div>
      <div class="r-ingredients"><h3>Ingredients</h3><ul></ul></div>
    </div>
    <div class="r-steps"><h3>Method</h3><ol></ol></div>`;

  wrap.querySelector(".r-title").textContent = r.title;

  const photo = wrap.querySelector(".r-photo");
  if (r.photo) {
    const img = document.createElement("img");
    img.src = r.photo;
    img.alt = r.title;
    photo.appendChild(img);
  } else {
    photo.textContent = "🍽️";
  }

  fillList(wrap.querySelector(".r-ingredients ul"), r.ingredients);
  fillList(wrap.querySelector(".r-steps ol"), r.steps);

  wrap.querySelector(".edit").addEventListener("click", () => startEditing(r));
  wrap.querySelector(".del").addEventListener("click", () => deleteRecipe(r));
  return wrap;
}

function fillList(listEl, items) {
  for (const item of items) {
    const li = document.createElement("li");
    li.textContent = item;
    listEl.appendChild(li);
  }
}

// ---------- The add / edit page: 4 blobs ----------
// recipe = null for the add page, or the recipe being edited
function editorPage(f, recipe) {
  const data = recipe ? editDraft : draft;

  const wrap = document.createElement("div");
  wrap.className = "recipe editor";
  wrap.style.cssText = "display:flex;flex-direction:column;height:100%";
  wrap.innerHTML = `
    <p class="editor-label">${recipe ? "Editing this recipe" : "A new recipe"}</p>
    <div class="blob b-title">
      <span class="plus"><b>+</b> Recipe name</span>
      <input class="field" maxlength="60">
    </div>
    <div class="r-middle">
      <div class="blob b-photo">
        <span class="plus"><b>+</b> Photo</span>
      </div>
      <div class="blob b-ingredients">
        <span class="plus"><b>+</b> Ingredients</span>
        <textarea class="field" placeholder="One ingredient per line"></textarea>
      </div>
    </div>
    <div class="blob b-steps">
      <span class="plus"><b>+</b> How to make it</span>
      <textarea class="field" placeholder="One step per line"></textarea>
    </div>
    <div class="editor-actions">
      <button class="btn save">Save recipe</button>
      <button class="btn ghost cancel">${recipe ? "Cancel" : "Clear"}</button>
    </div>`;

  // the three text blobs
  setupBlob(wrap.querySelector(".b-title"), data, "title");
  setupBlob(wrap.querySelector(".b-ingredients"), data, "ingredients");
  setupBlob(wrap.querySelector(".b-steps"), data, "steps");

  // the photo blob opens the photo popup instead
  const photoBlob = wrap.querySelector(".b-photo");
  showPhotoIn(photoBlob, data.photo);
  photoBlob.addEventListener("click", () => {
    openPhotoModal(dataUrl => {
      data.photo = dataUrl;
      showPhotoIn(photoBlob, dataUrl);
    });
  });

  wrap.querySelector(".save").addEventListener("click", () => saveFromEditor(data, recipe));
  wrap.querySelector(".cancel").addEventListener("click", () => {
    if (recipe) {
      editingId = null;
      rebuildKeepingPlace();
    } else {
      draft = emptyDraft();
      rebuildKeepingPlace();
    }
  });
  return wrap;
}

// A blob shows "+ label" until you click it, then it turns into a text box
function setupBlob(blob, data, key) {
  const field = blob.querySelector(".field");
  field.value = data[key];
  if (field.value) blob.classList.add("active");

  blob.addEventListener("click", () => {
    blob.classList.add("active");
    field.focus();
  });
  field.addEventListener("input", () => { data[key] = field.value; });
  field.addEventListener("blur", () => {
    if (!field.value.trim()) blob.classList.remove("active");
  });
  // keep the arrow keys for typing, not for turning pages
  field.addEventListener("keydown", e => e.stopPropagation());
}

function showPhotoIn(blob, dataUrl) {
  blob.querySelectorAll("img, .change").forEach(el => el.remove());
  blob.classList.toggle("has-photo", !!dataUrl);
  if (dataUrl) {
    const img = document.createElement("img");
    img.src = dataUrl;
    const change = document.createElement("span");
    change.className = "change";
    change.textContent = "click to change";
    blob.append(img, change);
  }
}

// turn the text box into a list: one line = one item, empty lines skipped
function toLines(text) {
  return text.split("\n").map(s => s.trim()).filter(Boolean);
}

function saveFromEditor(data, recipe) {
  if (!data.title.trim()) {
    showToast("Give the recipe a name first");
    return;
  }
  const finished = {
    id: recipe ? recipe.id : "r" + Date.now(),
    title: data.title.trim(),
    photo: data.photo,
    ingredients: toLines(data.ingredients),
    steps: toLines(data.steps)
  };

  const before = recipes.slice();
  if (recipe) {
    recipes = recipes.map(r => (r.id === recipe.id ? finished : r));
    editingId = null;
  } else {
    recipes.push(finished);
    draft = emptyDraft();
  }

  if (!saveRecipes()) {           // didn't fit in storage: undo
    recipes = before;
    return;
  }

  rebuildKeepingPlace();
  showToast(recipe ? "Recipe updated ✓" : "Recipe added ✓");
  // jump to the recipe so you can see it
  const f = recipes.findIndex(r => r.id === finished.id) + 2;
  setTimeout(() => goToFace(f), 350);
}

let editDraft = null;
function startEditing(r) {
  editingId = r.id;
  editDraft = {
    title: r.title,
    photo: r.photo,
    ingredients: r.ingredients.join("\n"),
    steps: r.steps.join("\n")
  };
  rebuildKeepingPlace();
}

function deleteRecipe(r) {
  if (!confirm(`Delete "${r.title}"? This can't be undone.`)) return;
  recipes = recipes.filter(x => x.id !== r.id);
  saveRecipes();
  rebuildKeepingPlace();
  showToast("Recipe deleted");
}

// rebuild the pages but stay on the same spread
function rebuildKeepingPlace() {
  const keep = turned;
  buildBook();
  turned = Math.min(keep, leaves.length);
  updateBook(false);
}

// ---------- Photos ----------
const modal = document.getElementById("photoModal");
const qrBox = document.getElementById("qrBox");
const qrStatus = document.getElementById("qrStatus");
const filePick = document.getElementById("filePick");
let onPhotoChosen = null;
let pollTimer = null;

function openPhotoModal(callback) {
  onPhotoChosen = callback;
  modal.hidden = false;
  startPhoneUpload();
}

function closePhotoModal() {
  modal.hidden = true;
  stopPolling();
  onPhotoChosen = null;
  filePick.value = "";
}

function photoChosen(dataUrl) {
  if (onPhotoChosen) onPhotoChosen(dataUrl);
  closePhotoModal();
  showToast("Photo added ✓");
}

document.getElementById("closePhoto").addEventListener("click", closePhotoModal);
modal.addEventListener("click", e => { if (e.target === modal) closePhotoModal(); });

// Option 2: a file from this computer
filePick.addEventListener("change", async () => {
  const file = filePick.files[0];
  if (!file) return;
  try {
    photoChosen(await shrinkImage(file));
  } catch (e) {
    showToast("That file doesn't look like a picture");
  }
});

// Make a photo small enough to save (max 700px, JPEG)
function shrinkImage(fileOrBlob, maxSize = 700, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(fileOrBlob);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", quality));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(); };
    img.src = url;
  });
}

// Option 1: phone camera through a QR code
// 1. make a random code and show a QR for upload.html?code=...
// 2. the phone takes a photo and uploads it to Supabase as <code>.jpg
// 3. here we check every 2 seconds whether <code>.jpg exists yet
function phoneUploadReady() {
  return CONFIG.supabaseUrl && CONFIG.supabaseAnonKey;
}

function startPhoneUpload() {
  stopPolling();
  if (!phoneUploadReady()) {
    qrBox.innerHTML = `<p class="no-setup">Phone upload isn't set up yet.<br>Add your Supabase details in <b>config.js</b>.</p>`;
    qrStatus.textContent = "";
    return;
  }

  const code = randomCode();
  const link = new URL("upload.html", location.href);
  link.searchParams.set("code", code);

  qrBox.innerHTML = makeQRSvg(link.href);
  qrStatus.innerHTML = `Scan with your phone camera<br><a href="${link.href}" target="_blank">or open the link</a>`;

  const started = Date.now();
  pollTimer = setInterval(async () => {
    if (Date.now() - started > 10 * 60 * 1000) {      // give up after 10 minutes
      stopPolling();
      qrStatus.textContent = "This code expired. Close and try again.";
      return;
    }
    const blob = await checkForPhonePhoto(code);
    if (blob) {
      stopPolling();
      qrStatus.textContent = "Got it! Adding the photo...";
      try { photoChosen(await shrinkImage(blob)); }
      catch (e) { qrStatus.textContent = "Something went wrong with that photo. Try again."; }
    }
  }, 2000);
}

function stopPolling() {
  clearInterval(pollTimer);
  pollTimer = null;
}

async function checkForPhonePhoto(code) {
  const url = `${CONFIG.supabaseUrl}/storage/v1/object/public/${CONFIG.bucket}/${code}.jpg?t=${Date.now()}`;
  try {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return null;
    return await res.blob();
  } catch (e) {
    return null;                  // no internet for a moment: just try again next time
  }
}

function randomCode() {
  const chars = "abcdefghijkmnpqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return Array.from(bytes, b => chars[b % chars.length]).join("");
}

// ---------- Little helpers ----------
const toast = document.getElementById("toast");
let toastTimer = null;
function showToast(text) {
  toast.textContent = text;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (toast.hidden = true), 2200);
}

// arrow keys turn pages (but not while typing in a box)
document.addEventListener("keydown", e => {
  if (!modal.hidden) {
    if (e.key === "Escape") closePhotoModal();
    return;
  }
  if (e.key === "ArrowRight") next();
  if (e.key === "ArrowLeft") prev();
});

buildBook();