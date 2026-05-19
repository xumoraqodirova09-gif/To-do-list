// ─── Config ───────────────────────────────────────────────────────────────────
const API_URL = "https://jsonplaceholder.typicode.com/todos";

// ─── State ────────────────────────────────────────────────────────────────────
const state = {
  tasks: [],
  search: "",
  filter: "all", // all | active | completed
  sort: "newest", // newest | oldest | az | za
  page: 1,
  perPage: 10,
};

// ─── DOM refs ─────────────────────────────────────────────────────────────────
const searchInput = document.getElementById("search");
const createForm = document.querySelector('[data-form="create"]');
const todoList = document.querySelector('[data-list="todos"]');
const emptyState = document.querySelector('[data-state="empty"]');
const segBtns = document.querySelectorAll(".seg-btn");
const sortSelect = document.querySelector('[data-field="sort"]');
const statCount = document.querySelector('[data-stat="count"]');
const statDone = document.querySelector('[data-stat="done"]');
const statActive = document.querySelector('[data-stat="active"]');
const pageCurrent = document.querySelector('[data-page="current"]');
const pageTotal = document.querySelector('[data-page="total"]');
const btnPrev = document.querySelector('[data-action="prev"]');
const btnNext = document.querySelector('[data-action="next"]');
const btnRefresh = document.querySelector('[data-action="refresh"]');
const btnOpenCreate = document.querySelector('[data-action="open-create"]');

// ─── API ──────────────────────────────────────────────────────────────────────

// GET — barcha todolarni yuklash
async function fetchTodos() {
  setLoading(true);
  try {
    const res = await fetch(API_URL);
    if (!res.ok) throw new Error("Server xatosi: " + res.status);
    const data = await res.json();
    // jsonplaceholder 200 ta qaytaradi, faqat userId=1 olamiz (20 ta)
    state.tasks = data
      .filter((t) => t.userId === 1)
      .map((t) => ({
        id: t.id,
        title: t.title,
        description: "",
        completed: t.completed,
        createdAt: "2026-05-14",
      }));
    state.page = 1;
    render();
  } catch (err) {
    showToast("Yuklab bo'lmadi: " + err.message, "error");
  } finally {
    setLoading(false);
  }
}

// POST — yangi todo qo'shish
async function createTodo(title, description) {
  setLoading(true);
  try {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, completed: false, userId: 1 }),
    });
    if (!res.ok) throw new Error("Qo'shib bo'lmadi: " + res.status);
    const data = await res.json();
    // jsonplaceholder har doim id:201 qaytaradi — unique id uchun Date.now() qo'shamiz
    state.tasks.unshift({
      id: data.id * 1000 + (Date.now() % 1000),
      title,
      description,
      completed: false,
      createdAt: today(),
    });
    state.page = 1;
    render();
    showToast("Muvaffaqiyatli qo'shildi!", "success");
  } catch (err) {
    showToast("Xato: " + err.message, "error");
  } finally {
    setLoading(false);
  }
}

