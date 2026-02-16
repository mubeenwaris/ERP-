DELETE FROM users WHERE email = 'admin@inventory.com';

INSERT INTO users (id, name, email, password_hash, role, status, email_verified, created_at, updated_at) 
VALUES (
  gen_random_uuid(), 
  'Admin User', 
  'admin@inventory.com', 
  '$2b$10$uzqwPVLf9lB16UQiD1YMwOU0eeljf4oCIlR3j6/o2L4zuX.lboeU', 
  'ADMIN', 
  'ACTIVE', 
  true, 
  NOW(), 
  NOW()
);
