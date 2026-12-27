package main

import (
	"log"

	"github.com/DahamiSathsarani/support-ticket-system/backend/auth"
	"github.com/DahamiSathsarani/support-ticket-system/backend/config"
	"github.com/DahamiSathsarani/support-ticket-system/backend/database"
	"github.com/DahamiSathsarani/support-ticket-system/backend/routes"
)

func main() {
	cfg, err := config.Load()
	if err != nil {
		log.Fatal(err)
	}
	db, err := database.Connect(cfg.DatabaseDSN)
	if err != nil {
		log.Fatal(err)
	}
	if err := database.EnsureAdmin(db, cfg); err != nil {
		log.Fatalf("create admin: %v", err)
	}
	router, err := routes.Setup(db, auth.NewTokens(cfg.JWTSecret), cfg.FrontendURL)
	if err != nil {
		log.Fatal(err)
	}

	log.Printf("API running at http://localhost:%s", cfg.Port)
	if err := router.Run(":" + cfg.Port); err != nil {
		log.Fatal(err)
	}
}
