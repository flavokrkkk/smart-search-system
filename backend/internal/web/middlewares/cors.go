package middlewares

import (
	"strings"

	"github.com/gofiber/fiber/v2"
	"github.com/gofiber/fiber/v2/middleware/cors"
)

func Cors(allowOrigins string) fiber.Handler {
	return cors.New(cors.Config{
		AllowOrigins: allowOrigins,
		AllowMethods: "GET,POST,PUT,DELETE,PATCH,OPTIONS",
		// Явный список: при непустом AllowHeaders Fiber не подставляет Access-Control-Request-Headers.
		// Фронт шлёт User-INN, Not-Interested и Authorization — их нужно разрешить в preflight.
		AllowHeaders: strings.Join([]string{
			fiber.HeaderOrigin,
			fiber.HeaderContentType,
			fiber.HeaderAccept,
			fiber.HeaderAuthorization,
			"User-INN",
			"Not-Interested",
		}, ","),
		AllowCredentials: true,
	})
}
