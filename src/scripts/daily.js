import { dayNumber, dailyVerse, topics } from "../data/daily.js";
const box = document.querySelector("#verse .versebox");
const btn = document.getElementById("copy");
let last;
function update() {
  const day = dayNumber();
  if (last === day) return;
  last = day;
  const [ref, text] = dailyVerse(day);
  box.querySelector("blockquote").textContent = "“" + text + "”";
  box.querySelector("cite").textContent = ref + " · World English Bible";
  const entries = topics(day);
  document.querySelectorAll(".topics a").forEach((a, i) => {
    const { url, title, desc } = entries[i];
    a.href = url;
    a.querySelector("h3").textContent = title;
    a.querySelector("span").textContent = desc;
  });
}
update();
setInterval(update, 30000);
window.addEventListener("pageshow", update);
document.addEventListener("visibilitychange", update);
function message() {
  return (
    box.querySelector("blockquote").textContent +
    " — " +
    box.querySelector("cite").textContent
  );
}
btn.onclick = async () => {
  const status = document.getElementById("verse-feedback");
  try {
    await navigator.clipboard.writeText(message());
    status.textContent = "Verse copied";
    btn.classList.add("copied");
    setTimeout(() => {
      btn.classList.remove("copied");
      status.textContent = "";
    }, 2000);
  } catch {
    status.classList.remove("sr");
    status.textContent = "Select the verse to copy it manually.";
  }
};
document.getElementById("share").onclick = () =>
  window.open(
    "https://wa.me/?text=" +
      encodeURIComponent(message() + "\nhttps://mindrestscriptures.com/"),
    "_blank",
    "noopener,noreferrer",
  );
