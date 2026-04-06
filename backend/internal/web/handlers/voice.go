package handlers

import (
	"fmt"
	"io"
	"ir0n_chain/internal/client"
	"ir0n_chain/internal/s3"

	"github.com/gofiber/fiber/v2"
	"github.com/google/uuid"
	"github.com/sirupsen/logrus"
)

type Voice struct {
	clientWhisper  client.Whisperer
	storage        s3.AudioFileManager
	isWipserEnable *bool
	logger         *logrus.Logger
}

func NewVoice(clientWhisper client.Whisperer, storage s3.AudioFileManager, isWipserEnable *bool, logger *logrus.Logger) *Voice {
	return &Voice{
		clientWhisper:  clientWhisper,
		storage:        storage,
		isWipserEnable: isWipserEnable,
		logger:         logger,
	}
}

func (vh *Voice) Handler(c *fiber.Ctx) error {
	uuid := c.Locals("uuid").(uuid.UUID)
	var err error

	file, err := c.FormFile("voice")
	if err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error": "Не удалось получить файл: " + err.Error(),
		})
	}

	if len(file.Filename) < 5 || file.Filename[len(file.Filename)-5:] != ".webm" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error": "Файл должен быть в формате .webm",
		})
	}

	uploadedFile, err := file.Open()
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": "Не удалось открыть файл: " + err.Error(),
		})
	}
	defer func() {
		if err := uploadedFile.Close(); err != nil {
			vh.logger.Error("Не удалось закрыть войс файл:", err)
		}
	}()

	fileBytes, err := io.ReadAll(uploadedFile)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": "Не удалось прочитать файл: " + err.Error(),
		})
	}

	url, err := vh.storage.Upload("voices", uuid.String(), fileBytes)
	if err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error":   "Error upload to S3",
			"details": err.Error(),
		})
	}

	jsonBytes := fmt.Sprintf("{\"voice_url\":\"%s\"}", url)

	var question string

	switch {
	case *vh.isWipserEnable:
		whisperOut, err := vh.clientWhisper.SendVoice([]byte(jsonBytes))
		if err != nil {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
				"error":   "Error send message",
				"details": err.Error(),
			})
		}
		question = whisperOut.Message

	default:
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error":   "Нет подключенных распознавателей голоса",
			"details": "no available recognizers",
		})
	}

	messageOut := voiceOut{
		Question: question,
		VoiceURL: url,
	}

	return c.JSON(messageOut)
}

type voiceOut struct {
	Question string `json:"question"`
	VoiceURL string `json:"voice_url"`
}
