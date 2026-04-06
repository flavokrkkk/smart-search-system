package handlers

import (
	"encoding/json"
	"ir0n_chain/internal/client"
	"ir0n_chain/internal/database"

	"github.com/gofiber/fiber/v2"
	"github.com/sirupsen/logrus"
)

type Search struct {
	repo   database.SearchManager
	client client.Searcher
	logger *logrus.Logger
}

func NewSearch(repo database.SearchManager, client client.Searcher, logger *logrus.Logger) *Search {
	return &Search{
		repo:   repo,
		client: client,
		logger: logger,
	}
}

func parseIDsV4(s string) ([]int, error) {
	var ids []int
	err := json.Unmarshal([]byte(s), &ids)
	if err != nil {
		return nil, err
	}
	return ids, nil
}

func (sh *Search) Handler(c *fiber.Ctx) error {

	userINN := c.Get("User-INN")

	notInterestedProductIDs := c.Get("Not-Interested")

	notInterestedIDs, err := parseIDsV4(notInterestedProductIDs)
	if err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error":   "Invalid JSON format not interested header",
			"details": err.Error(),
		})
	}

	var searchIn client.SearchIn
	if err = json.Unmarshal(c.Body(), &searchIn); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error":   "Invalid JSON format",
			"details": err.Error(),
		})
	}

	id, err := sh.repo.AddToHistory(c.Context(), userINN, searchIn.Query)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error":   "create search history in db",
			"details": err.Error(),
		})
	}
	defer func() {
		if err := sh.repo.SetEndTimeByID(c.Context(), id); err != nil {
			sh.logger.Error("Ошибка установики времени конца запроса: ", err)
		}
	}()

	name, err := sh.repo.GetNameByINN(c.Context(), userINN)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error":   "get name by inn in db",
			"details": err.Error(),
		})
	}

	searchIn.CustomerName = name

	customerStory, err := sh.repo.GetCustomerStory(c.Context(), userINN)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error":   "get customerStory in db",
			"details": err.Error(),
		})
	}

	searchIn.CustomerStory = customerStory

	spellCheck, err := sh.client.Spellchecker(c.Context(), searchIn.Query)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error":   "error in Spellchecker",
			"details": err.Error(),
		})
	}
	if spellCheck.Fixed {
		searchIn.Query = spellCheck.Query
	}

	searchByModel, err := sh.client.Search(c.Context(), searchIn)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error":   "model API error",
			"details": err.Error(),
		})
	}

	result, err := sh.repo.GetProductsNameByIDs(c.Context(), searchByModel)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error":   "Get Products Name By IDs error",
			"details": err.Error(),
		})
	}
	if spellCheck.Fixed {
		result.FixedQuery = spellCheck.Query
	}

	var cleanResults []struct {
		NmID           int                             `json:"nm_id"`
		Score          float64                         `json:"score"`
		Name           string                          `json:"name"`
		ScoreBreakdown client.BasicQueryScoreBreakdown `json:"score_breakdown"`
	}

	for _, res := range result.Results {
		notInterested := false
		for _, id := range notInterestedIDs {
			if id == res.NmID {
				notInterested = true
				break
			}
		}
		if !notInterested {
			cleanResults = append(cleanResults, res)
		}
	}

	result.Results = cleanResults

	return c.JSON(result)
}
