INSERT INTO products (id, name, category_id, features) 
VALUES ($1, $2, (SELECT id FROM categories WHERE name = $3), $4);
