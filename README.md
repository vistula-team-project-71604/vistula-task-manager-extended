# vistula-task-manager-extended

Vistula University – Team Project – IT
**Practical Assignment – Advanced Task Manager & Team Collaboration**

- **Student ID:** 71604
- **Deployed application:** https://vistula-team-project-71604.github.io/vistula-task-manager-extended/
- **Statistics page:** https://vistula-team-project-71604.github.io/vistula-task-manager-extended/statistics.html
- **Application info:** https://vistula-team-project-71604.github.io/vistula-task-manager-extended/info.json
- **Based on:** [vistula-task-manager](https://github.com/vistula-team-project-71604/vistula-task-manager) (the original repository was not modified)

## Technologies

HTML, CSS, JavaScript, Supabase (PostgreSQL + REST API), GitHub Pages.
There is no separate backend server – the browser calls the Supabase REST API directly.

## Features

- display, create, edit and delete tasks
- mark tasks as completed / incomplete
- display the list of categories and create new categories
- assign a category when creating a task
- change the category of an existing task (in the edit form or with the category list on the task card)
- category name displayed next to each task
- filter tasks by category and by completion status – the filters can be combined,
  e.g. only **incomplete** tasks from the **University** category
- the REST request used to load the list is shown under the filters
- statistics page (`statistics.html`) added by my partner through a Pull Request

All data is stored in Supabase and remains after refreshing the page.

## Database structure

All SQL statements are in [`database.sql`](database.sql).
A separate Supabase project is used for this assignment, so the database of the previous assignment is unchanged.

### Table `categories`

| Column | Type | Requirements |
|--------|------|--------------|
| `id` | BIGINT | Primary key, generated automatically (`GENERATED ALWAYS AS IDENTITY`) |
| `name` | TEXT | Required (`NOT NULL`) |

### Table `tasks`

| Column | Type | Requirements |
|--------|------|--------------|
| `id` | BIGINT | Primary key, generated automatically |
| `title` | TEXT | Required (`NOT NULL`) |
| `description` | TEXT | Optional |
| `completed` | BOOLEAN | Default `false` |
| `category_id` | BIGINT | Foreign key → `categories.id` |

## Relationship between tasks and categories

The relationship is **one-to-many** (1 : N):

- one category can contain **many** tasks,
- each task belongs to **exactly one** category.

```
categories (1) ───────< tasks (N)
    id  ◄──────────────  category_id
```

- **Primary key** (`id`) – uniquely identifies each row in a table.
- **Foreign key** (`tasks.category_id`) – stores the `id` of a row in `categories`.
  PostgreSQL checks it: a task cannot point to a category that does not exist
  (error `23503 – foreign key violation`), and a category that still has tasks cannot be deleted.

Because the foreign key exists, Supabase (PostgREST) can return related data in one request:
`select=*,categories(name)` adds the category name to every task – similar to a SQL `JOIN`:

```sql
SELECT t.*, c.name
FROM tasks t
JOIN categories c ON c.id = t.category_id;
```

## Row Level Security

RLS is enabled on both tables. The browser uses the public **publishable key**, which works as the `anon` role.
Policies for `anon`:

| Table | Allowed operations |
|-------|--------------------|
| `categories` | SELECT, INSERT (the name must not be empty) |
| `tasks` | SELECT, INSERT, UPDATE, DELETE |

`config.json` contains only the public Supabase URL and publishable key.
No secret keys, service role keys or database passwords are published.

## Example REST API requests

Base URL: `https://<project-id>.supabase.co/rest/v1`
Every request sends the header `apikey: <publishable key>`.

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/categories?select=*` | Retrieve all categories |
| POST | `/categories` | Create a category – body `{"name": "Hobby"}` |
| GET | `/tasks?select=*,categories(name)` | Retrieve tasks together with category names |
| GET | `/tasks?category_id=eq.1` | Retrieve tasks from category 1 |
| GET | `/tasks?completed=eq.false` | Retrieve incomplete tasks |
| GET | `/tasks?select=*,categories(name)&category_id=eq.1&completed=eq.false` | Incomplete tasks from category 1 (combined filters) |
| POST | `/tasks` | Create a task – body `{"title": "Read a book", "completed": false, "category_id": 3}` |
| PATCH | `/tasks?id=eq.1` | Update a task, including its category – body `{"category_id": 2}` |
| DELETE | `/tasks?id=eq.1` | Delete a task |

Example with `curl`:

```bash
# tasks together with category names
curl "https://<project-id>.supabase.co/rest/v1/tasks?select=*,categories(name)" \
  -H "apikey: <publishable key>"

# move task 1 to category 2
curl -X PATCH "https://<project-id>.supabase.co/rest/v1/tasks?id=eq.1" \
  -H "apikey: <publishable key>" \
  -H "Content-Type: application/json" \
  -H "Prefer: return=representation" \
  -d '{"category_id": 2}'
```

The same requests in JavaScript (`app.js`):

```js
// GET – tasks with category names
await apiRequest("/tasks?select=*,categories(name)");

// PATCH – change the category of task 1
await apiRequest("/tasks?id=eq.1", {
    method: "PATCH",
    body: JSON.stringify({ category_id: 2 })
});
```

## Files

| File | Purpose |
|------|---------|
| `index.html`, `style.css`, `app.js` | Main application |
| `statistics.html` | Statistics page (added by my partner through a Pull Request) |
| `config.json` | Public Supabase configuration (URL + publishable key) |
| `info.json` | Application information (`studentId`, `applicationName`, `version`) |
| `database.sql` | Tables, relationship, example data, RLS policies |
| `contribution.html`, `contribution.json` | Page from Practical Assignment 1 |

## Pull Requests

- Partner's Pull Request to this repository (statistics page): https://github.com/vistula-team-project-71604/vistula-task-manager-extended/pull/1
- My Pull Request to my partner's repository (statistics page): https://github.com/vistula-team-project-72661/vistula-task-manager-extended/pull/1
