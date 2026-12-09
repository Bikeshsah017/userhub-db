# Database setup on Windows

## This workspace

The project has a dedicated XAMPP MariaDB 10.4 instance bound to `127.0.0.1:3307`. Its data lives in `.local/data`. Port 3306 belongs to an existing server. The ignored `.env` selects the development database and `.env.test` selects the test database. Each has an independent password and grants on its own users table. The private instance administrator password is in `.local/admin-secret`. Keep these three local files and the database directory out of uploads, screenshots and submissions.

To start **this instance** after reboot, run the following in PowerShell from the project folder. Leave this terminal open and run npm commands in a second terminal. If the instance is already running, use it directly.

```powershell
$dataDir = (Resolve-Path .local/data).Path
& C:\xampp\mysql\bin\mysqld.exe --no-defaults --basedir=C:\xampp\mysql "--datadir=$dataDir" --bind-address=127.0.0.1 --port=3307 --console
```

## Fresh XAMPP installation

1. Install XAMPP for Windows with MySQL/MariaDB and phpMyAdmin. Install Node.js 22.13 or later with npm. Open the XAMPP Control Panel and start MySQL. Check the port displayed in the panel. Start Apache to use phpMyAdmin.
2. Open **Admin** beside MySQL or visit `http://localhost/phpmyadmin/`. Confirm the selected server and port. To inspect the private instance above through phpMyAdmin, add a separate local server entry in XAMPP's `phpMyAdmin/config.inc.php` with host `127.0.0.1`, port `3307`, connection type `tcp` and auth type `cookie`. Select that entry and log in with the project account. Leave existing server entries intact.
3. As a local administrator, select **Import**, choose `database/schema.sql`, and click **Import** or **Go**. The script creates `userhub_db` and its `users` table if absent. You can also create the database first under **Databases** using `utf8mb4_unicode_ci`. Repeating the import preserves rows. To change an existing table layout, write a migration.
4. In **User accounts**, create a local user named `userhub_app` with a newly generated password and no global privileges. In the SQL tab, issue the grant below after creating the table. Match the host part to the local account you created.

   ```sql
   GRANT SELECT, INSERT, UPDATE, DELETE ON userhub_db.users TO 'userhub_app'@'localhost';
   ```

5. In PowerShell, from the project directory, copy `.env.example` to `.env` on a fresh checkout. Edit `DB_PASSWORD` to match the local account and set `DB_PORT` to the port in the control panel. Use `127.0.0.1` if localhost resolves to IPv6 on a server bound to IPv4. Keep the supplied local configuration when using the prepared instance.
6. Run `npm.cmd ci` and `npm.cmd run db:check`. For sample data, run `npm.cmd run db:seed`, or select **userhub_db ? Import ? database/seed.sql**. The manual seed is for development only. It skips a fixture when either its ID or its email already exists.
7. Run `npm.cmd run dev` and open `http://localhost:5000`. Send a request from Swagger or Postman. In phpMyAdmin select **userhub_db ? users ? Browse** and refresh. The API's UUID is the table's primary key. Choose **Structure** to inspect columns, indexes and constraints.

### Command-line schema initialization

`npm.cmd run db:init` uses a separate administrator connection. It requires `DB_ADMIN_USER` and `DB_ADMIN_PASSWORD` in the shell and CREATE privileges for the selected database and table. Supply them temporarily in an administrator terminal. PowerShell example for a password-protected setup:

```powershell
$admin = Get-Credential -Message 'Local database administrator'
$env:DB_ADMIN_USER = $admin.UserName
$env:DB_ADMIN_PASSWORD = $admin.GetNetworkCredential().Password
try { npm.cmd run db:init } finally {
  Remove-Item Env:DB_ADMIN_USER, Env:DB_ADMIN_PASSWORD
}
```

Create the separate test schema the same way with `$env:DB_NAME = 'userhub_test_db'` before initialization. Remove that shell override afterward. Create a second local account, `userhub_test`, and grant the same four operations on `userhub_test_db.users` only. Create an ignored `.env.test` containing the test username/password, host, port, `DB_NAME=userhub_test_db` and `NODE_ENV=test`. The test runner checks the configured name and the database selected by the server before writes.

### Troubleshooting

| Symptom | Check |
| --- | --- |
| XAMPP MySQL exits or reports a port conflict | Read its error log and use `netstat -ano | findstr :3306` to identify the listener. Use the intended running service or a separate port. Preserve existing data directories. |
| Connection refused or timeout | Start the intended database, verify host and port, and run `db:check`. Apache serves phpMyAdmin independently. |
| Access denied | Match the account, password and host in the relevant env file. Inspect table grants as the local administrator. |
| Unknown database | Import the schema on the same host and port used by Express. Check `DB_NAME`. |
| Missing users table | Inspect the selected schema in phpMyAdmin. Run schema initialization and check the Structure tab. |
| API port in use | Open the existing local API or choose a free `PORT` and update both Postman URL variables and rootUrl. |
| Tests refuse startup | Verify `.env.test`, test-only grants, and any shell variables overriding the file. |

Keep MySQL and phpMyAdmin on the local machine. Restrict phpMyAdmin access to localhost and avoid public port forwarding. Use fictional records in this unauthenticated demo.
