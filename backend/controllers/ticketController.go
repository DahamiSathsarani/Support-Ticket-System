package controllers

import (
	"errors"
	"net/http"
	"strconv"
	"strings"

	"github.com/DahamiSathsarani/support-ticket-system/backend/middleware"
	"github.com/DahamiSathsarani/support-ticket-system/backend/models"
	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

const (
	defaultPageSize = 10
	maxPageSize     = 100
)

type ticketInput struct {
	Title       string `json:"title" binding:"required,max=150"`
	Description string `json:"description" binding:"required,max=5000"`
	Priority    string `json:"priority" binding:"omitempty,oneof=low medium high"`
}

func (ctl *Controller) bindTicket(c *gin.Context) (ticketInput, bool) {
	var input ticketInput
	if !bind(c, &input) {
		return input, false
	}
	input.Title = strings.TrimSpace(input.Title)
	input.Description = strings.TrimSpace(input.Description)
	if input.Title == "" || input.Description == "" {
		fail(c, http.StatusBadRequest, "Title and description are required")
		return input, false
	}
	return input, true
}

// findTicket loads the ticket in the URL with the people involved.
func (ctl *Controller) findTicket(c *gin.Context) (*models.Ticket, bool) {
	id, ok := idParam(c)
	if !ok {
		return nil, false
	}
	var ticket models.Ticket
	err := ctl.db.Preload("User").Preload("Assignee").First(&ticket, id).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		fail(c, http.StatusNotFound, "Ticket not found")
		return nil, false
	}
	if err != nil {
		serverError(c, err)
		return nil, false
	}
	return &ticket, true
}

func isAssignedAgent(user *models.User, ticket *models.Ticket) bool {
	return user.Role == models.RoleAgent && ticket.AssignedTo == user.ID
}

func canView(user *models.User, ticket *models.Ticket) bool {
	return user.Role == models.RoleAdmin || ticket.UserID == user.ID || isAssignedAgent(user, ticket)
}

func (ctl *Controller) CreateTicket(c *gin.Context) {
	input, ok := ctl.bindTicket(c)
	if !ok {
		return
	}
	if input.Priority == "" {
		input.Priority = "medium"
	}
	user := middleware.CurrentUser(c)
	ticket := models.Ticket{
		Title:       input.Title,
		Description: input.Description,
		Priority:    input.Priority,
		Status:      models.StatusOpen,
		UserID:      user.ID,
	}
	if err := ctl.db.Create(&ticket).Error; err != nil {
		serverError(c, err)
		return
	}
	ticket.User = user
	c.JSON(http.StatusCreated, ticket)
}

func (ctl *Controller) GetUserTickets(c *gin.Context) {
	ctl.listTickets(c, ctl.db.Where("user_id = ?", middleware.CurrentUser(c).ID))
}

func (ctl *Controller) GetAssignedTickets(c *gin.Context) {
	ctl.listTickets(c, ctl.db.Where("assigned_to = ?", middleware.CurrentUser(c).ID))
}

func (ctl *Controller) GetAllTickets(c *gin.Context) {
	query := ctl.db
	if c.Query("unassigned") == "true" {
		query = query.Where("assigned_to = 0 OR assigned_to IS NULL")
	}
	ctl.listTickets(c, query)
}

