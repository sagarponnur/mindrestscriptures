import { find, slug } from "../data/find.js";
const el = (id) => document.getElementById(id);
const field = el("feeling"),
  list = el("matches"),
  form = el("generate"),
  status = el("status"),
  audio = el("prayer-audio");
const fixed = form.parentElement.dataset.emotion;
let options = [], index = -1;
function hide() {
  if (!field) return;
  list.hidden = true;
  index = -1;
  field.setAttribute("aria-expanded", "false");
  field.removeAttribute("aria-activedescendant");
}
function select(name) {
  field.value = name;
  hide();
  choose(name);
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
    reset();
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
const host = "https://api.mindrestscriptures.com";
let active="", sequence=0, lastId=null;
function reset(){
  ++sequence;
  active="";
  el("choices").hidden=true;
  document.dispatchEvent(new Event("mr:reset"));
}
audio.onerror=()=>{
  if(!audio.hasAttribute("src")) return;
  audio.hidden=true;
  el("audio-error").hidden=false;
};
form.onsubmit=(e)=>{
  e.preventDefault();
  if(!field) return;
  const text=field.value.trim();
  const results=text?find(text):[];
  if(results.length) select(results[0].name);
  else { field.focus(); status.textContent="Choose a feeling or browse all prayers."; }
};
const valid=(r)=>r && Number.isSafeInteger(r.id) && r.id>0 &&
  ["quick","deep","short"].includes(r.kind) && typeof r.script==="string" &&
  r.script.trim() && typeof r.title==="string" && typeof r.audio==="string" &&
  r.audio.startsWith("audio/"+r.kind+"/") &&
  /^audio\/(quick|deep|short)\/[a-zA-Z0-9_-][a-zA-Z0-9._-]*\.(?:mp3|wav)$/.test(r.audio);
function openPrayer(r,play){
  lastId=r.id;
  const item={id:"library-"+r.id,title:r.title,text:r.script,
    reference:[active,r.kind==="deep"?"Deep Prayer":"Quick Prayer",r.scripture].filter(Boolean).join(" · "),
    url:host+"/"+r.audio,link:"https://mindrestscriptures.com/prayer-for-"+slug(active)+"/#listen-"+r.id};
  document.dispatchEvent(new CustomEvent("mr:library",{detail:item}));
  if(play) audio.play().catch(()=>{ /* Native controls remain available. */ });
}
function offer(kind,rows){
  const btn=el(kind);
  btn.hidden=!rows.length;
  btn.onclick=()=>{
    const pool=rows.length>1?rows.filter(r=>r.id!==lastId):rows;
    if(pool.length)openPrayer(pool[Math.floor(Math.random()*pool.length)],true);
  };
}
async function choose(name,shared=null){
  reset();
  active=name;
  const ticket=sequence;
  el("choice-name").textContent=name;
  el("written-link").hidden=!!fixed;
  el("written-link").href="/prayer-for-"+slug(name)+"/";
  el("retry").hidden=el("empty-audio").hidden=true;
  offer("deep",[]);offer("quick",[]);
  el("choices").hidden=false;
  status.textContent="Finding recordings…";
  const ctrl=new AbortController();
  const timer=setTimeout(()=>ctrl.abort(),10000);
  try {
    const res=await fetch(host+"/library.php",{signal:ctrl.signal,credentials:"omit",referrerPolicy:"no-referrer"});
    if(!res.ok)throw Error();
    const {prayers}=await res.json();
    if(ticket!==sequence)return;
    const rows=prayers.filter(r=>valid(r)&&r.emotion===name);
    const quick=rows.filter(r=>r.kind==="quick");
    offer("quick",quick.length?quick:rows.filter(r=>r.kind==="short"));
    offer("deep",rows.filter(r=>r.kind==="deep"));
    el("empty-audio").hidden=!!rows.length;
    el("empty-audio").textContent="The written prayer is available while we prepare audio.";
    status.textContent="";
    if(shared){
      const match=rows.find(r=>r.id===shared);
      if(match)openPrayer(match,false);
      else status.textContent="This shared recording is no longer listed.";
    }
  }catch{
    if(ticket!==sequence)return;
    status.textContent="Audio couldn’t load. You can still read the prayer.";
    el("retry").hidden=false;
    el("retry").onclick=()=>choose(name,shared);
  }finally{clearTimeout(timer);}
}
if(fixed){
  const start=()=>choose(fixed,Number(/^#listen-(\d+)$/.exec(location.hash)?.[1])||null);
  if(document.readyState==="loading" || document.readyState==="interactive") document.addEventListener("DOMContentLoaded",start,{once:true});
  else start();
}
