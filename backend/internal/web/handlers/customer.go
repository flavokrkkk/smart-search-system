package handlers

import (
	"bytes"
	"context"
	"fmt"
	"io"
	"ir0n_chain/internal/database"
	"ir0n_chain/internal/s3"
	"time"

	"github.com/gofiber/fiber/v2"
	"github.com/parquet-go/parquet-go"
	"github.com/sirupsen/logrus"
)

type Customer struct {
	repo    database.InnManager
	storage s3.FileManager
	logger  *logrus.Logger
}

func NewCustomer(repo database.InnManager, storage s3.FileManager, logger *logrus.Logger) *Customer {
	return &Customer{
		repo:    repo,
		storage: storage,
		logger:  logger,
	}
}

func (ch *Customer) Handler(c *fiber.Ctx) error {
	start := time.Now()

	// Получаем файл из S3
	file, err := ch.storage.GetFile("private", "clients_unique.parquet")
	if err != nil {
		ch.logger.Errorf("Error getting file from S3: %v", err)
		return c.SendString(fmt.Sprintf("status: %s, time: %v, error: %v\n", "err", time.Since(start), err))
	}
	defer file.Close()

	// Читаем все продукты из parquet файла и добавляем в БД батчами
	if err := ch.readAndAddCustomerINN(c.Context(), file); err != nil {
		ch.logger.Errorf("Error reading and adding products: %v", err)
		return c.SendString(fmt.Sprintf("status: %s, time: %v, error: %v\n", "err", time.Since(start), err))
	}

	ch.logger.Infof("Products successfully added, time taken: %v", time.Since(start))
	return c.SendString(fmt.Sprintf("status: %s, time: %v\n", "added", time.Since(start)))
}

// readAndAddProducts читает parquet файл и добавляет продукты в БД батчами по 1000 записей
func (ch *Customer) readAndAddCustomerINN(ctx context.Context, file s3.File) error {
	// Читаем весь файл в память
	ch.logger.Info("Reading parquet file into memory...")

	data, err := io.ReadAll(file)
	if err != nil {
		return fmt.Errorf("failed to read file content: %w", err)
	}

	ch.logger.Infof("File read successfully, size: %d bytes", len(data))

	// Создаем reader из байтового массива
	reader := bytes.NewReader(data)

	// Создаем parquet reader
	parquetReader := parquet.NewReader(reader)
	defer parquetReader.Close()

	// Получаем общее количество строк
	totalRows := parquetReader.NumRows()
	ch.logger.Infof("Total rows in file: %d", totalRows)

	// Читаем все строки и собираем их в батчи
	batchSize := 1000
	var customers []CustomerINNParquet
	processedCount := 0

	for {
		var customer CustomerINNParquet
		err := parquetReader.Read(&customer)
		if err != nil {
			if err == io.EOF {
				// Добавляем последний батч, если есть остатки
				if len(customers) > 0 {
					if err := ch.addCustomersBatch(ctx, customers); err != nil {
						return fmt.Errorf("failed to add last batch: %w", err)
					}
					processedCount += len(customers)
					ch.logger.Infof("Added last batch: %d products (total processed: %d/%d)",
						len(customers), processedCount, totalRows)
				}
				break
			}
			return fmt.Errorf("failed to read row: %w", err)
		}

		customers = append(customers, customer)

		// Если набрали батч, добавляем в БД
		if len(customers) >= batchSize {
			if err := ch.addCustomersBatch(ctx, customers); err != nil {
				return fmt.Errorf("failed to add batch: %w", err)
			}
			processedCount += len(customers)
			ch.logger.Infof("Added batch: %d products (processed: %d/%d)",
				len(customers), processedCount, totalRows)

			// Очищаем слайс для следующего батча
			customers = customers[:0]
		}
	}

	ch.logger.Infof("All products processed successfully. Total: %d", processedCount)
	return nil
}

// addCustomersBatch добавляет батч продуктов в базу данных
func (ch *Customer) addCustomersBatch(ctx context.Context, customers []CustomerINNParquet) error {
	for _, customer := range customers {
		err := ch.repo.AddInn(ctx, customer.Inn, customer.Name, customer.Region)
		if err != nil {
			return fmt.Errorf("failed to add product NmID=%d: %w", customer.Inn, err)
		}
	}
	return nil
}

type CustomerINNParquet struct {
	Inn    string `parquet:"inn_customer"`
	Name   string `parquet:"name_customer"`
	Region string `parquet:"region_customer"`
}
