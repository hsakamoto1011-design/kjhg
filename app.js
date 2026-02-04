// ===== Todo App (LocalStorage / Filter / Search / Edit) =====

const STORAGE_KEY = "todo_app_v1";

const $ = (sel) => document.querySelector(sel);

const todoForm = $("#todoForm");
const todoInput = $("#todoInput");
const todoList = $("#todoList");
const countLabel = $("#countLabel");
const clearDoneBtn = $("#clearDoneBtn");
const searchInput = $("#searchInput");
const filterChips = document.querySelectorAll(".chip");

let state = {
  todos: [],
  filter: "all", // all | active | done
  search: ""
};

// ---- utils ----
const uid = () => Math.random().toString(16).slice(2) + Date.now().toString(16);

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.todos));
}

function load() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return;
  try {
    state.todos = JSON.parse(raw);
  } catch {
    state.todos = [];
  }
}

function normalize(str) {
  return (str ?? "").trim();
}

function filteredTodos() {
  const q = normalize(state.search).toLowerCase();

  return state.todos
    .filter((t) => {
      if (state.filter === "active") return !t.done;
      if (state.filter === "done") return t.done;
      return true;
    })
    .filter((t) => {
      if (!q) return true;
      return t.title.toLowerCase().includes(q);
    });
}

function updateCount() {
  const total = state.todos.length;
  const done = state.todos.filter(t => t.done).length;
  countLabel.textContent = `${total} items / done ${done}`;
}

// ---- render ----
function render() {
  todoList.innerHTML = "";

  const list = filteredTodos();
  if (list.length === 0) {
    const li = document.createElement("li");
    li.className = "item";
    li.style.opacity = "0.7";
    li.innerHTML = `<div class="title">（表示するTodoがありません）</div>`;
    todoList.appendChild(li);
    updateCount();
    return;
  }

  for (const todo of list) {
    todoList.appendChild(renderItem(todo));
  }

  updateCount();
}

function renderItem(todo) {
  const li = document.createElement("li");
  li.className = "item" + (todo.done ? " done" : "");
  li.dataset.id = todo.id;

  const check = document.createElement("button");
  check.type = "button";
  check.className = "check";
  check.setAttribute("aria-label", "toggle done");
  check.textContent = todo.done ? "✓" : "";
  check.addEventListener("click", () => toggleDone(todo.id));

  const title = document.createElement("div");
  title.className = "title";
  title.textContent = todo.title;

  // ダブルクリックで編集
  title.addEventListener("dblclick", () => startEdit(todo.id));

  const actions = document.createElement("div");
  actions.className = "actions";

  const editBtn = document.createElement("button");
  editBtn.type = "button";
  editBtn.className = "iconBtn";
  editBtn.textContent = "編集";
  editBtn.addEventListener("click", () => startEdit(todo.id));

  const delBtn = document.createElement("button");
  delBtn.type = "button";
  delBtn.className = "iconBtn";
  delBtn.textContent = "削除";
  delBtn.addEventListener("click", () => removeTodo(todo.id));

  actions.appendChild(editBtn);
  actions.appendChild(delBtn);

  li.appendChild(check);
  li.appendChild(title);
  li.appendChild(actions);

  return li;
}

// ---- actions ----
function addTodo(title) {
  const t = normalize(title);
  if (!t) return;

  state.todos.unshift({
    id: uid(),
    title: t,
    done: false,
    createdAt: Date.now()
  });

  save();
  render();
}

function toggleDone(id) {
  const todo = state.todos.find(t => t.id === id);
  if (!todo) return;

  todo.done = !todo.done;
  save();
  render();
}

function removeTodo(id) {
  state.todos = state.todos.filter(t => t.id !== id);
  save();
  render();
}

function clearDone() {
  state.todos = state.todos.filter(t => !t.done);
  save();
  render();
}

// ---- edit ----
function startEdit(id) {
  const li = todoList.querySelector(`.item[data-id="${id}"]`);
  if (!li) return;

  const todo = state.todos.find(t => t.id === id);
  if (!todo) return;

  // 既に編集モードなら何もしない
  if (li.querySelector(".editInput")) return;

  const oldTitleEl = li.querySelector(".title");
  const actionsEl = li.querySelector(".actions");
  if (!oldTitleEl || !actionsEl) return;

  const input = document.createElement("input");
  input.className = "editInput";
  input.value = todo.title;

  li.replaceChild(input, oldTitleEl);

  const saveBtn = document.createElement("button");
  saveBtn.type = "button";
  saveBtn.className = "iconBtn";
  saveBtn.textContent = "保存";

  const cancelBtn = document.createElement("button");
  cancelBtn.type = "button";
  cancelBtn.className = "iconBtn";
  cancelBtn.textContent = "取消";

  actionsEl.innerHTML = "";
  actionsEl.appendChild(saveBtn);
  actionsEl.appendChild(cancelBtn);

  const commit = () => {
    const v = normalize(input.value);
    if (!v) {
      // 空なら削除扱いでもOKだが、今回は戻す
      cancel();
      return;
    }
    todo.title = v;
    save();
    render();
  };

  const cancel = () => {
    render();
  };

  saveBtn.addEventListener("click", commit);
  cancelBtn.addEventListener("click", cancel);

  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") commit();
    if (e.key === "Escape") cancel();
  });

  input.focus();
  input.setSelectionRange(input.value.length, input.value.length);
}

// ---- events ----
todoForm.addEventListener("submit", (e) => {
  e.preventDefault();
  addTodo(todoInput.value);
  todoInput.value = "";
  todoInput.focus();
});

clearDoneBtn.addEventListener("click", () => clearDone());

searchInput.addEventListener("input", (e) => {
  state.search = e.target.value;
  render();
});

filterChips.forEach((chip) => {
  chip.addEventListener("click", () => {
    filterChips.forEach(c => c.classList.remove("active"));
    chip.classList.add("active");
    state.filter = chip.dataset.filter;
    render();
  });
});

// init
load();
render();
