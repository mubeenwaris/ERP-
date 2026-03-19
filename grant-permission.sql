-- Grant hr.approve_leave permission to the manager user
INSERT INTO user_permissions (id, user_id, permission_id) 
VALUES (
    gen_random_uuid(), 
    'a8c288b8-b882-41d0-b552-a40358f4f82f', 
    (SELECT id FROM permissions WHERE name = 'hr.approve_leave')
);
