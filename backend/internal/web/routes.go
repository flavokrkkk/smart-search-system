package web

import (
	"database/sql"
	"ir0n_chain/internal/client"
	"ir0n_chain/internal/database"
	"ir0n_chain/internal/s3"
	"ir0n_chain/internal/web/handlers"
	"ir0n_chain/internal/web/middlewares"

	"github.com/gofiber/fiber/v2"
	"github.com/minio/minio-go"
	"github.com/sirupsen/logrus"
)

func InitServiceRoutes(
	server *fiber.App,
	db *sql.DB,
	secretServie string,
	logger *logrus.Logger,
) {
}

func InitPublicRoutes(server *fiber.App,
	db *sql.DB, secretUser,
	frontOrigin string,
	modelAddress string,
	s3Client *minio.Client,
	logger *logrus.Logger,
) {
	server.Use(middlewares.Cors(frontOrigin))

	authRepo := database.NewAuthService(db, logger)
	auth := handlers.NewAuth(authRepo, secretUser, logger)
	server.Put("/auth", auth.Handler)

	regRepo := database.NewRegistrationService(db, logger)
	reg := handlers.NewReg(regRepo, secretUser, logger)
	server.Post("/reg", reg.Handler)

	searchClient := client.NewSearchClient("application/json", modelAddress)
	searchRepo := database.NewSearchRepository(db, logger)
	search := handlers.NewSearch(searchRepo, searchClient, logger)
	server.Post("/basic_query", search.Handler)

	// productRepo := database.NewProductRepository(db, logger)
	// fileStorege := s3.NewMinIOFileManager(s3Client)
	// product := handlers.NewProduct(productRepo, fileStorege, logger)
	// server.Get("/add_products", product.Handler)

	// innRepo := database.NewInnRepository(db, logger)
	// providers := handlers.NewProvider(innRepo, fileStorege, logger)
	// server.Get("/add_providers", providers.Handler)

	// customer := handlers.NewCustomer(innRepo, fileStorege, logger)
	// server.Get("/add_customers", customer.Handler)

	// historyRepo := database.NewHistoryRepository(db, logger)
	// history := handlers.NewHistory(historyRepo, fileStorege, logger)
	// server.Get("/add_history", history.Handler)
}

func InitJWTMiddleware(server *fiber.App, secret, frontOrigin string, logger *logrus.Logger) {
	userAuthentication := middlewares.NewUserAuthentication(secret, logger)
	server.Use(middlewares.Cors(frontOrigin), userAuthentication.Handler)
}

func InitPrivateRoutes(
	server *fiber.App,
	db *sql.DB,
	s3Client *minio.Client,
	recognizerWhisper *client.WhisperClient,
	isWhisperAlive *bool,
	integrationsUrl string,
	logger *logrus.Logger,
) {

	voiceStorage := s3.NewMinIOAudioFileManager(s3Client)
	voice := handlers.NewVoice(recognizerWhisper, voiceStorage, isWhisperAlive, logger)
	server.Post("/voice", voice.Handler)

	fileStorege := s3.NewMinIOFileManager(s3Client)
	proxy := handlers.NewFileProxy(fileStorege, logger)
	server.Get("/files/:file_name", proxy.HandlerFile)

	audioStorage := s3.NewMinIOAudioFileManager(s3Client)
	proxyAudio := handlers.NewAudioProxy(audioStorage, logger)
	server.Get("/voices/:file_name", proxyAudio.HandlerWebm)

	file := handlers.NewFile(fileStorege, logger)
	server.Post("/file", file.Handler)

}
