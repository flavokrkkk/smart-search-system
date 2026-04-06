package database

import (
	"context"
	"database/sql"
	_ "embed"
	"errors"
	"ir0n_chain/internal/client"

	"github.com/lib/pq"
	"github.com/sirupsen/logrus"
)

//go:embed queries/get_name_by_inn.sql
var getByNameINNQuery string

//go:embed queries/get_customer_story.sql
var getCustomerHistoryQuery string

//go:embed queries/create_search_history.sql
var createSearchHistoryQuery string

//go:embed queries/set_time_search_history_by_id.sql
var setTimeSearchHistoryByIDQuery string

//go:embed queries/get_products_name_by_ids.sql
var getProductsNameByIDsQuery string

var ErrINNNotFound = errors.New("inn not found")
var ErrNoProductsFound = errors.New("no products found for given ids")

// SearchManager - интерфейс для поисковых операций
type SearchManager interface {
	AddToHistory(ctx context.Context, Inn string, query string) (int, error)
	GetNameByINN(ctx context.Context, userINN string) (string, error)
	GetCustomerStory(ctx context.Context, userINN string) ([]string, error)
	SetEndTimeByID(ctx context.Context, id int) error
	GetProductsNameByIDs(ctx context.Context, search client.SearchOut) (client.SearchOut, error)
}

// SearchRepository - репозиторий для поисковых операций
type SearchRepository struct {
	db     *sql.DB
	logger *logrus.Logger
}

// NewSearchRepository - конструктор для SearchRepository
func NewSearchRepository(db *sql.DB, logger *logrus.Logger) *SearchRepository {
	return &SearchRepository{
		db:     db,
		logger: logger,
	}
}

// AddToHistory implements SearchManager.
func (s *SearchRepository) AddToHistory(ctx context.Context, Inn string, query string) (int, error) {
	var id int

	err := s.db.QueryRowContext(ctx, createSearchHistoryQuery, Inn, query).Scan(&id)
	if err != nil {
		s.logger.WithFields(logrus.Fields{
			"query": query,
			"error": err,
		}).Error("database error during add to history")
		return 0, err
	}

	s.logger.WithFields(logrus.Fields{
		"id":    id,
		"query": query,
	}).Info("search query added to history successfully")

	return id, nil
}

// SetEndTimeByID - устанавливает текущее время в end_at по id
func (s *SearchRepository) SetEndTimeByID(ctx context.Context, id int) error {
	result, err := s.db.ExecContext(ctx, setTimeSearchHistoryByIDQuery, id)
	if err != nil {
		s.logger.WithFields(logrus.Fields{
			"id":    id,
			"error": err,
		}).Error("database error during set end time")
		return err
	}

	rowsAffected, err := result.RowsAffected()
	if err != nil {
		s.logger.WithFields(logrus.Fields{
			"id":    id,
			"error": err,
		}).Error("error getting rows affected")
		return err
	}

	if rowsAffected == 0 {
		s.logger.WithFields(logrus.Fields{
			"id": id,
		}).Warn("no record found with given id")
		return sql.ErrNoRows
	}

	s.logger.WithFields(logrus.Fields{
		"id": id,
	}).Info("end_at updated successfully")

	return nil
}

// GetNameByINN - получение названия по INN
func (s *SearchRepository) GetNameByINN(ctx context.Context, userINN string) (string, error) {
	var name string

	err := s.db.QueryRowContext(ctx, getByNameINNQuery, userINN).Scan(&name)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			s.logger.WithFields(logrus.Fields{
				"inn":   userINN,
				"error": err,
			}).Warn("inn not found")
			return "", ErrINNNotFound
		}

		s.logger.WithFields(logrus.Fields{
			"inn":   userINN,
			"error": err,
		}).Error("database error during get name by inn")
		return "", err
	}

	s.logger.WithFields(logrus.Fields{
		"inn":  userINN,
		"name": name,
	}).Info("name retrieved successfully by inn")

	return name, nil
}

// GetCustomerStory - получение истории покупок клиента
func (s *SearchRepository) GetCustomerStory(ctx context.Context, userINN string) ([]string, error) {
	rows, err := s.db.QueryContext(ctx, getCustomerHistoryQuery, userINN)
	if err != nil {
		s.logger.WithFields(logrus.Fields{
			"inn":   userINN,
			"error": err,
		}).Error("database error during get customer story")
		return nil, err
	}
	defer rows.Close()

	var products []string
	for rows.Next() {
		var productName string
		if err := rows.Scan(&productName); err != nil {
			s.logger.WithFields(logrus.Fields{
				"inn":   userINN,
				"error": err,
			}).Error("error scanning product row")
			return nil, err
		}
		products = append(products, productName)
	}

	if err := rows.Err(); err != nil {
		s.logger.WithFields(logrus.Fields{
			"inn":   userINN,
			"error": err,
		}).Error("error iterating over product rows")
		return nil, err
	}

	if len(products) == 0 {
		s.logger.WithFields(logrus.Fields{
			"inn": userINN,
		}).Warn("no products found for customer")
		return []string{}, nil
	}

	s.logger.WithFields(logrus.Fields{
		"inn":      userINN,
		"products": products,
		"count":    len(products),
	}).Info("customer story retrieved successfully")

	return products, nil
}

// GetProductsNameByIDs - получение названий продуктов по массиву ID с сохранением порядка
func (s *SearchRepository) GetProductsNameByIDs(ctx context.Context, search client.SearchOut) (client.SearchOut, error) {
	// Если нет результатов, возвращаем исходный поиск
	if len(search.Results) == 0 {
		s.logger.Warn("no products to fetch names for")
		return search, nil
	}

	// Извлекаем все nm_id из результатов
	ids := make([]int, len(search.Results))
	for i, result := range search.Results {
		ids[i] = result.NmID
	}

	// Выполняем запрос к БД
	rows, err := s.db.QueryContext(ctx, getProductsNameByIDsQuery, pq.Array(ids))
	if err != nil {
		s.logger.WithFields(logrus.Fields{
			"ids":   ids,
			"error": err,
		}).Error("database error during get products name by ids")
		return client.SearchOut{}, err
	}
	defer rows.Close()

	// Собираем названия в порядке, соответствующем порядку ids
	names := make([]string, len(ids))
	nameIndex := 0
	for rows.Next() {
		var name string
		if err := rows.Scan(&name); err != nil {
			s.logger.WithFields(logrus.Fields{
				"error": err,
			}).Error("error scanning product name")
			return client.SearchOut{}, err
		}
		names[nameIndex] = name
		nameIndex++
	}

	if err := rows.Err(); err != nil {
		s.logger.WithFields(logrus.Fields{
			"error": err,
		}).Error("error iterating over product name rows")
		return client.SearchOut{}, err
	}

	// Проверяем, что получили все названия
	if nameIndex == 0 {
		s.logger.WithFields(logrus.Fields{
			"ids": ids,
		}).Warn("no products found for given ids")
		return client.SearchOut{}, ErrNoProductsFound
	}

	if nameIndex != len(ids) {
		s.logger.WithFields(logrus.Fields{
			"expected": len(ids),
			"got":      nameIndex,
			"ids":      ids,
		}).Warn("not all products found")
	}

	// Заполняем поле Name в результатах
	for i := range search.Results {
		if i < len(names) && names[i] != "" {
			search.Results[i].Name = names[i]
		}
	}

	s.logger.WithFields(logrus.Fields{
		"total_products": len(search.Results),
		"names_found":    nameIndex,
	}).Info("product names retrieved successfully")

	return search, nil
}
