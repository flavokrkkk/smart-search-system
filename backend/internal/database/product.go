package database

import (
	"context"
	"database/sql"
	_ "embed"
	"errors"

	"github.com/sirupsen/logrus"
)

//go:embed queries/create_products.sql
var addProductQuery string

//go:embed queries/is_products_exist.sql
var isProductsExistQuery string

var ErrProductAlreadyExists = errors.New("product with this id already exists")

type ProductManager interface {
	IsProductsExist(ctx context.Context) (bool, error)
	AddProducts(ctx context.Context, id int, name, category, features string) error
}

type ProductRepository struct {
	db     *sql.DB
	logger *logrus.Logger
}

func NewProductRepository(db *sql.DB, logger *logrus.Logger) *ProductRepository {
	return &ProductRepository{
		db:     db,
		logger: logger,
	}
}

func (pr *ProductRepository) AddProducts(ctx context.Context, id int, name, category, features string) error {
	_, err := pr.db.ExecContext(ctx, addProductQuery, id, name, category, features)
	if err != nil {
		// Проверка на нарушение уникальности id (PostgreSQL error code для unique violation)
		if errors.Is(err, sql.ErrNoRows) {
			pr.logger.WithFields(logrus.Fields{
				"id":       id,
				"name":     name,
				"category": category,
				"error":    err,
			}).Warn("adding product failed: product with this id already exists")
			return ErrProductAlreadyExists
		}

		pr.logger.WithFields(logrus.Fields{
			"id":       id,
			"name":     name,
			"category": category,
			"error":    err,
		}).Error("database error while adding product")
		return err
	}

	pr.logger.WithFields(logrus.Fields{
		"id":       id,
		"name":     name,
		"category": category,
	}).Info("product added successfully")

	return nil
}

func (pr *ProductRepository) IsProductsExist(ctx context.Context) (bool, error) {
	var totalRows int

	err := pr.db.QueryRowContext(ctx, isProductsExistQuery).Scan(&totalRows)
	if err != nil {
		pr.logger.WithFields(logrus.Fields{
			"error": err,
		}).Error("database error while checking products existence")
		return false, err
	}

	exists := totalRows > 0

	pr.logger.WithFields(logrus.Fields{
		"total_rows": totalRows,
		"exists":     exists,
	}).Debug("checked products existence")

	return exists, nil
}
