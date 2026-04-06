-- +goose Up
-- +goose StatementBegin

CREATE TABLE IF NOT EXISTS inns (
    inn_id VARCHAR(12) PRIMARY KEY,
    name TEXT NOT NULL,
    region VARCHAR(255) NOT NULL
);

CREATE TABLE IF NOT EXISTS history (
    id INTEGER,
    customer_inn_id VARCHAR(12) NOT NULL,
    provider_inn_id VARCHAR(12) NOT NULL,
    product_id INT NOT NULL,
    price FLOAT NOT NULL,
    datetime TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id, product_id),
    FOREIGN KEY (customer_inn_id) REFERENCES inns(inn_id) ON DELETE CASCADE,
    FOREIGN KEY (provider_inn_id) REFERENCES inns(inn_id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);
-- +goose StatementEnd

-- +goose Down
-- +goose StatementBegin
DROP TABLE IF EXISTS history;
DROP TABLE IF EXISTS inns;
-- +goose StatementEnd
