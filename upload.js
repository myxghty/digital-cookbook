// ===== Phone page: take a photo and send it to the computer =====
// The computer made a random code and put it in the link (upload.html?code=...).
// We upload the photo to Supabase Storage as <code>.jpg, and the computer is
// checking for that exact file every 2 seconds.

const code = new URLSearchParams(location.search).get("code") || "";

const stepTake = document.getElementById("stepTake");
const stepSend = document.getElementById("stepSend");
const stepDone = document.getElementById("stepDone");
const stepError = document.getElementById("stepError");
const camera = document.getElementById("camera");
const preview = document.getElementById("preview");
const sendBtn = document.getElementById("sendBtn");

let photoBlob = null;

function show(step) {
  for (const s of [stepTake, stepSend, stepDone, stepError]) s.hidden = s !== step;
}

function showError(text) {
  document.getElementById("errorText").textContent = text;
  show(stepError);
}

// the code must look like the ones the computer makes
if (!/^[a-z0-9]{8,32}$/.test(code)) {
  showError("This link doesn't work. Scan the QR code on the computer again.");
} else if (!CONFIG.supabaseUrl || !CONFIG.supabaseAnonKey) {
  showError("Phone upload isn't set up yet (Supabase details missing in config.js).");
}

// a photo was taken: shrink it and show it
camera.addEventListener("change", async () => {
  const file = camera.files[0];
  if (!file) return;
  try {
    photoBlob = await shrinkToBlob(file);
    preview.src = URL.createObjectURL(photoBlob);
    show(stepSend);
  } catch (e) {
    showError("That didn't work as a picture. Try again.");
  }
});

document.getElementById("retakeBtn").addEventListener("click", () => {
  camera.value = "";
  camera.click();
});

// upload it to Supabase Storage
sendBtn.addEventListener("click", async () => {
  sendBtn.disabled = true;
  sendBtn.textContent = "Sending...";
  try {
    const url = `${CONFIG.supabaseUrl}/storage/v1/object/${CONFIG.bucket}/${code}.jpg`;
    const headers = {
      apikey: CONFIG.supabaseAnonKey,
      "Content-Type": "image/jpeg"
    };
    // old-style "anon" keys (they start with "eyJ") also go in the Authorization header.
    // new "sb_publishable_..." keys must NOT, Supabase only accepts them in "apikey".
    if (CONFIG.supabaseAnonKey.startsWith("eyJ")) {
      headers.Authorization = `Bearer ${CONFIG.supabaseAnonKey}`;
    }
    const res = await fetch(url, { method: "POST", headers, body: photoBlob });
    if (res.ok) {
      show(stepDone);
      return;
    }

    // it failed: read what Supabase says, so we know WHY
    const text = await res.text();
    let message = text;
    try { message = JSON.parse(text).message || text; } catch (e) { /* not JSON, keep the text */ }

    if (/duplicate|already exists/i.test(message)) {
      showError("A photo was already sent with this code. On the computer, close the photo box and open it again for a new QR code.");
      return;
    }
    failed(`Error ${res.status}: ${message}`);
  } catch (e) {
    // the request didn't even reach Supabase (no internet, wrong URL, blocked)
    failed(`Couldn't reach Supabase: ${e.message}`);
  }
});

// show the reason under the button, and let them try again
function failed(reason) {
  sendBtn.disabled = false;
  sendBtn.textContent = "Try sending again";
  let box = document.getElementById("errorDetails");
  if (!box) {
    box = document.createElement("p");
    box.id = "errorDetails";
    box.style.cssText = "color:#b5543c;font-size:0.85rem;margin-top:14px;word-break:break-word";
    stepSend.appendChild(box);
  }
  box.textContent = reason;
  console.error(reason);
}

// phone photos are huge: make it max 1200px so it uploads fast
function shrinkToBlob(file, maxSize = 1200, quality = 0.85) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      canvas.toBlob(b => (b ? resolve(b) : reject()), "image/jpeg", quality);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(); };
    img.src = url;
  });
}