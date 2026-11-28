BEGIN;

-- Every photographer role needs a profile row for public discovery and bookings.
-- Earlier role assignments could leave availability rows attached to a user but
-- no photographer_profiles row, causing the public booking route to return 404.
INSERT INTO photographer_profiles
  (user_id, title, bio, location, instagram_url, website_url, is_available, device, photography_genre)
SELECT u.id, NULL, NULL, NULL, NULL, NULL, TRUE, NULL, NULL
FROM users u
INNER JOIN user_roles ur ON ur.user_id = u.id
INNER JOIN roles r ON r.id = ur.role_id AND r.name = 'PHOTOGRAPHER'
WHERE NOT EXISTS (
  SELECT 1 FROM photographer_profiles pp WHERE pp.user_id = u.id
);

COMMIT;
