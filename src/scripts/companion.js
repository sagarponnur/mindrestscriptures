const $ = (id) => document.getElementById(id);
const voice = $("prayer-audio");
const notify = (message) => ($("feedback").textContent = message);
const storageKey = "mr-companion-v1";
const defaults = {
  favorites: [],
  recent: [],
  remember: false,
  period: "auto",
  streak: 0,
};
let state;
function restore() {
  state = { ...defaults };
  try {
    const data = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(data?.favorites) && Array.isArray(data?.recent))
      Object.assign(state, data);
  } catch {}
}
restore();
function store(changes) {
  const next = { ...state, ...changes };
  try {
    localStorage.setItem(storageKey, JSON.stringify(next));
    state = next;
    notify("");
    return true;
  } catch {
    notify(
      "Couldn’t save on this device. Check browser storage and available space.",
    );
    return false;
  }
}

const period = $("period");
if (period) {
  period.value = state.period;
  period.onchange = () => {
    store({ period: period.value });
    clock();
  };
}
function day() {
  const d = new Date();
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000;
}
function clock() {
  if (period) {
    const h = new Date().getHours();
    const auto =
      h < 5 || h >= 21
        ? "Night"
        : h < 12
          ? "Morning"
          : h < 17
            ? "Afternoon"
            : "Evening";
    const part = period.value === "auto" ? auto : period.value;
    $("greeting").textContent =
      part === "Night" ? "Peaceful night" : "Good " + part.toLowerCase();
  }
  const gap = day() - state.last;
  const count = state.streak;
  $("prayed").querySelector("span").textContent =
    gap === 0
      ? "Prayed · " + count + " day" + (count === 1 ? "" : "s")
      : gap === 1
        ? "I prayed today · " + count + "d"
        : "I prayed today";
  $("prayed").setAttribute("aria-pressed", String(gap === 0));
}
$("prayed").onclick = () => {
  const d = day();
  if (state.last === d) return;
  store({ last: d, streak: state.last === d - 1 ? state.streak + 1 : 1 });
  clock();
};
clock();
setInterval(clock, 30000);
window.addEventListener("pageshow", clock);
for (const id of ["mix", "library"]) {
  const button = $(id),
    panel = $(button.getAttribute("aria-controls"));
  button.onclick = () => {
    panel.hidden = !panel.hidden;
    button.setAttribute("aria-expanded", String(!panel.hidden));
  };
}

// Keep each background track on a separate gain control, including on mobile.
let ctx;
const tracks = [...document.querySelectorAll(".track audio")];
for (const audio of tracks) {
  const button = audio.parentElement.querySelector("button");
  const slider = audio.parentElement.querySelector("input");
  let gain;
  function level() {
    const volume = Number(slider.value) / 100;
    if (gain) gain.gain.setTargetAtTime(volume, ctx.currentTime, 0.02);
    else audio.volume = volume;
  }
  slider.oninput = level;
  function reflect() {
    button.setAttribute("aria-pressed", String(!audio.paused));
    $("mix").firstElementChild.style.color = tracks.some((t) => !t.paused)
      ? "var(--gold)"
      : "";
  }
  audio.onplay = audio.onpause = reflect;
  button.onclick = async () => {
    if (!audio.paused) return audio.pause();
    try {
      if (window.AudioContext) {
        ctx ??= new AudioContext();
        if (!gain) {
          gain = ctx.createGain();
          ctx
            .createMediaElementSource(audio)
            .connect(gain)
            .connect(ctx.destination);
        }
        await ctx.resume();
      }
      level();
      await audio.play();
    } catch {
      notify("Unable to start this sound. Please try again.");
    }
  };
}
function silence() {
  tracks.forEach((t) => t.pause());
}
$("silence").onclick = silence;
let deadline = 0;
function countdown() {
  const seconds = Math.ceil((deadline - Date.now()) / 1000);
  if (deadline && seconds <= 0) {
    voice.pause();
    silence();
    deadline = 0;
    $("sleep").value = "0";
    notify("Sleep timer finished. All audio paused.");
  }
  $("left").textContent = deadline
    ? Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0")
    : "";
}
$("sleep").onchange = () => {
  const minutes = Number($("sleep").value);
  deadline = minutes ? Date.now() + minutes * 60000 : 0;
  notify("");
  countdown();
};
setInterval(countdown, 1000);
document.addEventListener("visibilitychange", () => {
  clock();
  countdown();
});
$("rate").onchange = () => (voice.playbackRate = Number($("rate").value));
voice.addEventListener(
  "loadedmetadata",
  () => (voice.playbackRate = Number($("rate").value)),
);
$("restart").onclick = () => {
  voice.currentTime = 0;
  voice
    .play()
    .catch(() =>
      notify("Couldn’t replay audio. Your prayer is still available to read."),
    );
};

