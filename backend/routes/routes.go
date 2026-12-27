package routes

import (
	"net/http"
	"time"

	"github.com/DahamiSathsarani/support-ticket-system/backend/auth"
	"github.com/DahamiSathsarani/support-ticket-system/backend/controllers"
	"github.com/DahamiSathsarani/support-ticket-system/backend/middleware"
	"github.com/DahamiSathsarani/support-ticket-system/backend/models"
	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

// Setup builds the router. Tests use the same one as the app.
func Setup(db *gorm.DB, tokens *auth.Tokens, frontendURL string) (*gin.Engine, error) {
	router := gin.New()
	router.Use(gin.Logger(), gin.Recovery())
	if err := router.SetTrustedProxies(nil); err != nil {
		return nil, err
	}
	router.Use(cors.New(cors.Config{
		AllowOrigins: []string{frontendURL},
		AllowMethods: []string{"GET", "POST", "PUT", "DELETE", "OPTIONS"},
		AllowHeaders: []string{"Origin", "Content-Type", "Authorization"},
		MaxAge:       12 * time.Hour,
	}))

	ctl := controllers.New(db, tokens)
	signedIn := middleware.Authenticate(db, tokens)
	adminOnly := middleware.RequireRole(models.RoleAdmin)

	router.GET("/health", func(c *gin.Context) { c.JSON(http.StatusOK, gin.H{"status": "ok"}) })
	router.POST("/register", ctl.Register)
	router.POST("/login", ctl.Login)

	users := router.Group("/api/users", signedIn)
	users.GET("/get", ctl.GetUser)
	users.PUT("/update", ctl.UpdateProfile)
	users.PUT("/update-password", ctl.UpdatePassword)
	users.GET("/get-all", adminOnly, ctl.GetUsers)
	users.PUT("/role/:id", adminOnly, ctl.UpdateRole)

	tickets := router.Group("/api/tickets", signedIn)
	tickets.POST("/create", ctl.CreateTicket)
	tickets.GET("/get/:id", ctl.GetTicket)
	tickets.GET("/get-my", ctl.GetUserTickets)
	tickets.GET("/get-assigned", middleware.RequireRole(models.RoleAgent), ctl.GetAssignedTickets)
	tickets.GET("/get-all", adminOnly, ctl.GetAllTickets)
	tickets.GET("/get-tickets-stats", ctl.GetTicketStats)
	tickets.PUT("/update/:id", ctl.UpdateTicket)
	tickets.PUT("/status/:id", ctl.UpdateStatus)
	tickets.PUT("/assign/:id", adminOnly, ctl.AssignTicket)
	tickets.POST("/comment/:id", ctl.AddComment)
	tickets.DELETE("/delete/:id", ctl.DeleteTicket)

	return router, nil
}
