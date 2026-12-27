package models

import (
	"time"

	"gorm.io/gorm"
)

const (
	StatusOpen     = "open"
	StatusPending  = "pending"
	StatusResolved = "resolved"
	StatusRejected = "rejected"
)

// Ticket is a support request. AssignedTo is 0 while no agent is assigned.
type Ticket struct {
	ID          uint           `gorm:"primaryKey" json:"id"`
	CreatedAt   time.Time      `json:"created_at"`
	UpdatedAt   time.Time      `json:"updated_at"`
	DeletedAt   gorm.DeletedAt `gorm:"index" json:"-"`
	Title       string         `json:"title"`
	Description string         `json:"description"`
	Status      string         `gorm:"default:open;index" json:"status"`
	Priority    string         `gorm:"default:medium" json:"priority"`
	UserID      uint           `gorm:"index" json:"user_id"`
	AssignedTo  uint           `gorm:"index" json:"assigned_to"`

	User     *User     `gorm:"foreignKey:UserID" json:"user,omitempty"`
	Assignee *User     `gorm:"foreignKey:AssignedTo" json:"assignee,omitempty"`
	Comments []Comment `json:"comments,omitempty"`
}

// Comment is one reply in a ticket's conversation.
type Comment struct {
	ID        uint      `gorm:"primaryKey" json:"id"`
	CreatedAt time.Time `json:"created_at"`
	TicketID  uint      `gorm:"index" json:"ticket_id"`
	UserID    uint      `json:"user_id"`
	Body      string    `json:"body"`

	User *User `gorm:"foreignKey:UserID" json:"user,omitempty"`
}
