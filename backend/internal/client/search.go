package client

import (
	"bytes"
	"context"
	"encoding/json"
	"io"
	"net/http"
)

type SearchClient struct {
	applicationType string
	address         string
}

func NewSearchClient(applicationType string, address string) *SearchClient {
	return &SearchClient{
		applicationType: applicationType,
		address:         address,
	}
}

type SearchIn struct {
	Query         string   `json:"query"`
	TopK          int      `json:"top_k"`
	CustomerName  string   `json:"customer_name"`
	CustomerStory []string `json:"customer_story"`
}

func (sc *SearchClient) Search(ctx context.Context, searchIn SearchIn) (SearchOut, error) {
	var resultSearch SearchOut

	jsonData, err := json.Marshal(searchIn)
	if err != nil {
		return resultSearch, err
	}

	resp, err := http.Post(
		sc.address+"/basic_query",
		sc.applicationType,
		bytes.NewBuffer(jsonData),
	)
	if err != nil {
		return resultSearch, err
	}
	defer resp.Body.Close()

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return resultSearch, err
	}

	if err := json.Unmarshal(body, &resultSearch); err == nil {
		return resultSearch, err
	}

	return resultSearch, nil
}

type SearchOut struct {
	Status  string `json:"status"`
	Results []struct {
		NmID           int                      `json:"nm_id"`
		Score          float64                  `json:"score"`
		Name           string                   `json:"name"`
		ScoreBreakdown BasicQueryScoreBreakdown `json:"score_breakdown"`
	} `json:"results"`
	FixedQuery string `json:"fixed_query"`
}

type BasicQueryScoreBreakdown struct {
	DenseRetrievalScore           float64 `json:"dense_retrieval_score"`
	TfidfXDenseScore              float64 `json:"tfidf_x_dense_score"`
	CustomerNameSimilarityScore   float64 `json:"customer_name_similarity_score"`
	RecentBuysMeanSimilarityScore float64 `json:"recent_buys_mean_similarity_score"`
}

func (sc *SearchClient) Spellchecker(ctx context.Context, query string) (Spellcheck, error) {
	var resultSearch Spellcheck

	resultSearch.Query = query

	jsonData, err := json.Marshal(resultSearch)
	if err != nil {
		return resultSearch, err
	}
	resp, err := http.Post(
		sc.address+"/spellcheck_query",
		sc.applicationType,
		bytes.NewBuffer(jsonData),
	)
	if err != nil {
		return resultSearch, err
	}
	defer resp.Body.Close()

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return resultSearch, err
	}

	if err := json.Unmarshal(body, &resultSearch); err == nil {
		return resultSearch, err
	}

	return resultSearch, nil
}

type Spellcheck struct {
	Query string `json:"query"`
	Fixed bool   `json:"fixed"`
}
