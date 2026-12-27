package controllers

import (
	"errors"
	"net/http"
	"strings"

	"github.com/DahamiSathsarani/support-ticket-system/backend/models"
	"github.com/gin-gonic/gin"
	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"
)

func normaliseEmail(email string) string {
	return strings.ToLower(strings.TrimSpace(email))
}

// hashPassword answers the request itself when the password cannot be used.
func hashPassword(c *gin.Context, password string) (string, bool) {
	hash, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if errors.Is(err, bcrypt.ErrPasswordTooLong) {
		fail(c, http.StatusBadRequest, "Password is too long")
		return "", false
	}
	if err != nil {
		serverError(c, err)
		return "", false
	}
	return string(hash), true
}

func (ctl *Controller) Register(c *gin.Context) {
	var input struct {
		Name     string `json:"name" binding:"required,max=100"`
		Email    string `json:"email" binding:"required,email,max=255"`
		Password string `json:"password" binding:"required,min=8,max=72"`
	}
	if !bind(c, &input) {
		return
	}
	name := strings.TrimSpace(input.Name)
	if name == "" {
		fail(c, http.StatusBadRequest, "Name is required")
		return
	}
	hash, ok := hashPassword(c, input.Password)
	if !ok {
		return
	}

	user := models.User{Name: name, Email: normaliseEmail(input.Email), Password: hash, Role: models.RoleUser}
	if err := ctl.db.Create(&user).Error; errors.Is(err, gorm.ErrDuplicatedKey) {
		fail(c, http.StatusConflict, "An account with this email already exists")
		return
	} else if err != nil {
		serverError(c, err)
		return
	}
	c.JSON(http.StatusCreated, gin.H{"message": "Registered successfully"})
}

func (ctl *Controller) Login(c *gin.Context) {
	var input struct {
		Email    string `json:"email" binding:"required"`
		Password string `json:"password" binding:"required"`
	}
	if !bind(c, &input) {
		return
	}

	var user models.User
	err := ctl.db.Where("LOWER(email) = ?", normaliseEmail(input.Email)).First(&user).Error
	if err != nil && !errors.Is(err, gorm.ErrRecordNotFound) {
		serverError(c, err)
		return
	}
	if err != nil || bcrypt.CompareHashAndPassword([]byte(user.Password), []byte(input.Password)) != nil {
		fail(c, http.StatusUnauthorized, "The email or password is incorrect")
		return
	}

	token, err := ctl.tokens.Create(user.ID)
	if err != nil {
		serverError(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"token": token, "user": user})
}
