INSERT INTO search_history (inn_id, query)
VALUES ($1, $2)
RETURNING id;
