INSERT INTO users (id, name, email, password_hash, role, status, created_at, updated_at, email_verified) 
VALUES ('12a367af-34e9-4ca2-afb2-fdabe68f1a63', 'Mubeen Waris', 'mubeenwaris2003@gmail.com', '$2b$10$tV/NASiBi5TFx4B/nDkZD.0227xYV5YvxQWJlMB6WijNXsJ5PKE0', 'ADMIN', 'ACTIVE', NOW(), NOW(), true) 
ON CONFLICT (email) DO UPDATE SET password_hash = '$2b$10$tV/NASiBi5TFx4B/nDkZD.0227xYV5YvxQWJlMB6WijNXsJ5PKE0', status = 'ACTIVE';
