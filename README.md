# UserHub DB ? SQL-Powered User Management API

**Company** SaiKet Systems ? **Internship** Full Stack Development  
**Task** Task 5 ? Database Integration ? **Developer** Bikesh Prasad Sah Teli

UserHub DB stores fictional users in MySQL-compatible SQL storage and serves them through the Task 4 REST contract. It demonstrates relational constraints, pooled connections, parameterized CRUD, database-side filtering and transactions. Task 4 contributed the route layout, response envelopes, validators, Swagger definition and Postman workflow. Task 5 implements an asynchronous SQL repository and database-aware health reporting.

## Run locally

On the prepared Windows workspace, MariaDB uses port **3307** and Express uses **5000**. The welcome page is at `http://localhost:5000/`, Swagger UI at `/api-docs/`, and the OpenAPI document at `/openapi.json`. If the API is already running, open the welcome page directly.

```powershell
cd "Task-05-UserHub-Database-Integration"
npm.cmd run db:check
npm.cmd start
```

For a fresh checkout, install Node.js 22.13 or newer, configure XAMPP and the two database accounts, then run `npm.cmd ci`. The default template uses localhost:3306, port 5000 and ten pooled connections. Configure the database host, port, name, user, password and connection limit in `.env`. Use `npm.cmd run dev` for Nodemon reloads. To set up phpMyAdmin, initialize and seed the schema, restart the prepared database after reboot, or resolve connection issues, follow the [Windows database guide](database/README.md).

## Request path and storage

```text
HTTP ? Express router ? field validation ? controller ? service ? SQL repository
                                                                 ?
                                                           mysql2 pool
                                                                 ?
                                                          InnoDB users
```

Controllers select HTTP status, headers and response shape. Services translate missing records into 404 responses. Repositories bind values, execute SQL and map database rows to the API model. Express 5 forwards rejected promises to centralized error handling. mysql2's Promise API lets each request await its database result.

A single connection carries one database session. A pool reuses a limited number of sessions across requests. Independent statements borrow and return a connection automatically. A transaction acquires one session, runs all steps there, and releases it in `finally`. The startup probe checks connectivity before listening, and shutdown drains HTTP traffic before closing the pool.

```mermaid
erDiagram
    USERS {
        CHAR(36) id PK
        VARCHAR(100) name
        VARCHAR(255) email UK
        INT age
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }
```

There is one entity in this task. Node generates UUIDs. All columns are required. An email can identify only one user, including when two requests arrive together. An age must be 1?120. InnoDB enforces the check on supported servers, and the API validates every write. The database generates millisecond timestamps and updates `updated_at` on changes. The mapper sends UTC ISO strings as `createdAt` and `updatedAt`. The table uses utf8mb4. Age and creation-time indexes support common filter and ordering patterns. The primary key and unique constraint supply their own indexes.

## Routes and SQL

| Method and path | Operation |
| --- | --- |
| GET / | HTML overview with live database metrics |
| GET /health | Runs SELECT 1 and returns uptime, timestamp and connectivity. A failed probe returns 503. |
| GET /api/v1 | Returns API version and docs location |
| POST /api/v1/users | INSERT binds UUID, name, normalized email and age. SELECT by ID returns the stored row. Responds 201 with Location. |
| GET /api/v1/users | SELECT a page of matching columns and COUNT all matching rows |
| GET /api/v1/users/search | Search name or email with bound LIKE patterns and the same list options |
| GET /api/v1/users/stats | COUNT, AVG, MIN and MAX summarize age. CASE and GROUP BY count each age band. Empty averages and extrema are null. |
| GET /api/v1/users/:id | SELECT with WHERE id = ? returns one row or 404 |
| PUT /api/v1/users/:id | Lock the row, UPDATE all three editable fields and read the result |
| PATCH /api/v1/users/:id | Lock the row and UPDATE only the supplied editable fields |
| DELETE /api/v1/users/:id | DELETE with WHERE id = ? and check affectedRows. Return confirmation or 404. |

SELECT chooses columns. WHERE restricts rows. INSERT creates a row from its bound values. PUT requires name, email and age. PATCH requires at least one of them. Both preserve the UUID and creation time. DELETE without WHERE targets every row. The repository exposes only an individual delete operation.

List queries accept `search`, `age`, `minAge`, `maxAge`, `sortBy`, `order`, `page` and `limit`. The search endpoint requires `search`. Sorting supports name, email, age, createdAt and updatedAt with asc or desc. The default uses createdAt ascending, then UUID ascending to break ties. The database collation handles case-insensitive matching. The search treats %, _ and ! as literal characters. Example:

```http
GET /api/v1/users/search?search=alex&minAge=18&maxAge=40&sortBy=name&order=asc&page=1&limit=10
```

LIMIT caps each page at 100 rows (default 10). OFFSET skips `(page - 1) ? limit` matches. This bounds network traffic and Node memory usage. Deep offsets can still cost database time. A second COUNT uses identical filters in the same consistent snapshot. The response includes page, limit, total, totalPages, hasNextPage and hasPreviousPage. An unmatched list contains an empty array.

## Try a request

