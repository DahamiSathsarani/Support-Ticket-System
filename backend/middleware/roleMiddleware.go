package middleware

import (
	"net/http"
	"slices"

	"github.com/gin-gonic/gin"
)

// RequireRole lets the request through only for the given roles.
func RequireRole(roles ...string) gin.HandlerFunc {
	return func(c *gin.Context) {
		if !slices.Contains(roles, CurrentUser(c).Role) {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": "You do not have access to this"})
			return
		}
		c.Next()
	}
}
