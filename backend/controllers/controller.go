package controllers

import (
	"errors"
	"fmt"
	"net/http"
	"strconv"
	"strings"

	"github.com/DahamiSathsarani/support-ticket-system/backend/auth"
	"github.com/gin-gonic/gin"
	"github.com/go-playground/validator/v10"
	"gorm.io/gorm"
)

// Controller holds what the request handlers share.
type Controller struct {
	db     *gorm.DB
	tokens *auth.Tokens
}

func New(db *gorm.DB, tokens *auth.Tokens) *Controller {
	return &Controller{db: db, tokens: tokens}
}

func fail(c *gin.Context, status int, message string) {
	c.JSON(status, gin.H{"error": message})
}

func serverError(c *gin.Context, err error) {
	_ = c.Error(err) // shown in the request log, not to the client
	fail(c, http.StatusInternalServerError, "Something went wrong. Please try again")
}

// bind reads the JSON body and answers with a readable message when it is not valid.
func bind(c *gin.Context, target any) bool {
	err := c.ShouldBindJSON(target)
	if err == nil {
		return true
	}

	var fields validator.ValidationErrors
	if errors.As(err, &fields) {
		fail(c, http.StatusBadRequest, validationMessage(fields[0]))
	} else {
		fail(c, http.StatusBadRequest, "The request is not valid")
	}
	return false
}

func validationMessage(field validator.FieldError) string {
	name := map[string]string{
		"OldPassword": "Current password",
		"NewPassword": "New password",
		"Body":        "Reply",
	}[field.Field()]
	if name == "" {
		name = field.Field()
	}

	switch field.Tag() {
	case "required":
		return name + " is required"
	case "email":
		return "Enter a valid email address"
	case "min":
		return fmt.Sprintf("%s must be at least %s characters", name, field.Param())
	case "max":
		return fmt.Sprintf("%s must be at most %s characters", name, field.Param())
	case "oneof":
		return fmt.Sprintf("%s must be one of: %s", name, strings.ReplaceAll(field.Param(), " ", ", "))
	default:
		return name + " is not valid"
	}
}

func idParam(c *gin.Context) (uint, bool) {
	id, err := strconv.ParseUint(c.Param("id"), 10, 32)
	if err != nil || id == 0 {
		fail(c, http.StatusBadRequest, "The id is not valid")
		return 0, false
	}
	return uint(id), true
}
