import { find } from "../data/find.js";
const el = (id) => document.getElementById(id);
const field = el("feeling"),
  list = el("matches"),
  form = el("generate"),
  status = el("status"),
  audio = el("prayer-audio");
const fixed = form.parentElement.dataset.emotion;
const key = "mindrest_prayer_used_date";
const today = () => {
  const d = new Date();
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
};
let locked = "",
  busy = false,
  options = [],
  index = -1;
function check() {
  try {
    locked = localStorage.getItem(key) || locked;
  } catch {}
  form.hidden = locked === today();
  const invitation = el("prayer-invitation");
  if (invitation) {
    invitation.hidden = form.hidden;
    el("prayer-prompt").hidden = form.hidden;
    el("prayer-rest").hidden = !form.hidden;
    el("prayer-next").hidden = !form.hidden;
    return;
  }
  el("limit").hidden = !form.hidden;
}
function lock() {
  locked = today();
  try {
    localStorage.setItem(key, locked);
  } catch {}
  check();
}
check();
window.addEventListener("storage", check);
window.addEventListener("pageshow", check);
setInterval(check, 60000);
function hide() {
  if (!field) return;
  list.hidden = true;
  index = -1;
  field.setAttribute("aria-expanded", "false");
  field.removeAttribute("aria-activedescendant");
}
function select(name) {
  field.value = name;
  field.focus();
  hide();
  status.textContent = "";
  document
    .querySelectorAll("[data-pick]")
    .forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.pick === name)),
    );
}
function suggest() {
  index = -1;
  field.removeAttribute("aria-activedescendant");
  options = find(field.value).slice(0, 6);
  list.replaceChildren();
  options.forEach(({ name }, i) => {
    const item = document.createElement("div");
    item.setAttribute("role", "option");
    item.id = "match-" + i;
    item.textContent = name;
    item.onmousedown = (e) => e.preventDefault();
    item.onclick = () => select(name);
    list.append(item);
  });
  list.hidden = !options.length;
  field.setAttribute("aria-expanded", String(!list.hidden));
  status.textContent = options.length
    ? ""
    : "No match yet. Try “worried” or browse all prayers.";
}
if (field) {
  field.oninput = () => {
    document
      .querySelectorAll("[data-pick]")
      .forEach((b) => b.removeAttribute("aria-pressed"));
    if (field.value.trim()) suggest();
    else {
      hide();
      status.textContent = "";
    }
  };
  field.onkeydown = (e) => {
    if (e.key === "Escape") hide();
    if (["ArrowDown", "ArrowUp"].includes(e.key)) {
      e.preventDefault();
      if (list.hidden) suggest();
      if (!options.length) return;
      index =
        (index +
          (e.key === "ArrowDown" ? 1 : index === -1 ? 0 : -1) +
          options.length) %
        options.length;
      [...list.children].forEach((c, i) =>
        c.setAttribute("aria-selected", String(i === index)),
      );
      field.setAttribute("aria-activedescendant", "match-" + index);
    }
    if (e.key === "Enter" && index >= 0) {
      e.preventDefault();
      select(options[index].name);
    }
  };
  document.addEventListener("click", (e) => {
    if (!list.contains(e.target) && e.target !== field) hide();
  });
  field.addEventListener("blur", () =>
    setTimeout(() => {
      if (document.activeElement !== field) hide();
    }, 180),
  );
  document
    .querySelectorAll("[data-pick]")
    .forEach((b) => (b.onclick = () => select(b.dataset.pick)));
}
audio.onerror = () => {
  audio.hidden = true;
  el("audio-error").hidden = false;
};
form.onsubmit = async (e) => {
  e.preventDefault();
  check();
  if (form.hidden || busy) return;
  let emotion = fixed;
  if (!fixed) {
    const text = field.value.trim(),
      first = text && find(text)[0];
    if (!first || first.name.toLowerCase() !== text.toLowerCase()) {
      field.focus();
      suggest();
      if (options.length)
        status.textContent = "Choose a feeling before using your daily prayer.";
      return;
    }
    emotion = first.name;
    hide();
  }
  busy = true;
  form.querySelectorAll("button,input").forEach((b) => (b.disabled = true));
  status.textContent = "Preparing your prayer and audio…";
  try {
    const response = await fetch(
      "https://yanissesanabria.com/api/generate.php",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ emotion }),
        signal: AbortSignal.timeout(90000),
      },
    );
    if (response.status === 429) {
      status.textContent = "";
      lock();
      return;
    }
    if (!response.ok) throw Error();
    const data = await response.json();
    if (typeof data.text !== "string" || !data.text.trim()) throw Error();
    el("words").textContent = data.text.replace(/\*\*(.*?)\*\*/g, "$1");
    audio.hidden = true;
    el("audio-error").hidden = true;
    audio.pause();
    audio.removeAttribute("src");
    if (
      typeof data.audio_url === "string" &&
      /^https:\/\//i.test(data.audio_url)
    ) {
      audio.hidden = false;
      audio.src = data.audio_url;
    } else {
      audio.hidden = true;
      el("audio-error").hidden = false;
    }
    status.textContent = "";
    el("answer").hidden = false;
    lock();
    el("answer").querySelector("h2").focus();
    document.dispatchEvent(
      new CustomEvent("mr:generated", { detail: emotion }),
    );
  } catch {
    status.textContent =
      "We couldn’t load your prayer. Please try again or listen on YouTube.";
  } finally {
    busy = false;
    form.querySelectorAll("button,input").forEach((b) => (b.disabled = false));
  }
};
