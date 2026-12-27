package middleware

import (
	"errors"
	"net/http"
	"strings"

	"github.com/DahamiSathsarani/support-ticket-system/backend/auth"
	"github.com/DahamiSathsarani/support-ticket-system/backend/models"
	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

const userKey = "user"

// Authenticate checks the token and loads the account behind it.
func Authenticate(db *gorm.DB, tokens *auth.Tokens) gin.HandlerFunc {
	return func(c *gin.Context) {
		value, found := strings.CutPrefix(c.GetHeader("Authorization"), "Bearer ")
		if !found || value == "" {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Please sign in"})
			return
		}

		userID, err := tokens.Parse(value)
		if err != nil {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Your session has expired. Please sign in again"})
			return
		}

		var user models.User
		if err := db.First(&user, userID).Error; errors.Is(err, gorm.ErrRecordNotFound) {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "This account no longer exists"})
			return
		} else if err != nil {
			c.AbortWithStatusJSON(http.StatusInternalServerError, gin.H{"error": "Could not load your account"})
			return
		}

		c.Set(userKey, &user)
		c.Next()
	}
}

// CurrentUser returns the signed-in account. Use it only behind Authenticate.
func CurrentUser(c *gin.Context) *models.User {
	return c.MustGet(userKey).(*models.User)
}
