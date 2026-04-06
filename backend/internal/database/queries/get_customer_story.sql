SELECT 
    p.name AS product_name
FROM history h
INNER JOIN products p ON h.product_id = p.id
INNER JOIN categories c ON p.category_id = c.id
INNER JOIN inns prov ON h.provider_inn_id = prov.inn_id
WHERE h.customer_inn_id = $1
ORDER BY h.datetime DESC
LIMIT 10;
