package controllers

import (
	"errors"
	"net/http"
	"strings"

	"github.com/DahamiSathsarani/support-ticket-system/backend/middleware"
	"github.com/DahamiSathsarani/support-ticket-system/backend/models"
	"github.com/gin-gonic/gin"
	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"
)

func (ctl *Controller) GetUser(c *gin.Context) {
	c.JSON(http.StatusOK, middleware.CurrentUser(c))
}

func (ctl *Controller) UpdateProfile(c *gin.Context) {
	var input struct {
		Name string `json:"name" binding:"required,max=100"`
	}
	if !bind(c, &input) {
		return
	}
	name := strings.TrimSpace(input.Name)
	if name == "" {
		fail(c, http.StatusBadRequest, "Name is required")
		return
	}

	user := middleware.CurrentUser(c)
	if err := ctl.db.Model(user).Update("name", name).Error; err != nil {
		serverError(c, err)
		return
	}
	c.JSON(http.StatusOK, user)
}

func (ctl *Controller) UpdatePassword(c *gin.Context) {
	var input struct {
		OldPassword string `json:"old_password" binding:"required"`
		NewPassword string `json:"new_password" binding:"required,min=8,max=72"`
	}
	if !bind(c, &input) {
		return
	}

	user := middleware.CurrentUser(c)
	if bcrypt.CompareHashAndPassword([]byte(user.Password), []byte(input.OldPassword)) != nil {
		// 400 rather than 401, because the session itself is still valid
		fail(c, http.StatusBadRequest, "Your current password is incorrect")
		return
	}
	hash, ok := hashPassword(c, input.NewPassword)
	if !ok {
		return
	}
	if err := ctl.db.Model(user).Update("password", hash).Error; err != nil {
		serverError(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Password updated successfully"})
}

func (ctl *Controller) GetUsers(c *gin.Context) {
	users := []models.User{}
	query := ctl.db.Order("name, id")
	if role := c.Query("role"); role != "" {
		query = query.Where("role = ?", role)
	}
	if err := query.Find(&users).Error; err != nil {
		serverError(c, err)
		return
	}
	c.JSON(http.StatusOK, users)
}

func (ctl *Controller) UpdateRole(c *gin.Context) {
	id, ok := idParam(c)
	if !ok {
		return
	}
	var input struct {
		Role string `json:"role" binding:"required,oneof=user agent admin"`
	}
	if !bind(c, &input) {
		return
	}
	// This also keeps at least one admin in the system.
	if id == middleware.CurrentUser(c).ID {
		fail(c, http.StatusBadRequest, "You cannot change your own role")
		return
	}

	var user models.User
	err := ctl.db.Transaction(func(tx *gorm.DB) error {
		if err := tx.First(&user, id).Error; err != nil {
			return err
		}
		if err := tx.Model(&user).Update("role", input.Role).Error; err != nil {
			return err
		}
		if input.Role == models.RoleAgent {
			return nil
		}
		// Unfinished tickets go back to the queue when someone stops being an agent.
		return tx.Model(&models.Ticket{}).
			Where("assigned_to = ? AND status IN ?", id, []string{models.StatusOpen, models.StatusPending}).
			Update("assigned_to", 0).Error
	})
	if errors.Is(err, gorm.ErrRecordNotFound) {
		fail(c, http.StatusNotFound, "User not found")
		return
	}
	if err != nil {
		serverError(c, err)
		return
	}
	c.JSON(http.StatusOK, user)
}
