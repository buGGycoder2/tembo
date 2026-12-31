const root = document.documentElement;
const evidence = document.querySelector("#evidence");
const builds = document.querySelector("#builds");
const tools = document.querySelector("#tools");
const preview = document.querySelector("#preview");
const example = document.querySelector(".example");
const reader = document.querySelector(".reader");
const diagram = example.querySelector(".diagram");
const progress = reader.querySelector(".progress");
const motion = matchMedia("(prefers-reduced-motion: no-preference)");
const letters = [...reader.querySelectorAll("article[data-from]")];
const album = document.querySelector("#album");
const photos = [...album.querySelectorAll("[data-year]")];
const portraitDate = document.querySelector("#shutter time");
const photoButton = reader.querySelector(".print");
const save = document.querySelector("#save");
const back = document.querySelector("#back");
const chapters = document.querySelectorAll("[data-chapter]");
const stories = {
  letters: { stages: ["request", "read", "reply", "choose", "repair", "done"], result: "book", step: 0 },
  station: { stages: ["check", "meet", "arrival"], result: "plan", step: 0 },
  album: { stages: ["collect", "timer", "finish"], result: "album", step: 0 }
};
let story = stories.letters;
let edit;
let meeting;

function setLanguage(chinese) {
  root.lang = chinese ? "zh-CN" : "en";
  document.title = chinese ? "Tembo · 关上这一页，还有下文。" : "Tembo · Close the tab. The work goes on.";
  updateDownload();
}

setLanguage(navigator.language.toLowerCase().startsWith("zh"));
document.querySelector("#language").addEventListener("click", () => {
  setLanguage(root.lang === "en");
});
document.querySelector("#theme").addEventListener("click", () => {
  const light = root.classList.toggle("light");
  document.querySelector('meta[name="theme-color"]').content = light ? "#f6f8fb" : "#0b1019";
});

for (const group of document.querySelectorAll(".features")) {
  const buttons = group.querySelectorAll("button");
  for (const feature of buttons) {
    feature.addEventListener("click", () => {
      for (const button of buttons) {
        button.setAttribute("aria-pressed", button === feature);
        document.getElementById(button.getAttribute("aria-controls")).setAttribute("aria-hidden", button !== feature);
      }
      if (tools.contains(group)) tools.querySelector(".tool-panels").scrollTop = 0;
    });
  }
}

function updateDownload() {
  if (stories.letters.stages[stories.letters.step] !== "done") {
    save.removeAttribute("href");
    save.removeAttribute("download");
    return;
  }
  const language = root.lang === "en" ? "en" : "zh";
  save.href = `./letters/${language}-${edit}.pdf?v=9`;
  save.download = language === "zh" ? "问问梨树.pdf" : "Ask the Pear Tree.pdf";
}

function folio(index, length) {
  return `${String(index + 1).padStart(2, "0")} / ${String(length).padStart(2, "0")}`;
}

// Hold the clock still across the cuts. Only the two people change from print to print.
const frames = photos.map((_, i) => {
  const last = i === photos.length - 1;
  const age = Math.min(1, i / (photos.length - 2));
  return {
    "--distance": `${last ? 23 : 62 - 31 * age}px`,
    "--lean": last ? "-19deg" : "0deg",
    "--hair": `color-mix(in srgb, #293143, #d6d2c6 ${age ** 2 * 69}%)`
  };
});

function setFrame(photo, index) {
  for (const [property, value] of Object.entries(frames[index])) photo.style.setProperty(property, value);
  const crops = ["translate(-26px, 12px) scale(1.24)", "translate(32px, 2px) scale(1.3)", "translate(-3px, 10px) scale(1.15)"];
  photo.style.setProperty("--crop", crops[index % crops.length]);
}

function printIndex() {
  if (example.dataset.stage === "finish") return photos.length - 1;
  if (example.dataset.stage === "timer") return photos.length - 2;
  return 0;
}

