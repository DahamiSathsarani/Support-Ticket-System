package config

import (
	"errors"
	"fmt"
	"os"

	"github.com/joho/godotenv"
)

// Config holds every setting the API reads from the environment.
type Config struct {
	Port          string
	FrontendURL   string
	JWTSecret     []byte
	DatabaseDSN   string
	AdminName     string
	AdminEmail    string
	AdminPassword string
}

const minSecretLength = 32

// Load reads .env when it exists, then checks the required settings.
func Load() (*Config, error) {
	if err := godotenv.Load(); err != nil && !errors.Is(err, os.ErrNotExist) {
		return nil, fmt.Errorf("read .env: %w", err)
	}

	cfg := &Config{
		Port:          getOr("PORT", "8080"),
		FrontendURL:   getOr("FRONTEND_URL", "http://localhost:3000"),
		JWTSecret:     []byte(os.Getenv("JWT_SECRET")),
		AdminName:     getOr("ADMIN_NAME", "Admin"),
		AdminEmail:    os.Getenv("ADMIN_EMAIL"),
		AdminPassword: os.Getenv("ADMIN_PASSWORD"),
		DatabaseDSN: fmt.Sprintf("host=%s user=%s password=%s dbname=%s port=%s sslmode=%s client_encoding=UTF8",
			getOr("DB_HOST", "localhost"),
			getOr("DB_USER", "postgres"),
			os.Getenv("DB_PASSWORD"),
			getOr("DB_NAME", "support_tickets"),
			getOr("DB_PORT", "5432"),
			getOr("DB_SSLMODE", "disable"),
		),
	}

	if len(cfg.JWTSecret) < minSecretLength {
		return nil, fmt.Errorf("JWT_SECRET must be at least %d characters", minSecretLength)
	}
	return cfg, nil
}

func getOr(key, fallback string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return fallback
}
