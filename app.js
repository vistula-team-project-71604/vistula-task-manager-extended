// Task Manager Extended
// Communicates with Supabase through its REST API (no backend server).

let supabaseUrl;
let supabaseKey;

// id of the task that is being edited (null = we are creating a new task)
let editingTaskId = null;

// Task form
const form = document.getElementById("task-form");
const formTitle = document.getElementById("task-form-title");
const titleInput = document.getElementById("task-title");
const descriptionInput = document.getElementById("task-description");
const taskCategorySelect = document.getElementById("task-category");
const submitButton = document.getElementById("task-submit");
const cancelEditButton = document.getElementById("cancel-edit");

// Categories
const categoryForm = document.getElementById("category-form");
const categoryNameInput = document.getElementById("category-name");
const categoryList = document.getElementById("category-list");

// Filters
const filterCategorySelect = document.getElementById("filter-category");
const filterStatusSelect = document.getElementById("filter-status");
const resetFiltersButton = document.getElementById("reset-filters");
const apiRequestInfo = document.getElementById("api-request");

const taskList = document.getElementById("task-list");
const statusMessage = document.getElementById("status-message");

// Categories loaded from the database: [{ id: 1, name: "University" }, ...]
let categories = [];


// ---------- Start ----------

async function initializeApp() {
    try {
        const response = await fetch("config.json");

        if (!response.ok) {
            throw new Error("Cannot load configuration.");
        }

        const config = await response.json();

        supabaseUrl = config.supabaseUrl.replace(/\/$/, "");
        supabaseKey = config.supabasePublishableKey;

        if (!supabaseUrl || !supabaseKey || supabaseUrl.includes("YOUR_")) {
            throw new Error("Please put your Supabase URL and publishable key in config.json.");
        }

        await loadCategories();
        await loadTasks();

    } catch (error) {
        showMessage(error.message, true);
    }
}

function showMessage(message, isError = false) {
    statusMessage.textContent = message;
    statusMessage.className = isError ? "error" : "";
}


// ---------- REST API helper ----------
// path example: "/tasks?select=*"
// full URL:     https://PROJECT.supabase.co/rest/v1/tasks?select=*

async function apiRequest(path, options = {}) {
    const response = await fetch(`${supabaseUrl}/rest/v1${path}`, {
        ...options,
        headers: {
            "apikey": supabaseKey,
            "Content-Type": "application/json",
            "Prefer": "return=representation",
            ...options.headers
        }
    });

    if (!response.ok) {
        const errorText = await response.text();
        let message = errorText;

        // Supabase returns errors as JSON: { "message": "...", "code": "..." }
        try {
            message = JSON.parse(errorText).message || errorText;
        } catch (e) {
            // not JSON – keep the plain text
        }

        throw new Error(message || "Database request failed.");
    }

    if (response.status === 204) {
        return null;
    }

    const text = await response.text();
    return text ? JSON.parse(text) : null;
}


// ---------- Categories ----------

// GET /categories?select=*
async function loadCategories() {
    categories = await apiRequest("/categories?select=*&order=id.asc");

    // List of available categories
    categoryList.innerHTML = "";

    categories.forEach(category => {
        const item = document.createElement("li");
        item.textContent = `${category.name} (id: ${category.id})`;
        categoryList.appendChild(item);
    });

    // Rebuild both <select> elements, but keep what the user selected
    const selectedInForm = taskCategorySelect.value;
    const selectedInFilter = filterCategorySelect.value;

    fillCategorySelect(taskCategorySelect, "Select category");
    fillCategorySelect(filterCategorySelect, "All categories");

    taskCategorySelect.value = selectedInForm;
    filterCategorySelect.value = selectedInFilter;
}

// firstOptionText = text of the empty option ("All categories"),
// or null when the user must always choose a real category
function fillCategorySelect(select, firstOptionText) {
    select.innerHTML = "";

    if (firstOptionText !== null) {
        const firstOption = document.createElement("option");
        firstOption.value = "";
        firstOption.textContent = firstOptionText;
        select.appendChild(firstOption);
    }

    categories.forEach(category => {
        const option = document.createElement("option");
        option.value = category.id;
        option.textContent = category.name;
        select.appendChild(option);
    });
}

// POST /categories
categoryForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const name = categoryNameInput.value.trim();

    if (!name) {
        showMessage("Please enter a category name.", true);
        return;
    }

    try {
        await apiRequest("/categories", {
            method: "POST",
            body: JSON.stringify({ name: name })
        });

        categoryForm.reset();
        showMessage(`Category "${name}" created.`);
        await loadCategories();

    } catch (error) {
        showMessage("Error creating category: " + error.message, true);
    }
});


// ---------- Tasks ----------

// Builds the GET request from the selected filters, for example:
// /tasks?select=*,categories(name)&order=id.asc&category_id=eq.1&completed=eq.false
function buildTasksQuery() {
    let query = "/tasks?select=*,categories(name)&order=id.asc";

    const categoryId = filterCategorySelect.value;
    const completed = filterStatusSelect.value;

    if (categoryId) {
        query += `&category_id=eq.${categoryId}`;
    }

    if (completed) {
        query += `&completed=eq.${completed}`;
    }

    return query;
}

// GET /tasks?select=*,categories(name) (+ filters)
async function loadTasks() {
    try {
        const query = buildTasksQuery();
        apiRequestInfo.textContent = "GET " + query;

        const tasks = await apiRequest(query);

        taskList.innerHTML = "";

        if (tasks.length === 0) {
            const empty = document.createElement("p");
            empty.className = "empty-list";
            empty.textContent = "No tasks match the selected filters.";
            taskList.appendChild(empty);
        }

        tasks.forEach(task => {
            displayTask(task);
        });

    } catch (error) {
        showMessage("Error loading tasks: " + error.message, true);
    }
}