function travel(icon, route, delay) {
  const parcel = icon.cloneNode(true);
  parcel.setAttribute("class", "parcel");
  parcel.style.color = getComputedStyle(icon).color;
  const path = route.querySelector("path");
  const origin = diagram.getBoundingClientRect();
  const matrix = path.getScreenCTM();
  const length = path.getTotalLength();
  const positions = Array.from({ length: 13 }, (_, i) => {
    const point = path.getPointAtLength(length * i / 12).matrixTransform(matrix);
    return {
      transform: `translate(${point.x - origin.left}px, ${point.y - origin.top}px)`,
      opacity: i === 0 || i === 12 ? 0 : 1
    };
  });
  diagram.append(parcel);
  const flight = parcel.animate(positions, { duration: 350, delay, easing: "ease-in-out", fill: "both" });
  flight.onfinish = flight.oncancel = () => parcel.remove();
}

function turnPage(previous, active, direction) {
  const sheet = active.parentElement;
  sheet.querySelector(".turning")?.remove();
  if (!motion.matches || !direction || !previous || previous === active) return;
  const leaf = document.createElement("div");
  leaf.className = `${previous.className} turning`;
  leaf.setAttribute("aria-hidden", "true");
  leaf.append(...[...previous.children].map(child => child.cloneNode(true)));
  sheet.append(leaf);
  const folded = side => `perspective(700px) translateX(${side * 9}%) rotateY(${side * 22}deg)`;
  const timing = { duration: 210, easing: "ease-out", fill: "backwards" };
  const turn = leaf.animate([
    { opacity: 1, transform: "none" },
    { opacity: 0, transform: folded(-direction) }
  ], { ...timing, fill: "forwards" });
  turn.onfinish = turn.oncancel = () => leaf.remove();
  active.animate([
    { opacity: 0, transform: folded(direction) },
    { opacity: 1, transform: "none" }
  ], { ...timing, delay: 105 });
}

function showTransition(direction, previous, active, chapterIcon) {
  for (const parcel of diagram.querySelectorAll(".parcel")) parcel.remove();
  if (!motion.matches || !direction) return;
  const incoming = diagram.querySelectorAll(".incoming");
  const outgoing = diagram.querySelector(".outgoing");
  const sources = diagram.querySelectorAll(".source:not([hidden])");
  const current = diagram.querySelector(".source[aria-current]");
  const result = diagram.querySelector(".result svg:not([hidden])");
  const returning = example.dataset.stage === "repair";
  turnPage(previous, active, direction);
  example.querySelector(".prompt").animate([
    { opacity: 0, transform: `translateX(${direction * 12}px)` },
    { opacity: 1, transform: "none" }
  ], 250);
  if (chapterIcon?.width) {
    const item = (current || sources[0]).querySelector("svg");
    const dest = item.getBoundingClientRect();
    const x = chapterIcon.left - dest.left + (chapterIcon.width - dest.width) / 2;
    const y = chapterIcon.top - dest.top + (chapterIcon.height - dest.height) / 2;
    item.animate([
      { transform: `translate(${x}px, ${y}px) scale(${chapterIcon.width / dest.width})` },
      { transform: "none" }
    ], { duration: 360, easing: "cubic-bezier(.22,.7,.25,1)" });
  }
  const delay = chapterIcon?.width ? 320 : 0;
  if (previous !== active) {
    sources.forEach((item, i) => {
      if (!current || current === item) travel(item.querySelector("svg"), incoming[i], delay);
    });
  } else if (!returning) {
    active.querySelectorAll(".verso").forEach(line => line.animate([
      { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0)" }
    ], { duration: 520, easing: "ease-out" }));
  }
  const send = previous === active && returning ? 0 : delay + 320;
  travel(result, outgoing, send);
  const destination = returning ? diagram.querySelector(".elephant") : result;
  destination.animate([{ transform: "scale(.91)" }, { transform: "none" }], { duration: 230, delay: send + 290 });
}