// Store only chosen items, with text as a fallback for expired audio.
let current, sessionPrayer;
const written = $("save-reading") && {
  id: location.pathname,
  title: document.querySelector("h1").innerText,
  text: document.querySelector(".written").innerText,
  url: "",
};
function favorite(item) {
  return state.favorites.some((f) => f.id === item.id);
}
function toggle(item) {
  if (!item) return;
  const favorites = favorite(item)
    ? state.favorites.filter((f) => f.id !== item.id)
    : [item, ...state.favorites];
  store({ favorites });
  render();
}
$("favorite").onclick = () => toggle(current);
if (written) $("save-reading").onclick = () => toggle(written);
document.addEventListener("mr:library", (e) => {
  sessionPrayer = e.detail;
  read(sessionPrayer);
});
document.addEventListener("mr:reset", () => {
  current = sessionPrayer = null;
  voice.pause();
  voice.removeAttribute("src");
  voice.load();
  $("answer").hidden = true;
});
$("share-prayer").onclick = async () => {
  if (!current?.link) return;
  const url=current.link;
  try {
    if(navigator.share) await navigator.share({title:current.title,url});
    else {
      await navigator.clipboard.writeText(url);
      $("share-result").textContent="Link copied.";
    }
  } catch(err) {
    if(err.name!=="AbortError") $("share-result").textContent=url;
  }
};
function read(item) {
  current = item;
  $("reference").textContent = item.reference || "";
  $("reference").hidden = !item.reference;
  $("share-prayer").hidden = !item.link;
  $("share-result").textContent = "";
  voice.pause();
  voice.removeAttribute("src");
  voice.hidden = true;
  $("audio-error").hidden = true;
  if (/^https:\/\//i.test(item.url)) {
    voice.src = item.url;
    voice.hidden = false;
  }
  $("answer").hidden = false;
  $("words").textContent = item.text;
  $("words").scrollTop=0;
  const heading = $("answer").querySelector("h2");
  heading.textContent = item.title;
  heading.focus({ preventScroll: true });
  $("answer").scrollIntoView({ block: "start" });
  render();
}
$("remember").onchange = (e) => {
  store({ remember: e.target.checked });
  render();
};
voice.addEventListener("playing", () => {
  if (!state.remember || !current || current.id === state.recent[0]?.id) return;
  store({
    recent: [current, ...state.recent.filter((p) => p.id !== current.id)].slice(
      0,
      10,
    ),
  });
  render();
});
$("clear").onclick = () => {
  store({ recent: [] });
  render();
};
function render() {
  $("return-prayer").hidden =
    !sessionPrayer || current?.id === sessionPrayer.id;
  $("remember").checked = state.remember;
  $("clear").hidden = !state.recent.length;
  for (const [id, item, label] of [
    ["favorite", current, "Save prayer"],
    ["save-reading", written, "Save written prayer"],
  ]) {
    if (!item) continue;
    $(id).setAttribute("aria-pressed", String(favorite(item)));
    $(id).querySelector("span").textContent = favorite(item)
      ? "Saved · Remove"
      : label;
  }
  const box = $("saved");
  box.replaceChildren();
  for (const [title, items] of [
    ["Favorites", state.favorites],
    ["Recently played", state.recent],
  ]) {
    const heading = document.createElement("h3");
    heading.textContent = title;
    box.append(heading);
    if (!items.length)
      box.append(
        title === "Favorites"
          ? "Save a written or audio prayer to find it here."
          : "No recent plays saved.",
      );
    for (const item of items) {
      const row = document.createElement("div"),
        open = document.createElement("button"),
        action = document.createElement("button");
      row.className = "saved-row";
      open.textContent = item.title;
      open.onclick = () => read(item);
      action.textContent = favorite(item) ? "Unfavorite" : "Favorite";
      action.onclick = () => toggle(item);
      row.append(open, action);
      box.append(row);
    }
  }
}
render();