```http
POST /api/v1/users
Content-Type: application/json

{"name":"Sky Example","email":"sky@example.com","age":24}
```

Example 201 response (UUID and timestamps vary):

```json
{"success":true,"message":"User created successfully","data":{"id":"b77f8d72-ff64-4aa8-95c2-5b955420546b","name":"Sky Example","email":"sky@example.com","age":24,"createdAt":"2026-01-10T09:00:00.000Z","updatedAt":"2026-01-10T09:00:00.000Z"}}
```

Repeating that request returns 409 with a field-specific email error. Invalid data or malformed JSON returns 400. A missing user or route returns 404. Internal failures return 500 and unavailable database operations return 503. SQL statements, credentials and stack traces stay out of client responses.

## SQL safety and transactions

```js
const [rows] = await pool.execute('SELECT id, name FROM users WHERE email = ?', [email]);
```

The driver sends SQL structure and bound values separately. Sort columns and UPDATE assignments come from fixed application lists because placeholders represent values, not identifiers. Helmet supplies security headers, JSON bodies have a 16 KB limit, and Morgan logs method, status and duration. Express listens on loopback. Set `CORS_ORIGINS` to a comma-separated list of exact browser origins when connecting a separate client. This educational API has no authentication. Use fictional data and keep its services local.

START TRANSACTION opens a unit of work. COMMIT makes its changes durable. ROLLBACK discards them. Atomicity means the unit completes together, and consistency means committed data satisfies its constraints. The rollback test inserts one unique fixture, reads it on the same connection, deliberately fails, and verifies its absence outside the transaction. Multi-statement writes lock or insert a row before reading its final state. List and aggregate reads use repeatable-read snapshots to keep counts and results consistent.

## Project map

```text
database/      schema.sql, seed.sql, queries.sql and Windows setup guide
src/config/    environment, connection pool and OpenAPI definition
src/routes/    API and user routers
src/validators/ and src/middleware/   field rules, validation and HTTP errors
src/controllers/ and src/services/   HTTP handling and business outcomes
src/repositories/ and src/models/    SQL operations and row mapping
src/scripts/   initialization, development seeding and connectivity checks
src/utils/     shared response and error types
src/app.js     Express application factory
src/server.js  startup checks and graceful shutdown
docs/          OpenAPI JSON
postman/       importable collection and local environment
public/        HTML, CSS and vanilla JavaScript overview
tests/         Supertest, SQL constraint and restart tests
```

## Verification and demonstration

- **Automated tests.** Configure `.env.test` as described in the database guide and run `npm.cmd test`. The suite runs against `userhub_test_db`, checks the selected schema before writes and cleans up its own fixtures. It covers CRUD, validation, concurrent email uniqueness, SQL search and metrics, health, rollback and persistence across two Express processes.
- **Postman.** Import both JSON files from `postman/`, select **UserHub DB Local**, then run the collection in order. Create generates an example.com email and saves the response UUID. Later requests reuse it and delete the fixture. The database connectivity request checks the result of the health probe.
- **Manual restart.** Send **Create user** by itself and copy its ID. Stop and restart Express with the same database configuration. Send **Retrieve user** and compare ID, email and creation time. Send **Delete user** when finished. In Swagger, use **Try it out** to exercise the same routes.
- **SQL practice.** Open [queries.sql](database/queries.sql) to study read-only examples and commented write exercises.
- **Screenshots to capture.** Overview with live counts ? Swagger create response and Location ? phpMyAdmin Browse and Structure ? Postman runner summary. Crop private configuration and use fictional records.

**LinkedIn demo script (about 45 seconds)**  
?For my Full Stack Development internship at SaiKet Systems, I extended UserHub with persistent SQL storage. Here I create a fictional user in Swagger. The response contains its UUID, and the same ID appears in phpMyAdmin. After restarting Express, I can still retrieve that user. Now I filter a page by age and view statistics calculated directly by the database. A duplicate email returns 409. Finally, the integration suite checks CRUD, database constraints, transaction rollback and persistence using a separate test database.?

**Verified on this workspace**  
XAMPP MariaDB 10.4.32 answered the health probe. All eight automated tests passed. Newman executed 22 collection requests and 22 test scripts with zero failures. Repeating schema initialization retained the table, and a second seed inserted zero rows. After testing, the application database held ten users (average age 35.1) and the test database held zero. The phpMyAdmin walkthrough and screenshot placeholders are provided for the presentation.

**Submission checklist**

- [ ] Start the local database and confirm `db:check` and `/health`.
- [ ] Inspect schema, constraints and fictional records in phpMyAdmin.
- [ ] Run the automated tests and the Postman collection.
- [ ] Demonstrate restart persistence and capture screenshots.
- [ ] Submit source, lockfile, docs and sample config. Exclude `.env*` secrets, `.local/` and `node_modules/`. Include `.env.example`.

**Learning outcomes and Task 6.** The project demonstrates how database constraints and application validation complement each other, how pooling controls connection use, and how SQL handles paging and aggregation. A Task 6 React client can call `/api/v1/users` with fetch, render `data` and `pagination`, and display field errors. Set the exact React development origin in `CORS_ORIGINS` and keep database access in Express. Authentication, authorization and deployment remain future work.