function showChapter(name, moveFocus, opener) {
  const order = Object.values(stories);
  const direction = Math.sign(order.indexOf(stories[name]) - order.indexOf(story));
  const icon = opener?.querySelector("svg")?.getBoundingClientRect();
  story = stories[name];
  for (const button of chapters) {
    button.setAttribute("aria-pressed", button.dataset.chapter === name);
  }
  for (const element of document.querySelectorAll("[data-story]")) {
    element.toggleAttribute("hidden", element.dataset.story !== name);
  }
  example.querySelector(".result").dataset.file = story.result;
  showStep(opener?.hasAttribute("data-go") ? 0 : story.step, moveFocus, direction, icon);
}

function showStep(index, moveFocus = true, direction = Math.sign(index - story.step), chapterIcon) {
  const previous = reader.querySelector("article:not([hidden])");
  story.step = index;
  const stage = story.stages[index];
  example.dataset.stage = stage;
  if (story === stories.letters && !["repair", "done"].includes(stage)) edit = undefined;
  if (stage === "meet" || stage === "check") meeting = undefined;
  const scene = stage === "arrival" ? meeting : stage;
  for (const element of example.querySelectorAll("[data-scene]")) {
    element.hidden = !element.dataset.scene.split(" ").includes(scene);
  }
  const articleId = {
    request: "commission", check: "message", meet: "options", arrival: "snapshot",
    collect: "layout", timer: "reunion", finish: "shutter"
  }[stage];
  // The cover isn't a fifth letter. Correcting the reverse still belongs to page four.
  const page = story === stories.letters ? Math.min(index - 1, letters.length - 1) : index;
  const active = articleId ? document.getElementById(articleId) : letters[page];
  for (const article of reader.querySelectorAll("article")) article.hidden = article !== active;
  const photo = photoButton.querySelector("svg");
  for (const animation of photo.getAnimations()) animation.cancel();
  if (!photoButton.hidden) {
    setFrame(photo, printIndex());
    if (motion.matches && stage === "timer" && previous?.id === "layout") {
      photo.animate(frames.slice(0, -1), { duration: 1500, delay: 200, fill: "backwards" });
    }
  }
  reader.dataset.from = active.dataset.from || "";
  const number = reader.querySelector("#page-no");
  const total = story === stories.letters ? letters.length : story.stages.length;
  number.hidden = stage === "request";
  number.textContent = folio(page, total);
  if (progress.childElementCount !== total) {
    progress.replaceChildren(...Array.from({ length: total }, (_, i) => {
      const section = document.createElement("i");
      if (story === stories.letters) section.dataset.from = letters[i].dataset.from;
      return section;
    }));
  }
  [...progress.children].forEach((section, i) => {
    section.className = i < page ? "past" : i === page ? "current" : "";
  });
  for (const source of diagram.querySelectorAll(".source")) {
    if (source.dataset.file === active.dataset.from) source.setAttribute("aria-current", "true");
    else source.removeAttribute("aria-current");
  }
  reader.classList.toggle("revised", stage === "done");
  back.hidden = index === 0;
  for (const controls of document.querySelectorAll(".actions > div")) {
    controls.hidden = controls.id !== stage;
  }
  updateDownload();
  showTransition(direction, previous, active, chapterIcon);
  if (moveFocus && (document.activeElement !== back || back.hidden)) {
    document.querySelector(`#${stage} :is(button, a)`).focus({ preventScroll: true });
  }
}

for (const button of chapters) {
  button.addEventListener("click", () => showChapter(button.dataset.chapter, false, button));
}
for (const button of document.querySelectorAll("[data-go]")) {
  button.addEventListener("click", () => showChapter(button.dataset.go, true, button));
}
for (const button of document.querySelectorAll("[data-next], [data-edit], [data-meet]")) {
  button.addEventListener("click", () => {
    if (button.dataset.edit) edit = button.dataset.edit;
    if (button.dataset.meet) meeting = button.dataset.meet;
    showStep(story.step + 1);
  });
}
back.addEventListener("click", () => showStep(story.step - 1));
document.querySelector("#restart").addEventListener("click", () => {
  for (const chapter of Object.values(stories)) chapter.step = 0;
  meeting = undefined;
  showChapter("letters", true);
});
showStep(0, false);

// Originals never inherit edits from the book. The draft is missing the reverse of page four.
const paper = preview.querySelector(".paper");
const previous = preview.querySelector("#previous");
const next = preview.querySelector("#next");
let pages;
let pageIndex;

