const $ = (id) => document.getElementById(id);
const images = { person: null, garment: null };
const idr = (n) => "Rp" + Math.round(n).toLocaleString("id-ID");

// Shrink photos in the browser: re-encoding to JPEG drops camera metadata
// (including GPS) and keeps us under the API's 4 MB limit.
async function loadImage(file) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.88);
}

function wireUpload(inputId, previewId, key) {
  $(inputId).addEventListener("change", async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    images[key] = await loadImage(file);
    const preview = $(previewId);
    preview.src = images[key];
    preview.hidden = false;
    preview.previousElementSibling.hidden = true;
  });
}
wireUpload("personFile", "personPreview", "person");
wireUpload("garmentFile", "garmentPreview", "garment");

const SIZES = ["XS", "S", "M", "L", "XL", "XXL"];
function fitCheck() {
  const ease = Number($("chest").value) - Number($("myChest").value);
  const wanted = Number($("fitPref").value);
  const sizeGap = Math.abs(SIZES.indexOf($("labelSize").value) - SIZES.indexOf($("usualSize").value));
  let score = 100 - Math.min(60, Math.abs(ease - wanted) * 4) - sizeGap * 8;
  score = Math.max(5, Math.min(98, Math.round(score)));
  const price = Number($("price").value) || 0;
  const wears = Math.max(1, Number($("wears").value) || 1);
  const perWear = price / wears;
  const verdict =
    ease < 0 ? "Too tight — the garment is smaller than your chest. In thrift there is no other size, so walk away."
    : ease < 3 ? "Very snug. Fine only if the fabric stretches."
    : Math.abs(ease - wanted) <= 4 ? "Right in your comfort zone for the fit you like."
    : ease > wanted ? "Roomier than your usual fit — good for layering, check the shoulders in the preview."
    : "Closer than your usual fit — check movement room in the preview.";
  const value = perWear <= 5000 ? "Excellent value per wear." : perWear <= 15000 ? "Fair value per wear." : "Pricey per wear — only if you truly love it.";
  $("verdict").className = "verdict" + (score < 60 ? " warn" : "");
  $("verdict").innerHTML =
    `<b class="score">${score}/100 fit confidence</b> · ${ease} cm of ease<br>${verdict}<br>` +
    `Cost per wear at ${wears} wears a year: <b>${idr(perWear)}</b> — ${value}`;
  return { score, ease, perWear };
}
["title","price","labelSize","usualSize","chest","myChest","fitPref","wears"].forEach((id) =>
  $(id).addEventListener("input", fitCheck));
fitCheck();

async function poll(id) {
  for (let i = 0; i < 40; i++) {
    const res = await fetch(`/api/tryon/${id}`).catch(() => null);
    const body = res ? await res.json().catch(() => ({})) : {};
    if (!res || res.status >= 500) { // transient upstream hiccup: keep polling
      $("status").textContent = `Creating your try-on… (${i * 3}s)`;
      await new Promise((r) => setTimeout(r, 3000));
      continue;
    }
    if (body.status === "success") return body.resultUrl;
    if (body.status === "failed") throw new Error(body.message || "That photo could not be used. Try a clearer full-body photo.");
    $("status").textContent = `Creating your try-on… (${i * 3}s)`;
    await new Promise((r) => setTimeout(r, 3000));
  }
  throw new Error("This is taking longer than usual. Please try again.");
}

$("tryBtn").addEventListener("click", async () => {
  if (!images.person || !images.garment) { $("status").textContent = "Add both photos first."; return; }
  if (!$("consent").checked) { $("status").textContent = "Tick the consent box first — your photo is never processed without it."; return; }
  $("tryBtn").disabled = true;
  $("status").textContent = "Uploading securely…";
  try {
    const res = await fetch("/api/tryon", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        personImage: images.person,
        garmentImage: images.garment,
        title: $("title").value,
        consent: true,
        requestId: "pasdulu-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
      }),
    });
    const body = await res.json();
    if (!res.ok) throw new Error(body.message || "Try-on failed.");
    const resultUrl = await poll(body.id);
    $("resultImg").src = resultUrl;
    $("resultCard").hidden = false;
    $("status").textContent = "Done — that is you in it, before you spend a rupiah.";
    $("resultCard").scrollIntoView({ behavior: "smooth" });
  } catch (error) {
    $("status").textContent = error.message;
  } finally {
    $("tryBtn").disabled = false;
  }
});

function renderSaved() {
  const looks = JSON.parse(localStorage.getItem("pasdulu-looks") || "[]");
  $("saved").innerHTML = looks.length
    ? looks.map((l) => `<figure><img src="${l.img}" alt=""><figcaption>${l.title} · fit ${l.score}/100 · ${idr(l.price)}</figcaption></figure>`).join("")
    : `<p class="small">Nothing saved yet. Your shortlist stays on this device.</p>`;
}
renderSaved();

$("saveBtn").addEventListener("click", () => {
  const looks = JSON.parse(localStorage.getItem("pasdulu-looks") || "[]");
  looks.unshift({ img: $("resultImg").src, title: $("title").value, score: fitCheck().score, price: Number($("price").value) || 0 });
  localStorage.setItem("pasdulu-looks", JSON.stringify(looks.slice(0, 12)));
  renderSaved();
  $("status").textContent = "Saved to your shortlist.";
});

$("captionBtn").addEventListener("click", () => {
  const { score } = fitCheck();
  $("caption").hidden = false;
  $("caption").value =
    `${$("title").value} — ${idr(Number($("price").value) || 0)}\n` +
    `Size ${$("labelSize").value} · chest ${$("chest").value} cm · one piece only, no restock.\n` +
    `Fit confidence ${score}/100 for a usual size ${$("usualSize").value}. ` +
    `Preview is AI-generated so you can see it on a person before buying; measurements above are the real garment.\n` +
    `First to pay takes it. No returns on thrift — check the measurements, then decide.`;
  $("caption").select();
});
