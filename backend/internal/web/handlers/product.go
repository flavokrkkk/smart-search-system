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

type Product struct {
	repo    database.ProductManager
	storage s3.FileManager
	logger  *logrus.Logger
}

func NewProduct(repo database.ProductManager, storage s3.FileManager, logger *logrus.Logger) *Product {
	return &Product{
		repo:    repo,
		storage: storage,
		logger:  logger,
	}
}

func (ph *Product) Handler(c *fiber.Ctx) error {
	start := time.Now()

	exist, err := ph.repo.IsProductsExist(c.Context())
	if err != nil {
		ph.logger.Errorf("Error checking products existence: %v", err)
		return c.SendString(fmt.Sprintf("status: %s, time: %v, error: %v\n", "err", time.Since(start), err))
	}
	if exist {
		ph.logger.Info("Products already exist in database")
		return c.SendString(fmt.Sprintf("status: %s, time: %v\n", "exist", time.Since(start)))
	}

	// Получаем файл из S3
	file, err := ph.storage.GetFile("private", "data.parquet")
	if err != nil {
		ph.logger.Errorf("Error getting file from S3: %v", err)
		return c.SendString(fmt.Sprintf("status: %s, time: %v, error: %v\n", "err", time.Since(start), err))
	}
	defer file.Close()

	// Читаем все продукты из parquet файла и добавляем в БД батчами
	if err := ph.readAndAddProducts(c.Context(), file); err != nil {
		ph.logger.Errorf("Error reading and adding products: %v", err)
		return c.SendString(fmt.Sprintf("status: %s, time: %v, error: %v\n", "err", time.Since(start), err))
	}

	ph.logger.Infof("Products successfully added, time taken: %v", time.Since(start))
	return c.SendString(fmt.Sprintf("status: %s, time: %v\n", "added", time.Since(start)))
}

// readAndAddProducts читает parquet файл и добавляет продукты в БД батчами по 1000 записей
func (ph *Product) readAndAddProducts(ctx context.Context, file s3.File) error {
	// Читаем весь файл в память
	ph.logger.Info("Reading parquet file into memory...")

	data, err := io.ReadAll(file)
	if err != nil {
		return fmt.Errorf("failed to read file content: %w", err)
	}

	ph.logger.Infof("File read successfully, size: %d bytes", len(data))

	// Создаем reader из байтового массива
	reader := bytes.NewReader(data)

	// Создаем parquet reader
	parquetReader := parquet.NewReader(reader)
	defer parquetReader.Close()

	// Получаем общее количество строк
	totalRows := parquetReader.NumRows()
	ph.logger.Infof("Total rows in file: %d", totalRows)

	// Читаем все строки и собираем их в батчи
	batchSize := 1000
	var products []ProductParquet
	processedCount := 0

	for {
		var product ProductParquet
		err := parquetReader.Read(&product)
		if err != nil {
			if err == io.EOF {
				// Добавляем последний батч, если есть остатки
				if len(products) > 0 {
					if err := ph.addProductsBatch(ctx, products); err != nil {
						return fmt.Errorf("failed to add last batch: %w", err)
					}
					processedCount += len(products)
					ph.logger.Infof("Added last batch: %d products (total processed: %d/%d)",
						len(products), processedCount, totalRows)
				}
				break
			}
			return fmt.Errorf("failed to read row: %w", err)
		}

		products = append(products, product)

		// Если набрали батч, добавляем в БД
		if len(products) >= batchSize {
			if err := ph.addProductsBatch(ctx, products); err != nil {
				return fmt.Errorf("failed to add batch: %w", err)
			}
			processedCount += len(products)
			ph.logger.Infof("Added batch: %d products (processed: %d/%d)",
				len(products), processedCount, totalRows)

			// Очищаем слайс для следующего батча
			products = products[:0]
		}
	}

	ph.logger.Infof("All products processed successfully. Total: %d", processedCount)
	return nil
}

// addProductsBatch добавляет батч продуктов в базу данных
func (ph *Product) addProductsBatch(ctx context.Context, products []ProductParquet) error {
	for _, product := range products {
		// Вызываем AddProducts для каждого продукта
		// Примечание: текущая сигнатура AddProducts принимает один продукт
		// Если нужно оптимизировать, можно изменить AddProducts на массовую вставку
		err := ph.repo.AddProducts(ctx, int(product.NmID), product.Name, product.Category, product.Features)
		if err != nil {
			return fmt.Errorf("failed to add product NmID=%d: %w", product.NmID, err)
		}
	}
	return nil
}

// ProductParquet структура для маппинга данных из parquet файла
type ProductParquet struct {
	NmID     int32  `parquet:"nm_id"`
	Name     string `parquet:"name"`
	Category string `parquet:"category"`
	Features string `parquet:"features"`
}