$("return-prayer").onclick = () => read(sessionPrayer);
function sync() {
  restore();
  if (period) period.value = state.period;
  clock();
  render();
}
window.addEventListener("storage", (e) => {
  if (!e.key || e.key === storageKey) sync();
});
window.addEventListener("pageshow", (e) => {
  if (e.persisted) sync();
});

// Keep native controls until the accessible player is connected.
const playButton = $("play-toggle"), seek = $("prayer-progress");
const mute = $("voice-mute"), volume = $("voice-volume");
const prayerTime = $("prayer-time");
function formatPrayerTime(seconds) {
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}
function displayProgress() {
  const duration = voice.duration;
  seek.disabled = !Number.isFinite(duration) || duration <= 0;
  seek.value = seek.disabled ? "0" : String(100 * voice.currentTime / duration);
  const total = seek.disabled ? "–:––" : formatPrayerTime(Math.round(duration));
  const elapsed = voice.ended && !seek.disabled ? total : formatPrayerTime(Math.floor(voice.currentTime || 0));
  const label = elapsed + " / " + total;
  if (prayerTime.textContent !== label) prayerTime.textContent = label;
  seek.setAttribute("aria-valuetext", seek.disabled ? "Loading" : elapsed + " of " + total);
}
function reflectPlayback(event) {
  const playing = !voice.paused && !voice.ended;
  playButton.classList.toggle("active", playing);
  playButton.setAttribute("aria-label", playing ? "Pause prayer" : voice.ended ? "Replay prayer" : "Play prayer");
  $("play-state").textContent = voice.ended ? "Prayer complete" :
    playing ? (event?.type === "waiting" || voice.readyState < 3 ? "Loading…" : "Playing") :
    voice.currentTime ? "Paused" : "Ready to listen";
  displayProgress();
}
for (const name of ["loadstart","emptied","play","playing","waiting","pause","ended","canplay","seeked","loadedmetadata"])
  voice.addEventListener(name, reflectPlayback);
voice.addEventListener("timeupdate", displayProgress);
voice.addEventListener("durationchange", displayProgress);
playButton.onclick = () => {
  if (!voice.paused && !voice.ended) return voice.pause();
  if (voice.ended) voice.currentTime = 0;
  voice.play().catch(() => notify("Couldn’t play this recording. Try again or read the prayer below."));
};
seek.oninput = () => {
  if (!seek.disabled) voice.currentTime = voice.duration * Number(seek.value) / 100;
  displayProgress();
};
function reflectVolume() {
  const silent = voice.muted || voice.volume === 0;
  mute.classList.toggle("active", silent);
  mute.setAttribute("aria-label", silent ? "Unmute prayer" : "Mute prayer");
  volume.value = String(Math.round(voice.volume * 100));
}
voice.addEventListener("volumechange", reflectVolume);
mute.onclick = () => {
  if (voice.volume === 0) { voice.volume = 1; voice.muted = false; }
  else voice.muted = !voice.muted;
};
volume.oninput = () => {
  voice.volume = Number(volume.value) / 100;
  voice.muted = false;
};
reflectPlayback();
reflectVolume();
voice.controls = false;
$("prayer-controls").hidden = false;
