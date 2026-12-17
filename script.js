const $ = id => document.getElementById(id);
const uid = () => Math.random().toString(36).slice(2, 9);

const palette = ["#6aa9f4", "#9b8cf2", "#ef6f53", "#f2c14e", "#5fbf98", "#e58bb5", "#8a8d96"];
const prioColors = { urgent: "#ef6f53", high: "#f2c14e", medium: "#6aa9f4", low: "#5fbf98" };
const prioNames = ["urgent", "high", "medium", "low"];

const icons = {
  grip: '<svg viewBox="0 0 24 24"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg>',
  dots: '<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M5 12l4 4L19 6"/></svg>',
  text: '<svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h10"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>'
};

function dayFromNow(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function makeCard(title, extra = {}) {
  return { id: uid(), title, desc: "", prio: "medium", due: "", tags: [], checks: [], color: palette[0], created: Date.now(), ...extra };
}

function makeBoard(name, columns) {
  return {
    id: uid(),
    name,
    columns: columns.map(([colName, cards], i) => ({
      id: uid(),
      name: colName,
      color: palette[i % palette.length],
      cards: cards.map(c => makeCard(c[0], c[1]))
    }))
  };
}

const templates = {
  launch: () => makeBoard("Website launch", [
    ["To do", [
      ["Write the About page text", { prio: "medium", tags: ["content"], due: dayFromNow(4), color: palette[3] }],
      ["Choose a domain name", { prio: "low", tags: ["setup"], color: palette[4] }],
      ["Fix login bug on mobile", { prio: "urgent", tags: ["bug"], due: dayFromNow(-1), color: palette[2], desc: "Users on small screens cannot press the Sign in button." }]
    ]],
    ["In progress", [
      ["Design the homepage", { prio: "high", tags: ["design"], due: dayFromNow(2), color: palette[1], checks: [{ text: "Hero section", done: true }, { text: "Features", done: true }, { text: "Footer", done: false }] }],
      ["Set up the contact form", { prio: "medium", tags: ["dev"], color: palette[0] }]
    ]],
    ["Review", [
      ["Check texts for mistakes", { prio: "medium", tags: ["content"], color: palette[3], checks: [{ text: "Home", done: true }, { text: "Pricing", done: false }] }]
    ]],
    ["Done", [
      ["Create the logo", { prio: "high", tags: ["design"], color: palette[1] }],
      ["Buy hosting", { prio: "low", tags: ["setup"], color: palette[4] }]
    ]]
  ]),
  sprint: () => makeBoard("Sprint 12", [
    ["Backlog", [["User profile page", { prio: "medium", tags: ["frontend"] }], ["Export to PDF", { prio: "low", tags: ["feature"], color: palette[4] }]]],
    ["In progress", [["Payment API", { prio: "high", tags: ["backend"], due: dayFromNow(3), color: palette[2] }]]],
    ["Review", [["Dark mode", { prio: "medium", tags: ["frontend"], color: palette[1] }]]],
    ["Done", [["Login with email", { prio: "high", tags: ["backend"], color: palette[4] }]]]
  ]),
  content: () => makeBoard("Content plan", [
    ["Ideas", [["10 tips for remote work", { tags: ["blog"], color: palette[3] }], ["Interview with our designer", { tags: ["video"], color: palette[1] }]]],
    ["Writing", [["How we plan a sprint", { prio: "high", tags: ["blog"], due: dayFromNow(5), color: palette[0] }]]],
    ["Editing", [["Year in review", { prio: "urgent", tags: ["blog"], due: dayFromNow(1), color: palette[2] }]]],
    ["Published", [["Welcome post", { prio: "low", tags: ["blog"], color: palette[4] }]]]
  ]),
  study: () => makeBoard("Study plan", [
    ["To learn", [["CSS Grid", { tags: ["css"], color: palette[0] }], ["Fetch and async", { tags: ["js"], prio: "high", color: palette[3] }]]],
    ["Learning", [["Flexbox", { tags: ["css"], prio: "medium", color: palette[0], checks: [{ text: "Watch lesson", done: true }, { text: "Make a navbar", done: false }] }]]],
    ["Practice", [["Build a to-do app", { tags: ["js"], prio: "high", due: dayFromNow(6), color: palette[1] }]]],
    ["Mastered", [["HTML basics", { tags: ["html"], prio: "low", color: palette[4] }]]]
  ])
};

let state = JSON.parse(localStorage.getItem("kanboData")) || null;
if (!state || !state.boards || !state.boards.length) {
  const first = templates.launch();
  state = { boards: [first], active: first.id, activity: [{ text: `Board "${first.name}" was created`, color: palette[0], time: Date.now() }] };
}

let filter = { word: "", prio: "all" };
let drag = null;
let draft = null;
let draftCol = null;
let alertAction = null;

const board = () => state.boards.find(b => b.id === state.active) || state.boards[0];
const findCol = id => board().columns.find(c => c.id === id);

function findCard(id) {
  for (const col of board().columns) {
    const card = col.cards.find(c => c.id === id);
    if (card) return { card, col };
  }
  return {};
}

function save() {
  localStorage.setItem("kanboData", JSON.stringify(state));
  const note = document.querySelector(".save-note");
  note.classList.remove("flash");
  void note.offsetWidth;
  note.classList.add("flash");
  $("saveNote").textContent = "Saved just now";
}

function log(text, color) {
  state.activity.unshift({ text, color: color || palette[0], time: Date.now() });
  state.activity = state.activity.slice(0, 30);
}

function escape(str) {
  return str.replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
}

function formatDate(value) {
  const d = new Date(value + "T00:00");
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

function isLate(card, col) {
  const cols = board().columns;
  return card.due && card.due < dayFromNow(0) && col !== cols[cols.length - 1];
}

function matches(card) {
  const text = (card.title + " " + card.desc + " " + card.tags.join(" ")).toLowerCase();
  return text.includes(filter.word) && (filter.prio === "all" || card.prio === filter.prio);
}

function cardHTML(card, col, i) {
  const done = card.checks.filter(c => c.done).length;
  const checks = card.checks.length ? `<span class="${done === card.checks.length ? "complete" : ""}">${icons.check}${done}/${card.checks.length}</span>` : "";
  const due = card.due ? `<span class="${isLate(card, col) ? "late" : ""}">${icons.clock}${formatDate(card.due)}</span>` : "";
  return `
    <article class="task ${matches(card) ? "" : "hidden-by-filter"}" draggable="true" data-card="${card.id}" style="--c:${card.color};animation-delay:${i * 0.03}s">
      ${card.tags.length ? `<div class="task-tags">${card.tags.map(t => `<span>#${escape(t)}</span>`).join("")}</div>` : ""}
      <h4>${escape(card.title)}</h4>
      <div class="task-meta">
        <span class="prio prio-${card.prio}">${card.prio}</span>
        ${due}${checks}${card.desc ? `<span>${icons.text}</span>` : ""}
      </div>
    </article>`;
}

function renderBoard() {
  const b = board();
  $("boardEl").innerHTML = b.columns.map((col, ci) => `
    <div class="column" data-col="${col.id}" style="--c:${col.color};animation-delay:${ci * 0.06}s">
      <div class="column-head">
        <span class="handle" draggable="true" data-handle="${col.id}" title="Drag to move column">${icons.grip}</span>
        <h3 class="col-name" data-rename="${col.id}" title="Double click to rename">${escape(col.name)}</h3>
        <span class="col-count">${col.cards.length}</span>
        <div class="select col-menu">
          <button class="select-btn" aria-label="Column menu">${icons.dots}</button>
          <div class="select-menu">
            <button data-colaction="rename" data-col="${col.id}">Rename column</button>
            <button data-colaction="left" data-col="${col.id}">Move left</button>
            <button data-colaction="right" data-col="${col.id}">Move right</button>
            <div class="menu-colors">${palette.map(c => `<button data-colcolor="${c}" data-col="${col.id}" style="--c:${c}" aria-label="Color"></button>`).join("")}</div>
            <button data-colaction="clear" data-col="${col.id}">Clear all tasks</button>
            <button class="danger-item" data-colaction="delete" data-col="${col.id}">Delete column</button>
          </div>
        </div>
      </div>
      <div class="cards" data-cards="${col.id}">${col.cards.map((card, i) => cardHTML(card, col, i)).join("")}</div>
      <div class="add-card">
        <form data-addform="${col.id}">
          <input type="text" placeholder="+ Add a task" maxlength="80">
          <button type="submit" aria-label="Add task">${icons.plus}</button>
        </form>
      </div>
    </div>`).join("") + `
    <div class="new-column">
      <p>New column</p>
      <form id="columnForm">
        <input type="text" id="columnInput" placeholder="Column name" maxlength="24">
        <button class="btn btn-dark btn-small" type="submit">${icons.plus}Add column</button>
      </form>
    </div>`;
}

function renderHead() {
  const b = board();
  const total = b.columns.reduce((s, c) => s + c.cards.length, 0);
  const last = b.columns[b.columns.length - 1];
  const percent = total && last ? Math.round(last.cards.length / total * 100) : 0;
  let n = 0;
  $("boardTitle").innerHTML = b.name.split(" ").map(word =>
    `<em class="word">${[...word].map(l => `<span style="animation-delay:${n++ * 0.03}s">${escape(l)}</span>`).join("")}</em>`).join("");
  $("boardMeta").textContent = `${b.columns.length} columns · ${total} tasks`;
  $("boardRing").style.setProperty("--p", percent);
  $("boardPercent").textContent = percent + "%";
}

function renderTabs() {
  $("boardTabs").innerHTML = state.boards.map(b => `
    <button class="tab ${b.id === state.active ? "active" : ""}" data-board="${b.id}">
      ${escape(b.name)}<b>${b.columns.reduce((s, c) => s + c.cards.length, 0)}</b>
    </button>`).join("") + `<button class="tab add" id="newBoard">${icons.plus}New board</button>`;
}

function renderStats() {
  const cols = board().columns;
  const all = cols.flatMap(c => c.cards.map(card => ({ card, col: c })));
  const checks = all.flatMap(x => x.card.checks);
  $("statTotal").textContent = all.length;
  $("statDone").textContent = cols.length ? cols[cols.length - 1].cards.length : 0;
  $("statOverdue").textContent = all.filter(x => isLate(x.card, x.col)).length;
  $("statChecks").textContent = checks.length ? Math.round(checks.filter(c => c.done).length / checks.length * 100) + "%" : "0%";

  const max = Math.max(1, ...cols.map(c => c.cards.length));
  $("colChart").innerHTML = cols.map((c, i) => `
    <div class="col-bar" style="--c:${c.color}">
      <b>${c.cards.length}</b>
      <i style="height:${c.cards.length / max * 75 + 3}%;animation-delay:${i * 0.08}s"></i>
      <span>${escape(c.name)}</span>
    </div>`).join("");

  $("prioList").innerHTML = prioNames.map(p => {
    const n = all.filter(x => x.card.prio === p).length;
    return `<li><span>${p[0].toUpperCase() + p.slice(1)}</span>
      <div class="track"><i style="width:${all.length ? n / all.length * 100 : 0}%;background:${prioColors[p]}"></i></div>
      <b>${n}</b></li>`;
  }).join("");
}

function timeAgo(time) {
  const min = Math.floor((Date.now() - time) / 60000);
  if (min < 1) return "just now";
  if (min < 60) return `${min} min ago`;
  if (min < 1440) return `${Math.floor(min / 60)} h ago`;
  return new Date(time).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

function renderActivity() {
  $("activityList").innerHTML = state.activity.length ? state.activity.map((a, i) => `
    <li style="--c:${a.color};animation-delay:${i * 0.03}s"><b>${escape(a.text)}</b><span>${timeAgo(a.time)}</span></li>`).join("")
    : `<li class="empty-line">Nothing happened yet. Move a card to start the story.</li>`;
}

function renderAll() {
  renderTabs();
  renderHead();
  renderBoard();
  renderStats();
  renderActivity();
}

function commit(message, color) {
  if (message) log(message, color);
  save();
  renderAll();
}

function moveCard(cardId, toColId, beforeId) {
  const { card, col } = findCard(cardId);
  const target = findCol(toColId);
  if (!card || !target) return;
  col.cards.splice(col.cards.indexOf(card), 1);
  const index = beforeId ? target.cards.findIndex(c => c.id === beforeId) : -1;
  index < 0 ? target.cards.push(card) : target.cards.splice(index, 0, card);
  commit(col === target ? null : `"${card.title}" moved to ${target.name}`, target.color);
  if (col !== target) showToast(`Moved to ${target.name}`);
}

function startRename(colId) {
  const title = document.querySelector(`[data-rename="${colId}"]`);
  const col = findCol(colId);
  const input = document.createElement("input");
  input.className = "col-name-input";
  input.value = col.name;
  input.maxLength = 24;
  title.replaceWith(input);
  input.focus();
  input.select();
  let done = false;
  const finish = ok => {
    if (done) return;
    done = true;
    const name = input.value.trim();
    if (ok && name && name !== col.name) {
      const old = col.name;
      col.name = name;
      return commit(`Column "${old}" renamed to "${name}"`, col.color);
    }
    renderBoard();
  };
  input.addEventListener("keydown", e => {
    if (e.key === "Enter") finish(true);
    if (e.key === "Escape") finish(false);
  });
  input.addEventListener("blur", () => finish(true));
}

function columnAction(action, colId) {
  const cols = board().columns;
  const col = findCol(colId);
  const i = cols.indexOf(col);
  if (action === "rename") return startRename(colId);
  if (action === "left" && i > 0) {
    cols.splice(i - 1, 0, cols.splice(i, 1)[0]);
    return commit(`Column "${col.name}" moved left`, col.color);
  }
  if (action === "right" && i < cols.length - 1) {
    cols.splice(i + 1, 0, cols.splice(i, 1)[0]);
    return commit(`Column "${col.name}" moved right`, col.color);
  }
  if (action === "clear") {
    if (!col.cards.length) return showToast("This column is already empty");
    return showAlert({
      title: "Clear column?",
      text: `All ${col.cards.length} tasks in "${col.name}" will be deleted.`,
      ok: "Clear",
      onOk: () => {
        col.cards = [];
        commit(`Column "${col.name}" was cleared`, palette[2]);
      }
    });
  }
  if (action === "delete") {
    showAlert({
      title: "Delete column?",
      text: `"${col.name}" and its ${col.cards.length} tasks will be deleted.`,
      ok: "Delete",
      onOk: () => {
        cols.splice(cols.indexOf(col), 1);
        commit(`Column "${col.name}" was deleted`, palette[2]);
      }
    });
  }
}

function openModal(cardId) {
  const { card, col } = findCard(cardId);
  if (!card) return;
  draft = JSON.parse(JSON.stringify(card));
  draftCol = col.id;
  $("cardTitle").value = draft.title;
  $("cardTitle").classList.remove("error");
  $("cardDesc").value = draft.desc;
  $("cardDue").value = draft.due;
  $("cardCreated").textContent = "Created " + new Date(draft.created).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  $("columnMenu").innerHTML = board().columns.map(c =>
    `<button data-movecol="${c.id}"><i style="width:10px;height:10px;border-radius:3px;background:${c.color}"></i>${escape(c.name)}</button>`).join("");
  $("columnName").textContent = col.name;
  renderDraft();
  $("modal").classList.add("show");
  document.body.classList.add("modal-open");
}

function renderDraft() {
  document.querySelectorAll("#prioPick button").forEach(b => b.classList.toggle("active", b.dataset.prio === draft.prio));
  $("colorPick").innerHTML = palette.map(c =>
    `<button class="${c === draft.color ? "active" : ""}" data-cardcolor="${c}" style="--c:${c}" aria-label="Color"></button>`).join("");
  $("modalStrip").style.setProperty("--c", draft.color);

  const done = draft.checks.filter(c => c.done).length;
  $("checkCount").textContent = `${done}/${draft.checks.length}`;
  $("checkFill").style.width = draft.checks.length ? done / draft.checks.length * 100 + "%" : "0";
  $("checklist").innerHTML = draft.checks.map((c, i) => `
    <li class="${c.done ? "done" : ""}">
      <button class="check" data-toggle="${i}" aria-label="Toggle">${icons.check}</button>
      <span>${escape(c.text)}</span>
      <button class="x" data-uncheck="${i}" aria-label="Remove">${icons.x}</button>
    </li>`).join("");

  $("tagList").innerHTML = draft.tags.map((t, i) =>
    `<span>#${escape(t)}<button data-untag="${i}" aria-label="Remove tag">${icons.x}</button></span>`).join("");
}

function closeModal() {
  $("modal").classList.remove("show");
  document.body.classList.remove("modal-open");
  draft = null;
}

function saveDraft() {
  const title = $("cardTitle").value.trim();
  if (!title) {
    $("cardTitle").classList.add("error");
    return showToast("The task needs a title");
  }
  draft.title = title;
  draft.desc = $("cardDesc").value.trim();
  draft.due = $("cardDue").value;
  const { card, col } = findCard(draft.id);
  Object.assign(card, draft);
  if (draftCol !== col.id) {
    col.cards.splice(col.cards.indexOf(card), 1);
    findCol(draftCol).cards.push(card);
    log(`"${card.title}" moved to ${findCol(draftCol).name}`, findCol(draftCol).color);
  }
  closeModal();
  commit(`"${card.title}" was edited`, card.color);
  showToast("Task saved");
}

function showAlert({ title, text, ok = "Okay", onOk, input }) {
  $("alertTitle").textContent = title;
  $("alertText").textContent = text;
  $("alertOk").textContent = ok;
  $("alertCancel").hidden = !onOk;
  $("alertInput").hidden = input === undefined;
  $("alertInput").value = input || "";
  alertAction = onOk || null;
  $("alert").classList.add("show");
  if (input !== undefined) setTimeout(() => $("alertInput").focus(), 100);
}

function closeAlert() {
  $("alert").classList.remove("show");
}

function showToast(text) {
  $("toast").textContent = text;
  $("toast").classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => $("toast").classList.remove("show"), 2200);
}

function addBoard(b, message) {
  state.boards.push(b);
  state.active = b.id;
  commit(message || `Board "${b.name}" was created`, palette[1]);
  document.querySelector("#board").scrollIntoView();
}

document.addEventListener("click", e => {
  const btn = e.target.closest("button");
  const box = e.target.closest(".select");
  document.querySelectorAll(".select.open").forEach(s => s !== box && s.classList.remove("open"));

  const task = e.target.closest(".task");
  if (task && !btn) return openModal(task.dataset.card);
  if (!btn) return;

  if (btn.classList.contains("select-btn")) return box.classList.toggle("open");
  if (box && box.classList.contains("open") && !btn.dataset.colcolor) box.classList.remove("open");

  const d = btn.dataset;
  if (d.board) {
    state.active = d.board;
    save();
    return renderAll();
  }
  if (btn.id === "newBoard") {
    return showAlert({
      title: "New board",
      text: "Give your board a name.",
      ok: "Create",
      input: "",
      onOk: () => {
        const name = $("alertInput").value.trim() || "Untitled board";
        addBoard(makeBoard(name, [["To do", []], ["In progress", []], ["Done", []]]));
      }
    });
  }
  if (d.filter) {
    filter.prio = d.filter;
    box.querySelector(".select-btn span").textContent = btn.textContent;
    return renderBoard();
  }
  if (d.colaction) return columnAction(d.colaction, d.col);
  if (d.colcolor) {
    const col = findCol(d.col);
    col.color = d.colcolor;
    box.classList.remove("open");
    return commit(`Column "${col.name}" got a new color`, col.color);
  }
  if (d.template) {
    const b = templates[d.template]();
    showToast(`"${b.name}" board is ready`);
    return addBoard(b, `Board "${b.name}" was created from a template`);
  }
  if (d.movecol) {
    draftCol = d.movecol;
    $("columnName").textContent = findCol(d.movecol).name;
  }
  if (d.prio && draft) {
    draft.prio = d.prio;
    renderDraft();
  }
  if (d.cardcolor && draft) {
    draft.color = d.cardcolor;
    renderDraft();
  }
  if (d.toggle && draft) {
    draft.checks[d.toggle].done = !draft.checks[d.toggle].done;
    renderDraft();
  }
  if (d.uncheck && draft) {
    draft.checks.splice(d.uncheck, 1);
    renderDraft();
  }
  if (d.untag && draft) {
    draft.tags.splice(d.untag, 1);
    renderDraft();
  }
  if (btn.classList.contains("q")) {
    const item = btn.parentElement;
    const open = item.classList.contains("open");
    document.querySelectorAll(".qa").forEach(x => x.classList.remove("open"));
    if (!open) item.classList.add("open");
  }
});

$("boardEl").addEventListener("dblclick", e => {
  const title = e.target.closest("[data-rename]");
  if (title) startRename(title.dataset.rename);
});

$("boardEl").addEventListener("submit", e => {
  e.preventDefault();
  if (e.target.id === "columnForm") {
    const name = $("columnInput").value.trim();
    if (!name) return showToast("Write a column name");
    const cols = board().columns;
    cols.push({ id: uid(), name, color: palette[cols.length % palette.length], cards: [] });
    commit(`Column "${name}" was added`, cols[cols.length - 1].color);
    return showToast(`Column "${name}" added`);
  }
  const colId = e.target.dataset.addform;
  if (!colId) return;
  const input = e.target.querySelector("input");
  const title = input.value.trim();
  if (!title) return;
  const col = findCol(colId);
  col.cards.push(makeCard(title, { color: col.color }));
  commit(`"${title}" was added to ${col.name}`, col.color);
  document.querySelector(`[data-addform="${colId}"] input`).focus();
});

$("boardEl").addEventListener("dragstart", e => {
  const handle = e.target.closest("[data-handle]");
  const task = e.target.closest(".task");
  if (handle) {
    const col = handle.closest(".column");
    drag = { type: "column", id: handle.dataset.handle, el: col };
    e.dataTransfer.setDragImage(col, 30, 20);
    setTimeout(() => col.classList.add("dragging"), 0);
  } else if (task) {
    drag = { type: "card", id: task.dataset.card, el: task };
    setTimeout(() => task.classList.add("dragging"), 0);
  }
  e.dataTransfer.effectAllowed = "move";
  e.dataTransfer.setData("text/plain", drag ? drag.id : "");
});

function placeholder() {
  let ph = document.querySelector(".placeholder");
  if (!ph) {
    ph = document.createElement("div");
    ph.className = "placeholder";
  }
  return ph;
}

$("boardEl").addEventListener("dragover", e => {
  if (!drag) return;
  e.preventDefault();

  if (drag.type === "card") {
    const col = e.target.closest(".column");
    if (!col) return;
    const list = col.querySelector(".cards");
    const others = [...list.querySelectorAll(".task:not(.dragging):not(.hidden-by-filter)")];
    const after = others.find(t => {
      const r = t.getBoundingClientRect();
      return e.clientY < r.top + r.height / 2;
    });
    const ph = placeholder();
    if (after) list.insertBefore(ph, after);
    else list.appendChild(ph);
    document.querySelectorAll(".cards.over").forEach(c => c !== list && c.classList.remove("over"));
    list.classList.add("over");
  }

  if (drag.type === "column") {
    const cols = [...$("boardEl").querySelectorAll(".column:not(.dragging)")];
    const after = cols.find(c => {
      const r = c.getBoundingClientRect();
      return e.clientX < r.left + r.width / 2;
    });
    $("boardEl").insertBefore(drag.el, after || $("boardEl").querySelector(".new-column"));
  }
});

$("boardEl").addEventListener("drop", e => {
  if (!drag) return;
  e.preventDefault();

  if (drag.type === "card") {
    const ph = document.querySelector(".placeholder");
    if (!ph) return;
    let next = ph.nextElementSibling;
    while (next && next.classList.contains("dragging")) next = next.nextElementSibling;
    moveCard(drag.id, ph.parentElement.dataset.cards, next ? next.dataset.card : null);
  }

  if (drag.type === "column") {
    const order = [...$("boardEl").querySelectorAll(".column")].map(c => c.dataset.col);
    const b = board();
    b.columns.sort((a, c) => order.indexOf(a.id) - order.indexOf(c.id));
    commit(`Column "${findCol(drag.id).name}" was moved`, findCol(drag.id).color);
  }
});

$("boardEl").addEventListener("dragend", () => {
  document.querySelectorAll(".placeholder").forEach(p => p.remove());
  document.querySelectorAll(".dragging, .over").forEach(el => el.classList.remove("dragging", "over"));
  if (drag && drag.type === "column") renderBoard();
  drag = null;
});

$("searchInput").addEventListener("input", e => {
  filter.word = e.target.value.trim().toLowerCase();
  renderBoard();
});

$("renameBoard").addEventListener("click", () => {
  const b = board();
  showAlert({
    title: "Rename board",
    text: "Write a new name for this board.",
    ok: "Rename",
    input: b.name,
    onOk: () => {
      const name = $("alertInput").value.trim();
      if (!name) return;
      const old = b.name;
      b.name = name;
      commit(`Board "${old}" renamed to "${name}"`, palette[1]);
    }
  });
});

$("deleteBoard").addEventListener("click", () => {
  if (state.boards.length === 1) return showAlert({ title: "Last board", text: "You need at least one board. Create another one first." });
  const b = board();
  showAlert({
    title: "Delete board?",
    text: `"${b.name}" and all its tasks will be deleted. Export it first if you want a copy.`,
    ok: "Delete",
    onOk: () => {
      state.boards = state.boards.filter(x => x.id !== b.id);
      state.active = state.boards[0].id;
      commit(`Board "${b.name}" was deleted`, palette[2]);
    }
  });
});

$("exportBtn").addEventListener("click", () => {
  const b = board();
  const file = new Blob([JSON.stringify(b, null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = b.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") + ".json";
  link.click();
  URL.revokeObjectURL(link.href);
  log(`Board "${b.name}" was exported`, palette[4]);
  save();
  renderActivity();
  showToast("Board exported as a file");
});

$("importInput").addEventListener("change", e => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const b = JSON.parse(reader.result);
      if (!b.name || !Array.isArray(b.columns)) throw new Error();
      b.id = uid();
      b.columns.forEach(c => {
        c.id = uid();
        c.cards = (c.cards || []).map(card => ({ ...makeCard(card.title || "Task"), ...card, id: uid() }));
      });
      addBoard(b, `Board "${b.name}" was imported`);
      showToast(`"${b.name}" imported`);
    } catch {
      showAlert({ title: "Wrong file", text: "This file is not a KANBO board. Use a file made with Export." });
    }
  };
  reader.readAsText(file);
  e.target.value = "";
});

$("clearActivity").addEventListener("click", () => {
  state.activity = [];
  save();
  renderActivity();
});

$("checkForm").addEventListener("submit", e => {
  e.preventDefault();
  const text = $("checkInput").value.trim();
  if (!text || !draft) return;
  draft.checks.push({ text, done: false });
  $("checkInput").value = "";
  renderDraft();
});

$("tagForm").addEventListener("submit", e => {
  e.preventDefault();
  const tag = $("tagInput").value.trim().toLowerCase().replace(/\s+/g, "-").replace(/^#/, "");
  if (!tag || !draft) return;
  if (!draft.tags.includes(tag)) draft.tags.push(tag);
  $("tagInput").value = "";
  renderDraft();
});

$("saveCard").addEventListener("click", saveDraft);
$("modalClose").addEventListener("click", closeModal);
$("modal").addEventListener("click", e => {
  if (e.target === $("modal")) closeModal();
});

$("deleteCard").addEventListener("click", () => {
  const { card, col } = findCard(draft.id);
  showAlert({
    title: "Delete task?",
    text: `"${card.title}" will be deleted for good.`,
    ok: "Delete",
    onOk: () => {
      col.cards.splice(col.cards.indexOf(card), 1);
      closeModal();
      commit(`"${card.title}" was deleted`, palette[2]);
      showToast("Task deleted");
    }
  });
});

$("duplicateCard").addEventListener("click", () => {
  const { card, col } = findCard(draft.id);
  const copy = { ...JSON.parse(JSON.stringify(card)), id: uid(), title: card.title + " (copy)", created: Date.now() };
  col.cards.splice(col.cards.indexOf(card) + 1, 0, copy);
  closeModal();
  commit(`"${card.title}" was duplicated`, card.color);
  showToast("Task duplicated");
});

$("alertOk").addEventListener("click", () => {
  const action = alertAction;
  closeAlert();
  if (action) action();
});
$("alertCancel").addEventListener("click", closeAlert);
$("alertInput").addEventListener("keydown", e => {
  if (e.key === "Enter") $("alertOk").click();
});

document.addEventListener("keydown", e => {
  if (e.key === "Escape") {
    if ($("alert").classList.contains("show")) return closeAlert();
    if ($("modal").classList.contains("show")) return closeModal();
    document.querySelectorAll(".select.open").forEach(s => s.classList.remove("open"));
  }
  const typing = ["INPUT", "TEXTAREA"].includes(e.target.tagName);
  if (e.key.toLowerCase() === "n" && !typing && !draft && !$("alert").classList.contains("show")) {
    const input = document.querySelector(".add-card input");
    if (!input) return;
    e.preventDefault();
    document.querySelector("#board").scrollIntoView();
    setTimeout(() => input.focus(), 400);
  }
});

document.querySelectorAll(".nav a").forEach(a => a.addEventListener("click", () => $("navToggle").checked = false));
window.addEventListener("scroll", () => $("header").classList.toggle("scrolled", scrollY > 60));

const observer = new IntersectionObserver(entries => {
  entries.forEach(en => {
    if (!en.isIntersecting) return;
    en.target.classList.add("visible");
    observer.unobserve(en.target);
  });
}, { threshold: 0.15 });

function splitLetters(el, delay) {
  el.innerHTML = [...el.textContent].map((l, i) => {
    const tilt = (i % 2 ? 1 : -1) * (4 + (i % 3) * 3);
    return `<span style="--r:${tilt}deg;transition-delay:${delay + i * 0.07}s">${l === " " ? "&nbsp;" : l}</span>`;
  }).join("");
}

splitLetters($("heroWord"), 0.2);
splitLetters($("lineOne"), 0);
splitLetters($("lineTwo"), 0.3);
document.querySelectorAll(".reveal, .brutal-line").forEach(el => observer.observe(el));

save();
renderAll();
$("saveNote").textContent = "All changes are saved in this browser";
setInterval(renderActivity, 60000);

let loaded = 0;
const loadTimer = setInterval(() => {
  loaded = Math.min(loaded + Math.ceil(Math.random() * 12), 100);
  $("loadCount").textContent = loaded;
  if (loaded === 100) {
    clearInterval(loadTimer);
    setTimeout(() => document.body.classList.replace("is-loading", "is-ready"), 300);
  }
}, 90);