function displayTask(task) {
    const item = document.createElement("div");
    item.className = task.completed ? "task-item completed" : "task-item";
    item.dataset.id = task.id;

    const title = document.createElement("h3");
    title.className = "task-title";
    title.textContent = task.title;

    // Because of categories(name) in the request, Supabase adds:
    // task.categories = { name: "University" }
    const category = document.createElement("span");
    category.className = "task-category";
    category.textContent = task.categories ? task.categories.name : "No category";

    const description = document.createElement("p");
    description.className = "task-description";
    description.textContent = task.description || "";

    const status = document.createElement("p");
    status.className = "task-status";
    status.textContent = task.completed ? "Completed" : "Incomplete";

    // Quick way to change the category of an existing task
    const categoryLabel = document.createElement("label");
    categoryLabel.className = "change-category";
    categoryLabel.textContent = "Category: ";

    const categorySelect = document.createElement("select");
    fillCategorySelect(categorySelect, null);
    categorySelect.value = task.category_id;
    categorySelect.addEventListener("change", () => {
        changeTaskCategory(task.id, categorySelect.value);
    });
    categoryLabel.appendChild(categorySelect);

    const toggleButton = document.createElement("button");
    toggleButton.className = "toggle-task";
    toggleButton.textContent = task.completed ? "Mark Incomplete" : "Complete";
    toggleButton.addEventListener("click", () => toggleTask(task));

    const editButton = document.createElement("button");
    editButton.className = "edit-task";
    editButton.textContent = "Edit";
    editButton.addEventListener("click", () => editTask(task));

    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-task";
    deleteButton.textContent = "Delete";
    deleteButton.addEventListener("click", () => deleteTask(task.id));

    item.append(
        title,
        category,
        description,
        status,
        categoryLabel,
        toggleButton,
        editButton,
        deleteButton
    );

    taskList.appendChild(item);
}

// POST /tasks (new task) or PATCH /tasks?id=eq.X (edit task, including its category)
form.addEventListener("submit", async function(event) {
    event.preventDefault();

    const title = titleInput.value.trim();
    const description = descriptionInput.value.trim();
    const categoryId = taskCategorySelect.value;

    if (!title) {
        showMessage("Please enter a task title.", true);
        return;
    }

    if (!categoryId) {
        showMessage("Please select a category.", true);
        return;
    }

    try {
        if (editingTaskId !== null) {
            await apiRequest(`/tasks?id=eq.${editingTaskId}`, {
                method: "PATCH",
                body: JSON.stringify({
                    title: title,
                    description: description,
                    category_id: Number(categoryId)
                })
            });

            showMessage("Task updated successfully.");

        } else {
            await apiRequest("/tasks", {
                method: "POST",
                body: JSON.stringify({
                    title: title,
                    description: description,
                    completed: false,
                    category_id: Number(categoryId)
                })
            });

            showMessage("Task added successfully.");
        }

        resetForm();
        await loadTasks();

    } catch (error) {
        showMessage("Error: " + error.message, true);
    }
});

function editTask(task) {
    editingTaskId = task.id;

    titleInput.value = task.title;
    descriptionInput.value = task.description || "";
    taskCategorySelect.value = task.category_id ?? "";

    formTitle.textContent = "Edit Task #" + task.id;
    submitButton.textContent = "Save Changes";
    cancelEditButton.hidden = false;

    showMessage("Editing task #" + task.id);
    titleInput.focus();
}

function resetForm() {
    form.reset();
    editingTaskId = null;

    formTitle.textContent = "Add Task";
    submitButton.textContent = "Add Task";
    cancelEditButton.hidden = true;
}

cancelEditButton.addEventListener("click", () => {
    resetForm();
    showMessage("");
});

// PATCH /tasks?id=eq.X  body: { "category_id": 2 }
async function changeTaskCategory(taskId, categoryId) {
    try {
        await apiRequest(`/tasks?id=eq.${taskId}`, {
            method: "PATCH",
            body: JSON.stringify({
                category_id: Number(categoryId)
            })
        });

        showMessage(`Category of task #${taskId} changed.`);
        await loadTasks();

    } catch (error) {
        showMessage("Error changing category: " + error.message, true);
        await loadTasks();
    }
}

// PATCH /tasks?id=eq.X  body: { "completed": true/false }
async function toggleTask(task) {
    try {
        await apiRequest(`/tasks?id=eq.${task.id}`, {
            method: "PATCH",
            body: JSON.stringify({
                completed: !task.completed
            })
        });

        await loadTasks();

    } catch (error) {
        showMessage("Error updating task: " + error.message, true);
    }
}

// DELETE /tasks?id=eq.X
async function deleteTask(id) {
    if (!confirm("Are you sure you want to delete this task?")) {
        return;
    }

    try {
        await apiRequest(`/tasks?id=eq.${id}`, {
            method: "DELETE"
        });

        if (editingTaskId === id) {
            resetForm();
        }

        showMessage("Task deleted successfully.");
        await loadTasks();

    } catch (error) {
        showMessage("Error deleting task: " + error.message, true);
    }
}


// ---------- Filters ----------

// Reload the list every time a filter changes
filterCategorySelect.addEventListener("change", loadTasks);
filterStatusSelect.addEventListener("change", loadTasks);

resetFiltersButton.addEventListener("click", () => {
    filterCategorySelect.value = "";
    filterStatusSelect.value = "";
    loadTasks();
});

initializeApp();
