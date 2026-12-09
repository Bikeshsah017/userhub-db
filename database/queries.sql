-- Learning worksheet. The write examples are comments so importing this file cannot change records.
-- Schema setup (run schema.sql for the complete definition):
-- CREATE DATABASE IF NOT EXISTS userhub_db CHARACTER SET utf8mb4;
-- CREATE TABLE practice_users (id CHAR(36) PRIMARY KEY, name VARCHAR(100) NOT NULL);

USE userhub_db;

-- INSERT creates one row. The application binds the UUID, name, email and age.
-- INSERT INTO users (id,name,email,age) VALUES (UUID(),'Practice User','practice@example.com',24);

-- SELECT projects only the named columns. WHERE restricts which rows qualify.
SELECT id, name, age FROM users WHERE age BETWEEN 18 AND 29 ORDER BY age, id LIMIT 10 OFFSET 0;
SELECT name, email FROM users WHERE name LIKE '%Alex%' ORDER BY name, id;
SELECT COUNT(*) AS total, AVG(age) AS average_age, MIN(age) AS youngest, MAX(age) AS oldest FROM users;
SELECT age, COUNT(*) AS users_of_age FROM users GROUP BY age ORDER BY age;

-- On a disposable practice record, replace the placeholder with its actual UUID.
-- UPDATE users SET age = 25 WHERE id = '<practice UUID>';
-- DELETE FROM users WHERE id = '<practice UUID>';
-- Without WHERE, DELETE targets every record in the table.
