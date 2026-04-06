package internal

import (
	"context"
	"database/sql"
	"ir0n_chain/internal/client"
	"ir0n_chain/internal/database"
	"ir0n_chain/internal/s3"
	"ir0n_chain/internal/settings"
	"ir0n_chain/internal/web"
	"time"

	"github.com/gofiber/fiber/v2"
	"github.com/minio/minio-go"
	"github.com/sirupsen/logrus"
)

type App struct {
	Config *settings.Settings
	Server *fiber.App
	DB     *sql.DB
	S3     *minio.Client
	logger *logrus.Logger
}

func InitApp(config *settings.Settings, logger *logrus.Logger) (*App, error) {
	ctx := context.Background()
	server := fiber.New(fiber.Config{
		// Устанавливаем лимит тела запроса до 101 МБ (для запаса)
		BodyLimit: 101 * 1024 * 1024,
	})

	var err error
	db, err := database.InitDBWithPing(ctx, config.PostgresURL, logger)
	if err != nil {
		return nil, err
	}
	logger.Info("Есть подключение к БД postgres! 🐘")

	s3client, err := s3.InitMinioClient(config.S3URL, config.S3Login, config.S3Password, false)
	if err != nil {
		return nil, err
	}
	logger.Info("Есть подключение к S3 MINIO! 🐦")

	err = client.Ping(config.Model)
	if err != nil {
		logger.Fatalf("Нет подключение к api модели %v", err)
	}
	logger.Info("Есть подключение к api модели! ⚙️")

	recognizerWhisper := client.NewWhisperClient("POST", config.Recognizer, "/att", logger)

	web.InitServiceRoutes(server, db, config.SecretSerice, logger)
	web.InitPublicRoutes(server, db, config.SecretUser, config.FrontOrigin, config.Model, s3client, logger)
	web.InitJWTMiddleware(server, config.SecretUser, config.FrontOrigin, logger)

	var isWisperServiceAlive *bool
	a := recognizerWhisper.Ping()
	isWisperServiceAlive = &a
	go func() {
		for {
			a = recognizerWhisper.Ping()
			isWisperServiceAlive = &a
			time.Sleep(4 * time.Second)
		}
	}()

	web.InitPrivateRoutes(
		server,
		db,
		s3client,
		recognizerWhisper,
		isWisperServiceAlive,
		config.Inteagrations,
		logger,
	)

	return newApp(config, server, db, s3client, logger), nil
}

func newApp(
	config *settings.Settings,
	server *fiber.App,
	db *sql.DB,
	s3 *minio.Client,
	logger *logrus.Logger,
) *App {
	return &App{
		Config: config,
		Server: server,
		DB:     db,
		S3:     s3,
		logger: logger,
	}
}

func (a *App) Start() error {
	return a.Server.Listen(a.Config.Port)
}

func (a *App) Stop() error {
	if a == nil {
		return nil
	}
	err := a.DB.Close()
	return err
}
