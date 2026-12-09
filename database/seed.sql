-- Optional local development fixtures. Select userhub_db before importing.
INSERT INTO users (id, name, email, age)
SELECT sample.id, sample.name, sample.email, sample.age
FROM (
  SELECT 'e3f5a915-1bee-4dda-9101-000000000001' AS id, 'Alex Morgan' AS name, 'alex@example.com' AS email, 22 AS age
  UNION ALL
  SELECT 'e3f5a915-1bee-4dda-9101-000000000002' AS id, 'Sam Taylor' AS name, 'sam@example.com' AS email, 17 AS age
  UNION ALL
  SELECT 'e3f5a915-1bee-4dda-9101-000000000003' AS id, 'Jordan Lee' AS name, 'jordan@example.com' AS email, 31 AS age
  UNION ALL
  SELECT 'e3f5a915-1bee-4dda-9101-000000000004' AS id, 'Casey Wilson' AS name, 'casey@example.com' AS email, 46 AS age
  UNION ALL
  SELECT 'e3f5a915-1bee-4dda-9101-000000000005' AS id, 'Jamie Brown' AS name, 'jamie@example.com' AS email, 65 AS age
  UNION ALL
  SELECT 'e3f5a915-1bee-4dda-9101-000000000006' AS id, 'Riley Davis' AS name, 'riley@example.com' AS email, 29 AS age
  UNION ALL
  SELECT 'e3f5a915-1bee-4dda-9101-000000000007' AS id, 'Taylor Parker' AS name, 'taylor@example.com' AS email, 34 AS age
  UNION ALL
  SELECT 'e3f5a915-1bee-4dda-9101-000000000008' AS id, 'Avery Smith' AS name, 'avery@example.com' AS email, 25 AS age
  UNION ALL
  SELECT 'e3f5a915-1bee-4dda-9101-000000000009' AS id, 'Cameron Miller' AS name, 'cameron@example.com' AS email, 52 AS age
  UNION ALL
  SELECT 'e3f5a915-1bee-4dda-9101-000000000010' AS id, 'Morgan Clark' AS name, 'morgan@example.com' AS email, 30 AS age
) AS sample
WHERE NOT EXISTS (SELECT 1 FROM users u WHERE u.id = sample.id OR u.email = sample.email);