// DELETE — todo o'chirish
async function deleteTodo(id) {
  setLoading(true);
  try {
    await fetch(`${API_URL}/${id}`, { method: "DELETE" });
    // jsonplaceholder real o'chirmaydi, local state dan olib tashlaymiz
    state.tasks = state.tasks.filter((t) => t.id !== id);
    const total = Math.ceil(getFiltered().length / state.perPage) || 1;
    if (state.page > total) state.page = total;
    render();
    showToast("O'chirildi!", "success");
  } catch (err) {
    showToast("O'chirib bo'lmadi: " + err.message, "error");
  } finally {
    setLoading(false);
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function today() {
  return new Date().toISOString().slice(0, 10);
}

function setLoading(val) {
  document.body.style.cursor = val ? "wait" : "";
  // Tugmalarni bloklash
  [btnPrev, btnNext, btnRefresh].forEach((b) => {
    if (b) b.disabled = val || false;
  });
  if (!val) render(); // disabled holatini render qayta tiklaydi
}

function showToast(msg, type = "success") {
  const old = document.querySelector(".js-toast");
  if (old) old.remove();
  const el = document.createElement("div");
  el.className = "js-toast";
  el.style.cssText = `
    position:fixed;top:1.25rem;right:1.25rem;z-index:9999;
    padding:.75rem 1.1rem;border-radius:8px;font-size:14px;
    max-width:320px;color:#fff;
    background:${type === "error" ? "#ef4444" : "#22c55e"};
  `;
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 3500);
}

function escHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getFiltered() {
  let list = [...state.tasks];

  // Search
  if (state.search.trim()) {
    const q = state.search.toLowerCase();
    list = list.filter((t) => t.title.toLowerCase().includes(q));
  }

  // Filter
  if (state.filter === "active") list = list.filter((t) => !t.completed);
  if (state.filter === "completed") list = list.filter((t) => t.completed);

  // Sort
  if (state.sort === "newest") list.sort((a, b) => b.id - a.id);
  if (state.sort === "oldest") list.sort((a, b) => a.id - b.id);
  if (state.sort === "az") list.sort((a, b) => a.title.localeCompare(b.title));
  if (state.sort === "za") list.sort((a, b) => b.title.localeCompare(a.title));

  return list;
}

// ─── Render ───────────────────────────────────────────────────────────────────
function render() {
  const filtered = getFiltered();
  const total = Math.ceil(filtered.length / state.perPage) || 1;
  if (state.page > total) state.page = total;
  const items = filtered.slice(
    (state.page - 1) * state.perPage,
    state.page * state.perPage,
  );

  // Stats
  const doneCount = state.tasks.filter((t) => t.completed).length;
  statCount.textContent = state.tasks.length;
  statDone.textContent = doneCount;
  statActive.textContent = state.tasks.length - doneCount;

  // Pagination
  pageCurrent.textContent = state.page;
  pageTotal.textContent = total;
  btnPrev.disabled = state.page <= 1;
  btnNext.disabled = state.page >= total;

  // Empty state
  if (items.length === 0) {
    todoList.innerHTML = "";
    emptyState.hidden = false;
    return;
  }
  emptyState.hidden = true;

  todoList.innerHTML = items
    .map(
      (t) => `
    <li class="todo-item${t.completed ? " is-done" : ""}" data-id="${t.id}" data-completed="${t.completed}">
      <button
        class="check${t.completed ? " is-checked" : ""}"
        type="button"
        aria-label="${t.completed ? "Mark as active" : "Mark as completed"}"
        data-action="toggle"
      >
        <span class="check-icon" aria-hidden="true">${t.completed ? "✓" : ""}</span>
      </button>

      <div class="todo-content">
        <div class="todo-top">
          <h3 class="todo-title">${escHtml(t.title)}</h3>
          <span class="badge ${t.completed ? "badge-done" : "badge-active"}">
            ${t.completed ? "Completed" : "Active"}
          </span>
        </div>
        ${t.description ? `<p class="todo-desc">${escHtml(t.description)}</p>` : ""}
        <div class="meta">
          <span class="meta-item">
            <span class="meta-label">ID:</span>
            <span class="meta-value">${t.id}</span>
          </span>
          <span class="meta-item">
            <span class="meta-label">Created:</span>
            <span class="meta-value">${t.createdAt}</span>
          </span>
        </div>
      </div>

      <div class="todo-actions">
        <button class="icon-btn" type="button" title="Toggle done" data-action="toggle">✎</button>
        <button class="icon-btn danger" type="button" title="Delete" data-action="delete">🗑</button>
      </div>
    </li>
  `,
    )
    .join("");
}

// ─── Events ───────────────────────────────────────────────────────────────────

// Search
searchInput.addEventListener("input", (e) => {
  state.search = e.target.value;
  state.page = 1;
  render();
});

// Filter — All / Active / Completed
segBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    segBtns.forEach((b) => b.classList.remove("is-active"));
    btn.classList.add("is-active");
    state.filter = btn.dataset.filter;
    state.page = 1;
    render();
  });
});

// Sort — newest / oldest / az / za
sortSelect.addEventListener("change", (e) => {
  state.sort = e.target.value;
  state.page = 1;
  render();
});

// Create form → POST
createForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const titleInput = createForm.querySelector('[name="title"]');
  const descInput = createForm.querySelector('[name="description"]');
  const title = titleInput.value.trim();
  if (!title) {
    titleInput.focus();
    return;
  }
  createTodo(title, descInput.value.trim());
  createForm.reset();
});

// List → toggle / delete (event delegation)
todoList.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-action]");
  if (!btn) return;
  const li = btn.closest(".todo-item");
  if (!li) return;
  const id = Number(li.dataset.id);

  if (btn.dataset.action === "toggle") {
    const task = state.tasks.find((t) => t.id === id);
    if (task) {
      task.completed = !task.completed;
      render();
    }
  }

  if (btn.dataset.action === "delete") {
    deleteTodo(id);
  }
});

// Pagination
btnPrev.addEventListener("click", () => {
  if (state.page > 1) {
    state.page--;
    render();
  }
});
btnNext.addEventListener("click", () => {
  const total = Math.ceil(getFiltered().length / state.perPage) || 1;
  if (state.page < total) {
    state.page++;
    render();
  }
});

// Refresh → qayta GET
btnRefresh.addEventListener("click", () => {
  searchInput.value = "";
  state.search = "";
  state.filter = "all";
  state.sort = "newest";
  state.page = 1;
  segBtns.forEach((b) =>
    b.classList.toggle("is-active", b.dataset.filter === "all"),
  );
  sortSelect.value = "newest";
  fetchTodos();
});

// + New todo → title inputga focus
btnOpenCreate &&
  btnOpenCreate.addEventListener("click", () => {
    createForm.querySelector('[name="title"]')?.focus();
  });

// ─── Init ─────────────────────────────────────────────────────────────────────
fetchTodos();
