package database

import (
	"context"
	"database/sql"
	_ "embed"
	"errors"
	"strings"

	"github.com/sirupsen/logrus"
)

//go:embed queries/create_history.sql
var addHistoryQuery string

var ErrHistoryInsertFailed = errors.New("failed to insert history record")

type HistoryManager interface {
	AddHistory(ctx context.Context, id int, customerINNId, providerINNId string, productId int, price float64, dateTime string) error
}

type HistoryRepository struct {
	db     *sql.DB
	logger *logrus.Logger
}

func NewHistoryRepository(db *sql.DB, logger *logrus.Logger) *HistoryRepository {
	return &HistoryRepository{
		db:     db,
		logger: logger,
	}
}

func (hr *HistoryRepository) AddHistory(ctx context.Context, id int, customerINNId, providerINNId string, productId int, price float64, dateTime string) error {
	_, err := hr.db.ExecContext(ctx, addHistoryQuery, id, customerINNId, providerINNId, productId, price, dateTime)
	if err != nil {
		// Проверка на duplicate key (уникальность inns_pkey)
		if strings.Contains(err.Error(), "duplicate key value violates unique constraint") {
			hr.logger.WithFields(logrus.Fields{
				"id":              id,
				"customer_inn_id": customerINNId,
				"provider_inn_id": providerINNId,
				"product_id":      productId,
				"price":           price,
				"datetime":        dateTime,
				"error":           err,
			}).Warn("duplicate inns_pkey constraint violation - skipping insert")
			return nil // Не возвращаем ошибку, просто логируем warning
		}

		if strings.Contains(err.Error(), "pq: insert or update on table \"history\" violates foreign key constraint \"history_product_id_fkey\"") {
			hr.logger.WithFields(logrus.Fields{
				"id":              id,
				"customer_inn_id": customerINNId,
				"provider_inn_id": providerINNId,
				"product_id":      productId,
				"price":           price,
				"datetime":        dateTime,
				"error":           err,
			}).Warn("violates foreign key constraint - skipping insert")
			return nil // Не возвращаем ошибку, просто логируем warning
		}

		// Проверка на возможные ошибки внешних ключей или другие ограничения
		if errors.Is(err, sql.ErrNoRows) {
			hr.logger.WithFields(logrus.Fields{
				"id":              id,
				"customer_inn_id": customerINNId,
				"provider_inn_id": providerINNId,
				"product_id":      productId,
				"price":           price,
				"datetime":        dateTime,
				"error":           err,
			}).Warn("adding history failed: database constraint violation")
			return ErrHistoryInsertFailed
		}

		hr.logger.WithFields(logrus.Fields{
			"id":              id,
			"customer_inn_id": customerINNId,
			"provider_inn_id": providerINNId,
			"product_id":      productId,
			"price":           price,
			"datetime":        dateTime,
			"error":           err,
		}).Error("database error while adding history record")
		return err
	}

	hr.logger.WithFields(logrus.Fields{
		"id":              id,
		"customer_inn_id": customerINNId,
		"provider_inn_id": providerINNId,
		"product_id":      productId,
		"price":           price,
		"datetime":        dateTime,
	}).Info("history record added successfully")

	return nil
}