function showPage(index) {
  const last = paper.firstElementChild;
  const direction = Math.sign(index - pageIndex);
  pageIndex = index;
  const source = pages[index];
  const page = (source.dataset.year ? album : source).cloneNode(true);
  page.removeAttribute("id");
  page.hidden = false;
  if (pages === letters) {
    if (edit === "omit") page.querySelectorAll("s").forEach(line => line.remove());
    if (example.dataset.stage !== "done") page.querySelectorAll(".verso").forEach(line => line.remove());
  } else if (source.dataset.year) {
    const date = page.querySelector("time");
    date.dateTime = source.dataset.year + portraitDate.dateTime.slice(4);
    date.textContent = source.dataset.year + portraitDate.textContent.slice(4);
    page.querySelector(".inscription").replaceChildren(source.cloneNode(true));
    setFrame(page.querySelector("svg"), photos.indexOf(source));
  }
  paper.replaceChildren(page);
  if (preview.open && !source.dataset.year) turnPage(last, page, direction);
  preview.querySelector(".pager").hidden = pages.length === 1;
  preview.querySelector(".folio").textContent = folio(index, pages.length);
  previous.disabled = index === 0;
  next.disabled = index === pages.length - 1;
}

for (const file of document.querySelectorAll("[data-file]")) {
  file.addEventListener("click", () => {
    const source = file.dataset.file;
    const label = source === story.result ? example.querySelector(".result") : file;
    preview.querySelector("h2").textContent = label.querySelector(".file-name").innerText.trim();
    paper.classList.toggle("original", source === "yuan" || source === "ning" || source === "photos");
    if (story === stories.letters) {
      pages = source === "book" ? letters : letters.filter(letter => letter.dataset.from === source);
      const openBook = source === "book" && example.dataset.stage === "done";
      showPage(openBook ? 0 : Math.max(0, pages.findIndex(letter => !letter.hidden)));
    } else if (source === "print") {
      pages = [photos[printIndex()]];
      showPage(0);
    } else if (source === "album" || source === "photos") {
      pages = source === "album" && example.dataset.stage === "finish" ? photos : photos.slice(0, -1);
      showPage(source === "photos" ? 0 : printIndex());
    } else {
      const id = source === "plan" && meeting ? `${meeting}-plan` : source;
      pages = [document.getElementById(id)];
      showPage(0);
    }
    preview.showModal();
  });
}
previous.addEventListener("click", () => showPage(pageIndex - 1));
next.addEventListener("click", () => showPage(pageIndex + 1));
preview.addEventListener("keydown", event => {
  if (event.key === "ArrowLeft" && !previous.disabled) showPage(pageIndex - 1);
  if (event.key === "ArrowRight" && !next.disabled) showPage(pageIndex + 1);
});

document.querySelector("#proof").addEventListener("click", () => {
  const focus = story === stories.album ? "packs" : story === stories.letters ? "review" : "handoff";
  evidence.querySelector(`[aria-controls="${focus}"]`).click();
  evidence.showModal();
});
document.querySelector("#all").addEventListener("click", () => builds.showModal());
setFrame(tools.querySelector(".keepsake svg"), photos.length - 1);
tools.querySelector(".keepsake").append(portraitDate.cloneNode(true));
for (const link of document.querySelectorAll("[data-tool]")) {
  link.addEventListener("click", () => {
    tools.querySelector(`[aria-controls="${link.dataset.tool}"]`).click();
    tools.showModal();
  });
  if (location.hash === `#${link.dataset.tool}`) link.click();
}
const strip = tools.querySelectorAll(".contact-sheet svg");
strip.forEach((photo, i) => setFrame(photo, Math.round(i * (photos.length - 1) / (strip.length - 1))));
const align = document.querySelector("#align");
align.addEventListener("click", () => {
  align.setAttribute("aria-pressed", align.getAttribute("aria-pressed") !== "true");
});
for (const dialog of [evidence, builds, preview, tools]) {
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
}

if (location.hash === "#builds") builds.showModal();
