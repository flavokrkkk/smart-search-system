package client

import (
	"context"
)

type Recognizer interface {
	// MessageToRecognizer отправляет аудиоданные на распознавание и возвращает текст
	// Возвращает распознанный текст или ошибку в случае неудачи
	MessageToRecognizer(audioData []byte) (string, error)
}

type Searcher interface {
	Search(ctx context.Context, searchIn SearchIn) (SearchOut, error)
	Spellchecker(ctx context.Context, query string) (Spellcheck, error)
}
