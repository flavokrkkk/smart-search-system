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

type History struct {
	repo    database.HistoryManager
	storage s3.FileManager
	logger  *logrus.Logger
}

func NewHistory(repo database.HistoryManager, storage s3.FileManager, logger *logrus.Logger) *History {
	return &History{
		repo:    repo,
		storage: storage,
		logger:  logger,
	}
}

func (h *History) Handler(c *fiber.Ctx) error {
	start := time.Now()

	// Получаем файл из S3
	file, err := h.storage.GetFile("private", "contracts.parquet")
	if err != nil {
		h.logger.Errorf("Error getting file from S3: %v", err)
		return c.SendString(fmt.Sprintf("status: %s, time: %v, error: %v\n", "err", time.Since(start), err))
	}
	defer file.Close()

	// Читаем все записи истории из parquet файла и добавляем в БД батчами
	if err := h.readAndAddHistory(c.Context(), file); err != nil {
		h.logger.Errorf("Error reading and adding history: %v", err)
		return c.SendString(fmt.Sprintf("status: %s, time: %v, error: %v\n", "err", time.Since(start), err))
	}

	h.logger.Infof("History records successfully added, time taken: %v", time.Since(start))
	return c.SendString(fmt.Sprintf("status: %s, time: %v\n", "added", time.Since(start)))
}

// readAndAddHistory читает parquet файл и добавляет записи истории в БД батчами по 1000 записей
func (h *History) readAndAddHistory(ctx context.Context, file s3.File) error {
	// Читаем весь файл в память
	h.logger.Info("Reading parquet file into memory...")

	data, err := io.ReadAll(file)
	if err != nil {
		return fmt.Errorf("failed to read file content: %w", err)
	}

	h.logger.Infof("File read successfully, size: %d bytes", len(data))

	// Создаем reader из байтового массива
	reader := bytes.NewReader(data)

	// Создаем parquet reader
	parquetReader := parquet.NewReader(reader)
	defer parquetReader.Close()

	// Получаем общее количество строк
	totalRows := parquetReader.NumRows()
	h.logger.Infof("Total rows in file: %d", totalRows)

	// Читаем все строки и собираем их в батчи
	batchSize := 1000
	var historyRecords []HistoryParquet
	processedCount := 0

	for {
		var record HistoryParquet
		err := parquetReader.Read(&record)
		if err != nil {
			if err == io.EOF {
				// Добавляем последний батч, если есть остатки
				if len(historyRecords) > 0 {
					if err := h.addHistoryBatch(ctx, historyRecords); err != nil {
						return fmt.Errorf("failed to add last batch: %w", err)
					}
					processedCount += len(historyRecords)
					h.logger.Infof("Added last batch: %d records (total processed: %d/%d)",
						len(historyRecords), processedCount, totalRows)
				}
				break
			}
			return fmt.Errorf("failed to read row: %w", err)
		}

		historyRecords = append(historyRecords, record)

		// Если набрали батч, добавляем в БД
		if len(historyRecords) >= batchSize {
			if err := h.addHistoryBatch(ctx, historyRecords); err != nil {
				return fmt.Errorf("failed to add batch: %w", err)
			}
			processedCount += len(historyRecords)
			h.logger.Infof("Added batch: %d records (processed: %d/%d)",
				len(historyRecords), processedCount, totalRows)

			// Очищаем слайс для следующего батча
			historyRecords = historyRecords[:0]
		}
	}

	h.logger.Infof("All history records processed successfully. Total: %d", processedCount)
	return nil
}

// addHistoryBatch добавляет батч записей истории в базу данных
func (h *History) addHistoryBatch(ctx context.Context, records []HistoryParquet) error {
	for _, record := range records {
		err := h.repo.AddHistory(ctx, record.Id, record.InnCustomer, record.InnProvider, record.NmID, record.Price, record.DateTime)
		if err != nil {
			return fmt.Errorf("failed to add history record for record.Id=%d customerINN=%s, providerINN=%s, nmID=%d, DateTime= %s: %w",
				record.Id, record.InnCustomer, record.InnProvider, record.NmID, record.DateTime, err)
		}
	}
	return nil
}

// HistoryParquet представляет структуру записи истории из parquet файла
type HistoryParquet struct {
	Id          int     `parquet:"contract_id"`
	InnCustomer string  `parquet:"inn_customer"`
	InnProvider string  `parquet:"inn_provider"`
	NmID        int     `parquet:"nm_id"`
	Price       float64 `parquet:"price"`
	DateTime    string  `parquet:"datetime"`
}
