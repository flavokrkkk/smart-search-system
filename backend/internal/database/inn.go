package database

import (
	"context"
	"database/sql"
	_ "embed"
	"errors"
	"strings"

	"github.com/sirupsen/logrus"
)

//go:embed queries/create_inn.sql
var addInnQuery string

var ErrInnAlreadyExists = errors.New("inn with this id already exists")

type InnManager interface {
	AddInn(ctx context.Context, innId, name, region string) error
}

type InnRepository struct {
	db     *sql.DB
	logger *logrus.Logger
}

func NewInnRepository(db *sql.DB, logger *logrus.Logger) *InnRepository {
	return &InnRepository{
		db:     db,
		logger: logger,
	}
}

func (ir *InnRepository) AddInn(ctx context.Context, innId, name, region string) error {
	_, err := ir.db.ExecContext(ctx, addInnQuery, innId, name, region)
	if err != nil {
		// Проверка на duplicate key (уникальность inn_id)
		if strings.Contains(err.Error(), "duplicate key value violates unique constraint") {
			ir.logger.WithFields(logrus.Fields{
				"inn_id": innId,
				"name":   name,
				"region": region,
				"error":  err,
			}).Warn("duplicate inn constraint violation - skipping insert")
			return nil // Не возвращаем ошибку, просто логируем warning
		}

		// Проверка на нарушение уникальности inn_id (PostgreSQL error code для unique violation)
		if errors.Is(err, sql.ErrNoRows) {
			ir.logger.WithFields(logrus.Fields{
				"inn_id": innId,
				"name":   name,
				"region": region,
				"error":  err,
			}).Warn("adding inn failed: inn with this id already exists")
			return ErrInnAlreadyExists
		}

		ir.logger.WithFields(logrus.Fields{
			"inn_id": innId,
			"name":   name,
			"region": region,
			"error":  err,
		}).Error("database error while adding inn")
		return err
	}

	ir.logger.WithFields(logrus.Fields{
		"inn_id": innId,
		"name":   name,
		"region": region,
	}).Info("inn added successfully")

	return nil
}
