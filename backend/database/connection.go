package database

import (
	"errors"
	"fmt"
	"strings"

	"github.com/DahamiSathsarani/support-ticket-system/backend/config"
	"github.com/DahamiSathsarani/support-ticket-system/backend/models"
	"golang.org/x/crypto/bcrypt"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

// Connect opens the database and brings the tables up to date.
func Connect(dsn string) (*gorm.DB, error) {
	db, err := gorm.Open(postgres.Open(dsn), &gorm.Config{
		Logger:                                   logger.Default.LogMode(logger.Error),
		TranslateError:                           true,
		DisableForeignKeyConstraintWhenMigrating: true, // assigned_to is 0 for unassigned tickets
	})
	if err != nil {
		return nil, fmt.Errorf("connect to database: %w", err)
	}
	if err := db.AutoMigrate(&models.User{}, &models.Ticket{}, &models.Comment{}); err != nil {
		return nil, fmt.Errorf("update tables: %w", err)
	}
	return db, nil
}

// EnsureAdmin creates the first admin from the settings when there is none.
func EnsureAdmin(db *gorm.DB, cfg *config.Config) error {
	if cfg.AdminEmail == "" || cfg.AdminPassword == "" {
		return nil
	}

	var admins int64
	if err := db.Model(&models.User{}).Where("role = ?", models.RoleAdmin).Count(&admins).Error; err != nil {
		return err
	}
	if admins > 0 {
		return nil
	}
	if len(cfg.AdminPassword) < 8 {
		return errors.New("ADMIN_PASSWORD must be at least 8 characters")
	}

	hash, err := bcrypt.GenerateFromPassword([]byte(cfg.AdminPassword), bcrypt.DefaultCost)
	if err != nil {
		return err
	}
	return db.Create(&models.User{
		Name:     cfg.AdminName,
		Email:    strings.ToLower(strings.TrimSpace(cfg.AdminEmail)),
		Password: string(hash),
		Role:     models.RoleAdmin,
	}).Error
}
