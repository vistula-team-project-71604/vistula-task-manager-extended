-- =====================================================================
-- Task Manager Extended – database (Supabase / PostgreSQL)
-- Student ID: 71604
--
-- Run in a NEW Supabase project: SQL Editor -> New query -> paste -> Run.
-- The database from Practical Assignment 1 is not changed.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. Table: categories  (the "one" side of the relationship)
-- ---------------------------------------------------------------------
CREATE TABLE categories (
    id   BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,  -- primary key, generated automatically
    name TEXT NOT NULL                                     -- required
);


-- ---------------------------------------------------------------------
-- 2. Table: tasks  (the "many" side of the relationship)
-- ---------------------------------------------------------------------
CREATE TABLE tasks (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,  -- primary key
    title       TEXT    NOT NULL,                                 -- required
    description TEXT,                                             -- optional
    completed   BOOLEAN NOT NULL DEFAULT false,                   -- default false

    -- FOREIGN KEY: every task points to one row in categories.
    -- The database rejects a category_id that does not exist in categories.id.
    category_id BIGINT  NOT NULL
        REFERENCES categories (id)
);

-- Index on the foreign key – makes filtering by category (?category_id=eq.1) faster
CREATE INDEX tasks_category_id_idx ON tasks (category_id);


-- ---------------------------------------------------------------------
-- 3. Example data
-- ---------------------------------------------------------------------
INSERT INTO categories (name) VALUES
    ('University'),
    ('Work'),
    ('Personal');

-- category_id is taken from categories by name, so the ids are always correct
INSERT INTO tasks (title, description, completed, category_id) VALUES
    ('Prepare for the oral assessment', 'Database structure, keys, REST API', false,
        (SELECT id FROM categories WHERE name = 'University')),
    ('Finish Team Project assignment',  'Task Manager Extended',               true,
        (SELECT id FROM categories WHERE name = 'University')),
    ('Send report to manager',          NULL,                                  false,
        (SELECT id FROM categories WHERE name = 'Work')),
    ('Buy groceries',                   'Milk, bread, eggs',                   false,
        (SELECT id FROM categories WHERE name = 'Personal'));


-- ---------------------------------------------------------------------
-- 4. Permissions for the public "anon" role
--    (the browser uses the publishable key = anon role)
-- ---------------------------------------------------------------------
GRANT SELECT, INSERT                 ON categories TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON tasks      TO anon;


-- ---------------------------------------------------------------------
-- 5. Row Level Security
--    When RLS is enabled, every operation is blocked
--    unless a policy allows it.
-- ---------------------------------------------------------------------
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks      ENABLE ROW LEVEL SECURITY;

-- categories: read and create (no update / delete from the application)
CREATE POLICY "anon can read categories"
    ON categories FOR SELECT TO anon
    USING (true);

CREATE POLICY "anon can create categories"
    ON categories FOR INSERT TO anon
    WITH CHECK (length(trim(name)) > 0);

-- tasks: full CRUD for this demonstration database
CREATE POLICY "anon can read tasks"
    ON tasks FOR SELECT TO anon
    USING (true);

CREATE POLICY "anon can create tasks"
    ON tasks FOR INSERT TO anon
    WITH CHECK (true);

CREATE POLICY "anon can update tasks"
    ON tasks FOR UPDATE TO anon
    USING (true)
    WITH CHECK (true);

CREATE POLICY "anon can delete tasks"
    ON tasks FOR DELETE TO anon
    USING (true);


-- ---------------------------------------------------------------------
-- 6. Useful queries (for testing in the SQL Editor)
-- ---------------------------------------------------------------------
-- Tasks with category names (the same as GET /tasks?select=*,categories(name)):
--   SELECT t.id, t.title, t.completed, c.name AS category
--   FROM tasks t
--   JOIN categories c ON c.id = t.category_id
--   ORDER BY t.id;
--
-- Number of tasks in each category:
--   SELECT c.name, COUNT(t.id) AS task_count
--   FROM categories c
--   LEFT JOIN tasks t ON t.category_id = c.id
--   GROUP BY c.id, c.name
--   ORDER BY c.name;
--
-- Incomplete tasks from the University category:
--   SELECT t.*
--   FROM tasks t
--   JOIN categories c ON c.id = t.category_id
--   WHERE c.name = 'University' AND t.completed = false;
