UPDATE search_history 
SET end_at = CURRENT_TIMESTAMP 
WHERE id = $1;
