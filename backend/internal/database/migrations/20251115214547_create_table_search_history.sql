-- +goose Up
-- +goose StatementBegin
ALTER TABLE history ADD COLUMN last_viewed TIMESTAMP;

CREATE TABLE IF NOT EXISTS search_history (
    id SERIAL PRIMARY KEY,
    inn_id VARCHAR(12) NOT NULL,
    query TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    end_at TIMESTAMP,
    FOREIGN KEY (inn_id) REFERENCES inns(inn_id) ON DELETE CASCADE
)
-- +goose StatementEnd

-- +goose Down
-- +goose StatementBegin
DROP TABLE IF EXISTS search_history;

ALTER TABLE history DROP COLUMN IF EXISTS last_viewed;
-- +goose StatementEnd
