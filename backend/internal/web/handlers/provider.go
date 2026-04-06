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

type Provider struct {
	repo    database.InnManager
	storage s3.FileManager
	logger  *logrus.Logger
}

func NewProvider(repo database.InnManager, storage s3.FileManager, logger *logrus.Logger) *Provider {
	return &Provider{
		repo:    repo,
		storage: storage,
		logger:  logger,
	}
}

func (ih *Provider) Handler(c *fiber.Ctx) error {
	start := time.Now()

	// Получаем файл из S3
	file, err := ih.storage.GetFile("private", "providers_unique.parquet")
	if err != nil {
		ih.logger.Errorf("Error getting file from S3: %v", err)
		return c.SendString(fmt.Sprintf("status: %s, time: %v, error: %v\n", "err", time.Since(start), err))
	}
	defer file.Close()

	// Читаем все продукты из parquet файла и добавляем в БД батчами
	if err := ih.readAndAddProviderINN(c.Context(), file); err != nil {
		ih.logger.Errorf("Error reading and adding products: %v", err)
		return c.SendString(fmt.Sprintf("status: %s, time: %v, error: %v\n", "err", time.Since(start), err))
	}

	ih.logger.Infof("Products successfully added, time taken: %v", time.Since(start))
	return c.SendString(fmt.Sprintf("status: %s, time: %v\n", "added", time.Since(start)))
}

// readAndAddProducts читает parquet файл и добавляет продукты в БД батчами по 1000 записей
func (ih *Provider) readAndAddProviderINN(ctx context.Context, file s3.File) error {
	// Читаем весь файл в память
	ih.logger.Info("Reading parquet file into memory...")

	data, err := io.ReadAll(file)
	if err != nil {
		return fmt.Errorf("failed to read file content: %w", err)
	}

	ih.logger.Infof("File read successfully, size: %d bytes", len(data))

	// Создаем reader из байтового массива
	reader := bytes.NewReader(data)

	// Создаем parquet reader
	parquetReader := parquet.NewReader(reader)
	defer parquetReader.Close()

	// Получаем общее количество строк
	totalRows := parquetReader.NumRows()
	ih.logger.Infof("Total rows in file: %d", totalRows)

	// Читаем все строки и собираем их в батчи
	batchSize := 1000
	var providers []ProviderINNParquet
	processedCount := 0

	for {
		var provider ProviderINNParquet
		err := parquetReader.Read(&provider)
		if err != nil {
			if err == io.EOF {
				// Добавляем последний батч, если есть остатки
				if len(providers) > 0 {
					if err := ih.addProvidersBatch(ctx, providers); err != nil {
						return fmt.Errorf("failed to add last batch: %w", err)
					}
					processedCount += len(providers)
					ih.logger.Infof("Added last batch: %d products (total processed: %d/%d)",
						len(providers), processedCount, totalRows)
				}
				break
			}
			return fmt.Errorf("failed to read row: %w", err)
		}

		providers = append(providers, provider)

		// Если набрали батч, добавляем в БД
		if len(providers) >= batchSize {
			if err := ih.addProvidersBatch(ctx, providers); err != nil {
				return fmt.Errorf("failed to add batch: %w", err)
			}
			processedCount += len(providers)
			ih.logger.Infof("Added batch: %d products (processed: %d/%d)",
				len(providers), processedCount, totalRows)

			// Очищаем слайс для следующего батча
			providers = providers[:0]
		}
	}

	ih.logger.Infof("All products processed successfully. Total: %d", processedCount)
	return nil
}

// addProvidersBatch добавляет батч продуктов в базу данных
func (ih *Provider) addProvidersBatch(ctx context.Context, providers []ProviderINNParquet) error {
	for _, provider := range providers {
		err := ih.repo.AddInn(ctx, provider.Inn, provider.Name, provider.Region)
		if err != nil {
			return fmt.Errorf("failed to add product NmID=%d: %w", provider.Inn, err)
		}
	}
	return nil
}

type ProviderINNParquet struct {
	Inn    string `parquet:"inn_provider"`
	Name   string `parquet:"name_provider"`
	Region string `parquet:"region_provider"`
}
