
const $ = (id) => document.getElementById(id);

let isRegistering = false;
let currentUser = null;
let tasks = [];

const authScreen = $("authScreen");
const appScreen = $("appScreen");

// Demo authentication
$("switchAuth").addEventListener("click", () => {
  isRegistering = !isRegistering;

  $("authTitle").textContent = isRegistering ? "Create account" : "Welcome back";
  $("authButton").textContent = isRegistering ? "Register" : "Sign in";
  $("nameInput").hidden = !isRegistering;
  $("nameInput").required = isRegistering;
  $("switchText").textContent = isRegistering
    ? "Already have an account?"
    : "New to EduNova?";
  $("switchAuth").textContent = isRegistering
    ? "Sign in"
    : "Create account";
});

$("authForm").addEventListener("submit", (event) => {
  event.preventDefault();

  const email = $("emailInput").value.trim().toLowerCase();
  const password = $("passwordInput").value;
  const users = JSON.parse(localStorage.getItem("edunovaUsers") || "{}");

  if (isRegistering) {
    const name = $("nameInput").value.trim();

    if (users[email]) {
      alert("Account already exists. Please sign in.");
      return;
    }

    // Demo only: never store real passwords this way.
    users[email] = { name, password };
    localStorage.setItem("edunovaUsers", JSON.stringify(users));

    alert("Account created! Please sign in.");
    isRegistering = false;
    $("switchAuth").click();
    $("passwordInput").value = "";
    return;
  }

  if (!users[email] || users[email].password !== password) {
    alert("Incorrect email or password. Create an account first.");
    return;
  }

  currentUser = { email, name: users[email].name };
  startApp();
});

function startApp() {
  authScreen.hidden = true;
  appScreen.hidden = false;

  $("userName").textContent = currentUser.name;
  $("welcomeName").textContent = currentUser.name;
  $("userAvatar").textContent = currentUser.name.charAt(0).toUpperCase();

  tasks = JSON.parse(
    localStorage.getItem("edunovaTasks_" + currentUser.email) || "[]"
  );

  renderTasks();
  showPage("dashboard");
}

function saveTasks() {
  localStorage.setItem(
    "edunovaTasks_" + currentUser.email,
    JSON.stringify(tasks)
  );
}

function showPage(page) {
  const pages = ["dashboard", "planner", "assistant"];

  pages.forEach((name) => {
    $(name + "Page").hidden = name !== page;
  });

  document.querySelectorAll(".nav-btn[data-page]").forEach((button) => {
    button.classList.toggle("active", button.dataset.page === page);
  });

  const titles = {
    dashboard: "Dashboard",
    planner: "Study Planner",
    assistant: "AI Assistant"
  };

  $("pageTitle").textContent = titles[page];
}

document.querySelectorAll("[data-page]").forEach((button) => {
  button.addEventListener("click", () => {
    showPage(button.dataset.page);
  });
});

document.querySelectorAll("[data-go]").forEach((button) => {
  button.addEventListener("click", () => {
    showPage(button.dataset.go);
  });
});

$("logoutButton").addEventListener("click", () => {
  currentUser = null;
  tasks = [];
  appScreen.hidden = true;
  authScreen.hidden = false;
  $("authForm").reset();
});

// Study planner
$("dateInput").value = new Date().toISOString().split("T")[0];

$("taskForm").addEventListener("submit", (event) => {
  event.preventDefault();

  const title = $("taskInput").value.trim();
  const subject = $("subjectInput").value;
  const date = $("dateInput").value;

  if (!title || !date) return;

  tasks.push({
    id: Date.now().toString(),
    title,
    subject,
    date,
    completed: false
  });

  saveTasks();
  renderTasks();
  $("taskForm").reset();
  $("dateInput").value = new Date().toISOString().split("T")[0];
});

$("filterInput").addEventListener("change", renderTasks);

