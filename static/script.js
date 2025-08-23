// script.js ―― 認証 + ユーザー別 ToDo/Not-ToDo（同一オリジン前提）
document.addEventListener("DOMContentLoaded", () => {
  // ===== 画面の部品（既存） =====
  const doInput   = document.getElementById("doInput");
  const doButton  = document.querySelector(".do .addButton");
  const taskList  = document.getElementById("taskList");

  const notInput  = document.getElementById("not-doInput");
  const notButton = document.querySelector(".not-do .addButton");
  const notList   = document.getElementById("not-taskList");

  const appSections = document.querySelectorAll(".do, .not-do"); // ログイン後に表示する領域

  // ===== 認証UI（なければ自動生成） =====
  let authBox = document.getElementById("authBox");
  if (!authBox) {
    authBox = document.createElement("div");
    authBox.id = "authBox";
    authBox.style.maxWidth = "420px";
    authBox.style.margin = "24px auto";
    authBox.style.padding = "16px";
    authBox.style.border = "1px solid #eee";
    authBox.style.borderRadius = "12px";
    authBox.style.display = "none"; // 最初は隠す。未ログイン時に表示
    authBox.innerHTML = `
      <h2 style="margin:0 0 12px;">ログイン / 新規登録</h2>
      <div style="display:flex;flex-direction:column;gap:8px;">
        <input id="authEmail" type="email" placeholder="メールアドレス" style="padding:8px 10px;border:1px solid #ddd;border-radius:8px;">
        <input id="authPassword" type="password" placeholder="パスワード" style="padding:8px 10px;border:1px solid #ddd;border-radius:8px;">
        <div style="display:flex;gap:8px;">
          <button id="loginBtn"    style="flex:1;padding:8px 10px;border:none;border-radius:8px;background:#222;color:#fff;cursor:pointer;">ログイン</button>
          <button id="registerBtn" style="flex:1;padding:8px 10px;border:none;border-radius:8px;background:#0a7; color:#fff;cursor:pointer;">新規登録</button>
        </div>
        <button id="logoutBtn" style="display:none;padding:8px 10px;border:1px solid #ddd;border-radius:8px;background:#fff;cursor:pointer;">ログアウト</button>
        <div id="authMsg" style="min-height:1.5em;color:#c00;"></div>
      </div>
    `;
    document.body.prepend(authBox);
  }
  const authEmail = authBox.querySelector("#authEmail");
  const authPw    = authBox.querySelector("#authPassword");
  const loginBtn  = authBox.querySelector("#loginBtn");
  const regBtn    = authBox.querySelector("#registerBtn");
  const logoutBtn = authBox.querySelector("#logoutBtn");
  const authMsg   = authBox.querySelector("#authMsg");

  // ===== 共通：表示切り替え =====
  function showApp(show) {
    appSections.forEach(sec => sec.style.display = show ? "" : "none");
  }
  function showAuth(show) {
    authBox.style.display = show ? "" : "none";
  }
  function setAuthMsg(text, ok=false) {
    authMsg.style.color = ok ? "#0a7" : "#c00";
    authMsg.textContent = text || "";
  }

  // ===== 認証API =====
  async function apiMe() {
    const res = await fetch("/api/auth/me");
    if (res.status === 401) return { authenticated: false };
    return await res.json();
  }
  async function apiLogin(email, password) {
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: {"Content-Type":"application/json"},
      body: JSON.stringify({ email, password })
    });
    if (!res.ok) throw new Error("メールまたはパスワードが違います");
    return res.json();
  }
  async function apiRegister(email, password) {
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: {"Content-Type":"application/json"},
      body: JSON.stringify({ email, password })
    });
    if (res.status === 409) throw new Error("このメールは既に登録されています");
    if (!res.ok) throw new Error("登録に失敗しました");
    return res.json();
  }
  async function apiLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
  }

  // ===== ToDo（やること） =====
  function addTaskToList(todo) {
    const li = document.createElement("li");
    li.dataset.id = String(todo.id);
    li.textContent = todo.title;

    const deleteBtn = document.createElement("button");
    deleteBtn.textContent = "❌";
    deleteBtn.classList.add("deleteButton");
    deleteBtn.addEventListener("click", async () => {
      const id = li.dataset.id;
      const res = await fetch(`/api/todos/${id}`, { method: "DELETE" });
      if (res.ok) li.remove();
      else alert("削除に失敗しました");
    });

    li.appendChild(deleteBtn);
    taskList.appendChild(li);
  }

  async function renderTodos() {
    const res = await fetch("/api/todos");
    if (res.status === 401) { // 期限切れ等
      onLoggedOut();
      return;
    }
    const todos = await res.json();
    taskList.innerHTML = "";
    todos.forEach(addTaskToList);
  }

  doButton?.addEventListener("click", async () => {
    const title = doInput.value.trim();
    if (!title) return;
    const res = await fetch("/api/todos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title })
    });
    if (res.ok) {
      const todo = await res.json();
      addTaskToList(todo);
      doInput.value = "";
    } else if (res.status === 401) {
      onLoggedOut();
    } else {
      alert("追加に失敗しました");
    }
  });

  // ===== Not-ToDo（やらないこと） =====
  function addNotTaskToList(item) {
    const li = document.createElement("li");
    li.dataset.id = String(item.id);
    li.textContent = item.title;

    const deleteBtn = document.createElement("button");
    deleteBtn.textContent = "❌";
    deleteBtn.classList.add("deleteBtn");
    deleteBtn.addEventListener("click", async () => {
      const id = li.dataset.id;
      const res = await fetch(`/api/not-todos/${id}`, { method: "DELETE" });
      if (res.ok) li.remove();
      else alert("削除に失敗しました");
    });

    li.appendChild(deleteBtn);
    notList.appendChild(li);
  }

  async function renderNotTodos() {
    const res = await fetch("/api/not-todos");
    if (res.status === 401) { // 期限切れ等
      onLoggedOut();
      return;
    }
    const items = await res.json();
    notList.innerHTML = "";
    items.forEach(addNotTaskToList);
  }

  notButton?.addEventListener("click", async () => {
    const title = notInput.value.trim();
    if (!title) return;
    const res = await fetch("/api/not-todos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title })
    });
    if (res.ok) {
      const item = await res.json();
      addNotTaskToList(item);
      notInput.value = "";
    } else if (res.status === 401) {
      onLoggedOut();
    } else {
      alert("追加に失敗しました");
    }
  });

  // ===== 認証UIのイベント =====
  loginBtn.addEventListener("click", async () => {
    setAuthMsg("");
    const email = (authEmail.value || "").trim().toLowerCase();
    const pw    = authPw.value || "";
    if (!email || !pw) return setAuthMsg("メールとパスワードを入力してください");
    try {
      await apiLogin(email, pw);
      onLoggedIn();
    } catch (e) {
      setAuthMsg(e.message || "ログインに失敗しました");
    }
  });

  regBtn.addEventListener("click", async () => {
    setAuthMsg("");
    const email = (authEmail.value || "").trim().toLowerCase();
    const pw    = authPw.value || "";
    if (!email || !pw) return setAuthMsg("メールとパスワードを入力してください");
    try {
      await apiRegister(email, pw);
      setAuthMsg("登録してログインしました", true);
      onLoggedIn();
    } catch (e) {
      setAuthMsg(e.message || "登録に失敗しました");
    }
  });

  logoutBtn.addEventListener("click", async () => {
    await apiLogout();
    onLoggedOut();
  });

  // ===== ログイン状態の切り替え処理 =====
  async function onLoggedIn() {
    showAuth(false);
    showApp(true);
    logoutBtn.style.display = "";
    setAuthMsg("");
    await Promise.allSettled([renderTodos(), renderNotTodos()]);
  }
  function onLoggedOut() {
    // 画面をクリアし、認証UIに戻す
    taskList.innerHTML = "";
    notList.innerHTML = "";
    showApp(false);
    showAuth(true);
    logoutBtn.style.display = "none";
  }

  // ===== 初期化：ログイン状態チェック =====
  (async () => {
    const me = await apiMe();
    if (me.authenticated) {
      logoutBtn.style.display = "";
      showAuth(false);
      showApp(true);
      await Promise.allSettled([renderTodos(), renderNotTodos()]);
    } else {
      onLoggedOut();
    }
  })();
});
