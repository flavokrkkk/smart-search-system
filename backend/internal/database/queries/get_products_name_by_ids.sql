SELECT p.name
FROM UNNEST($1::int[]) WITH ORDINALITY AS t(id, ord)
JOIN products p ON p.id = t.id
ORDER BY t.ord;