// listTickets applies the search, filters and paging that every list shares.
func (ctl *Controller) listTickets(c *gin.Context, query *gorm.DB) {
	query = query.Model(&models.Ticket{})
	if status := c.Query("status"); status != "" {
		query = query.Where("status = ?", status)
	}
	if priority := c.Query("priority"); priority != "" {
		query = query.Where("priority = ?", priority)
	}
	if search := strings.TrimSpace(c.Query("q")); search != "" {
		pattern := "%" + strings.NewReplacer(`\`, `\\`, `%`, `\%`, `_`, `\_`).Replace(search) + "%"
		query = query.Where("title ILIKE ? OR description ILIKE ?", pattern, pattern)
	}

	page, _ := strconv.Atoi(c.Query("page"))
	page = min(max(page, 1), 1_000_000)
	limit, _ := strconv.Atoi(c.Query("limit"))
	if limit < 1 || limit > maxPageSize {
		limit = defaultPageSize
	}

	query = query.Session(&gorm.Session{})
	var total int64
	if err := query.Count(&total).Error; err != nil {
		serverError(c, err)
		return
	}
	tickets := []models.Ticket{}
	err := query.Preload("User").Preload("Assignee").
		Order("created_at DESC, id DESC").Offset((page - 1) * limit).Limit(limit).Find(&tickets).Error
	if err != nil {
		serverError(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"tickets": tickets, "total": total, "page": page, "limit": limit})
}

func (ctl *Controller) GetTicket(c *gin.Context) {
	ticket, ok := ctl.findTicket(c)
	if !ok {
		return
	}
	if !canView(middleware.CurrentUser(c), ticket) {
		fail(c, http.StatusForbidden, "You do not have access to this ticket")
		return
	}
	err := ctl.db.Preload("User").Where("ticket_id = ?", ticket.ID).Order("created_at, id").Find(&ticket.Comments).Error
	if err != nil {
		serverError(c, err)
		return
	}
	c.JSON(http.StatusOK, ticket)
}

func (ctl *Controller) UpdateTicket(c *gin.Context) {
	ticket, ok := ctl.findTicket(c)
	if !ok {
		return
	}
	user := middleware.CurrentUser(c)
	if ticket.UserID != user.ID && user.Role != models.RoleAdmin {
		fail(c, http.StatusForbidden, "You cannot edit this ticket")
		return
	}
	if user.Role != models.RoleAdmin && ticket.Status != models.StatusOpen {
		fail(c, http.StatusConflict, "Only open tickets can be edited. Add a reply instead")
		return
	}
	input, ok := ctl.bindTicket(c)
	if !ok {
		return
	}

	changes := map[string]any{"title": input.Title, "description": input.Description}
	if input.Priority != "" {
		changes["priority"] = input.Priority
	}
	ctl.saveTicket(c, ticket, changes)
}

func (ctl *Controller) UpdateStatus(c *gin.Context) {
	ticket, ok := ctl.findTicket(c)
	if !ok {
		return
	}
	user := middleware.CurrentUser(c)
	if user.Role != models.RoleAdmin && !isAssignedAgent(user, ticket) {
		fail(c, http.StatusForbidden, "Only the assigned agent or an admin can change the status")
		return
	}
	var input struct {
		Status string `json:"status" binding:"required,oneof=open pending resolved rejected"`
	}
	if !bind(c, &input) {
		return
	}
	ctl.saveTicket(c, ticket, map[string]any{"status": input.Status})
}

func (ctl *Controller) saveTicket(c *gin.Context, ticket *models.Ticket, changes map[string]any) {
	if err := ctl.db.Model(ticket).Omit("User", "Assignee").Updates(changes).Error; err != nil {
		serverError(c, err)
		return
	}
	c.JSON(http.StatusOK, ticket)
}

func (ctl *Controller) DeleteTicket(c *gin.Context) {
	ticket, ok := ctl.findTicket(c)
	if !ok {
		return
	}
	user := middleware.CurrentUser(c)
	if ticket.UserID != user.ID && user.Role != models.RoleAdmin {
		fail(c, http.StatusForbidden, "You cannot delete this ticket")
		return
	}
	if err := ctl.db.Delete(&models.Ticket{}, ticket.ID).Error; err != nil {
		serverError(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Ticket deleted"})
}

func (ctl *Controller) AssignTicket(c *gin.Context) {
	ticket, ok := ctl.findTicket(c)
	if !ok {
		return
	}
	// 0 removes the current agent
	var input struct {
		AssignedTo *uint `json:"assigned_to" binding:"required"`
	}
	if !bind(c, &input) {
		return
	}

	var agent *models.User
	if *input.AssignedTo != 0 {
		agent = &models.User{}
		err := ctl.db.Where("role = ?", models.RoleAgent).First(agent, *input.AssignedTo).Error
		if errors.Is(err, gorm.ErrRecordNotFound) {
			fail(c, http.StatusBadRequest, "Tickets can only be assigned to an agent")
			return
		}
		if err != nil {
			serverError(c, err)
			return
		}
	}
	ticket.Assignee = agent
	ctl.saveTicket(c, ticket, map[string]any{"assigned_to": *input.AssignedTo})
}

func (ctl *Controller) AddComment(c *gin.Context) {
	ticket, ok := ctl.findTicket(c)
	if !ok {
		return
	}
	user := middleware.CurrentUser(c)
	if !canView(user, ticket) {
		fail(c, http.StatusForbidden, "You do not have access to this ticket")
		return
	}
	var input struct {
		Body string `json:"body" binding:"required,max=5000"`
	}
	if !bind(c, &input) {
		return
	}
	body := strings.TrimSpace(input.Body)
	if body == "" {
		fail(c, http.StatusBadRequest, "Reply is required")
		return
	}

	comment := models.Comment{TicketID: ticket.ID, UserID: user.ID, Body: body}
	if err := ctl.db.Create(&comment).Error; err != nil {
		serverError(c, err)
		return
	}
	comment.User = user
	c.JSON(http.StatusCreated, comment)
}

// GetTicketStats counts the tickets that matter to each role: their own for
// users, assigned ones for agents and everything for admins.
func (ctl *Controller) GetTicketStats(c *gin.Context) {
	user := middleware.CurrentUser(c)
	query := ctl.db.Model(&models.Ticket{})
	switch user.Role {
	case models.RoleAdmin:
	case models.RoleAgent:
		query = query.Where("assigned_to = ?", user.ID)
	default:
		query = query.Where("user_id = ?", user.ID)
	}

	var stats struct {
		Total      int64 `json:"total"`
		Open       int64 `json:"open"`
		Pending    int64 `json:"pending"`
		Resolved   int64 `json:"resolved"`
		Rejected   int64 `json:"rejected"`
		Unassigned int64 `json:"unassigned"`
	}
	err := query.Select(`COUNT(*) AS total,
		COUNT(*) FILTER (WHERE status = 'open') AS open,
		COUNT(*) FILTER (WHERE status = 'pending') AS pending,
		COUNT(*) FILTER (WHERE status = 'resolved') AS resolved,
		COUNT(*) FILTER (WHERE status = 'rejected') AS rejected,
		COUNT(*) FILTER (WHERE COALESCE(assigned_to, 0) = 0 AND status IN ('open', 'pending')) AS unassigned`).Scan(&stats).Error
	if err != nil {
		serverError(c, err)
		return
	}
	c.JSON(http.StatusOK, stats)
}