function renderTasks() {
  const filter = $("filterInput").value;

  const filteredTasks = tasks.filter((task) => {
    if (filter === "pending") return !task.completed;
    if (filter === "completed") return task.completed;
    return true;
  });

  const taskHTML = (task) => `
    <div class="task-item ${task.completed ? "done" : ""}">
      <div class="task-details">
        <span>${task.completed ? "✓" : "◷"}</span>
        <div>
          <strong>${escapeHTML(task.title)}</strong>
          <small>${escapeHTML(task.subject)} · ${escapeHTML(task.date)}</small>
        </div>
      </div>
      <div class="task-actions">
        <button class="icon-btn" data-toggle="${task.id}">
          ${task.completed ? "Undo" : "Done"}
        </button>
        <button class="icon-btn delete-btn" data-delete="${task.id}">✕</button>
      </div>
    </div>
  `;

  $("plannerTasks").innerHTML = filteredTasks.length
    ? filteredTasks.map(taskHTML).join("")
    : '<p class="muted">No tasks here yet. Add a task to get started!</p>';

  const upcoming = tasks.filter((task) => !task.completed).slice(0, 4);

  $("dashboardTasks").innerHTML = upcoming.length
    ? upcoming.map(taskHTML).join("")
    : '<p class="muted">You have no pending tasks. Great work!</p>';

  const total = tasks.length;
  const completed = tasks.filter((task) => task.completed).length;
  const pending = total - completed;
  const percentage = total ? Math.round((completed / total) * 100) : 0;

  $("totalTasks").textContent = total;
  $("completedTasks").textContent = completed;
  $("pendingTasks").textContent = pending;
  $("progressPercent").textContent = percentage + "%";
  $("progressBar").style.width = percentage + "%";

  $("progressMessage").textContent = total
    ? `${completed} out of ${total} tasks completed. Keep going!`
    : "Start by adding your first task.";
}

document.addEventListener("click", (event) => {
  const toggleButton = event.target.closest("[data-toggle]");
  const deleteButton = event.target.closest("[data-delete]");

  if (toggleButton) {
    const task = tasks.find((item) => item.id === toggleButton.dataset.toggle);
    if (task) task.completed = !task.completed;
    saveTasks();
    renderTasks();
  }

  if (deleteButton) {
    tasks = tasks.filter(
      (item) => item.id !== deleteButton.dataset.delete
    );
    saveTasks();
    renderTasks();
  }
});

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

// Demo AI assistant
$("chatForm").addEventListener("submit", (event) => {
  event.preventDefault();

  const input = $("chatInput");
  const question = input.value.trim();

  if (!question) return;

  addMessage(question, "user-message");
  input.value = "";

  const reply = getAssistantReply(question);

  setTimeout(() => {
    addMessage(reply, "bot-message");
  }, 400);
});

function addMessage(text, className) {
  const message = document.createElement("div");
  message.className = "message " + className;
  message.textContent = text;

  $("chatMessages").appendChild(message);
  $("chatMessages").scrollTop = $("chatMessages").scrollHeight;
}

function getAssistantReply(question) {
  const q = question.toLowerCase();

  if (q.includes("study plan") || q.includes("timetable")) {
    return "Try studying in focused sessions. Set one clear goal per session, take short breaks, and review what you learned at the end.";
  }

  if (q.includes("physics")) {
    return "For Physics, understand the concepts first, write down important formulas, practise solved examples, and then attempt questions independently.";
  }

  if (q.includes("math")) {
    return "For Mathematics, practise regularly. Start with basic problems, gradually increase difficulty, and review mistakes.";
  }

  if (q.includes("chemistry")) {
    return "For Chemistry, balance theory, reactions, equations and numerical practice. Revise a little every day.";
  }

  if (q.includes("motivat") || q.includes("lazy")) {
    return "Start with just one small task. Consistency matters more than trying to finish everything at once.";
  }

  return "That's a good question! Break it into smaller parts, understand the fundamentals, and practise regularly. This is a demo assistant, so its answers are limited.";
}
