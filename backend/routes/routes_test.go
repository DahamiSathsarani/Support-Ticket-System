package routes

import (
	"bytes"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"testing"
	"time"

	"github.com/DahamiSathsarani/support-ticket-system/backend/auth"
	"github.com/DahamiSathsarani/support-ticket-system/backend/config"
	"github.com/DahamiSathsarani/support-ticket-system/backend/database"
	"github.com/DahamiSathsarani/support-ticket-system/backend/models"
	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
	"gorm.io/gorm"
)

const (
	testSecret   = "test-secret-that-is-long-enough-for-hs256"
	testPassword = "password123"
)

type app struct {
	t      *testing.T
	db     *gorm.DB
	router http.Handler
}

// newApp starts each test with empty tables. It needs TEST_DATABASE_URL to point
// at a database made only for tests, because everything in it is deleted.
func newApp(t *testing.T) *app {
	t.Helper()
	dsn := os.Getenv("TEST_DATABASE_URL")
	if dsn == "" {
		t.Skip("TEST_DATABASE_URL is not set")
	}
	gin.SetMode(gin.TestMode)
	db, err := database.Connect(dsn)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() {
		if conn, err := db.DB(); err == nil {
			conn.Close()
		}
	})
	if err := db.Exec("TRUNCATE users, tickets, comments RESTART IDENTITY").Error; err != nil {
		t.Fatal(err)
	}
	router, err := Setup(db, auth.NewTokens([]byte(testSecret)), "http://localhost:3000")
	if err != nil {
		t.Fatal(err)
	}
	return &app{t: t, db: db, router: router}
}

// call sends a request, checks the status and returns the decoded body.
func (a *app) call(status int, method, path, token string, body any) map[string]any {
	a.t.Helper()
	raw := a.raw(status, method, path, token, body)
	result := map[string]any{}
	if err := json.Unmarshal(raw, &result); err != nil {
		a.t.Fatalf("%s %s: not a JSON object: %s", method, path, raw)
	}
	return result
}

func (a *app) raw(status int, method, path, token string, body any) []byte {
	a.t.Helper()
	payload, _ := json.Marshal(body)
	req := httptest.NewRequest(method, path, bytes.NewReader(payload))
	if token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
	}
	res := httptest.NewRecorder()
	a.router.ServeHTTP(res, req)
	if res.Code != status {
		a.t.Fatalf("%s %s: got %d, want %d: %s", method, path, res.Code, status, res.Body)
	}
	return res.Body.Bytes()
}

func (a *app) signIn(email string) string {
	a.t.Helper()
	res := a.call(200, "POST", "/login", "", gin.H{"email": email, "password": testPassword})
	return res["token"].(string)
}

// account registers someone, gives them the role and returns their id and token.
func (a *app) account(name, role string) (uint, string) {
	a.t.Helper()
	email := name + "@example.com"
	a.call(201, "POST", "/register", "", gin.H{"name": name, "email": email, "password": testPassword})
	var user models.User
	a.db.Where("email = ?", email).First(&user)
	a.db.Model(&user).Update("role", role)
	return user.ID, a.signIn(email)
}

func (a *app) ticket(token, title string) uint {
	a.t.Helper()
	res := a.call(201, "POST", "/api/tickets/create", token, gin.H{"title": title, "description": "Details"})
	return uint(res["id"].(float64))
}

func (a *app) total(path, token string) int {
	a.t.Helper()
	return int(a.call(200, "GET", path, token, nil)["total"].(float64))
}

func TestRegisterAndLogin(t *testing.T) {
	a := newApp(t)
	valid := gin.H{"name": "Sam", "email": "Sam@Example.com", "password": testPassword, "role": "admin"}
	a.call(201, "POST", "/register", "", valid)
	a.call(409, "POST", "/register", "", gin.H{"name": "Sam", "email": "sam@example.com", "password": testPassword})

	for name, body := range map[string]gin.H{
		"no name":        {"email": "a@example.com", "password": testPassword},
		"blank name":     {"name": "  ", "email": "a@example.com", "password": testPassword},
		"bad email":      {"name": "A", "email": "nope", "password": testPassword},
		"short password": {"name": "A", "email": "a@example.com", "password": "short"},
	} {
		t.Run(name, func(t *testing.T) { a.call(400, "POST", "/register", "", body) })
	}

	a.call(401, "POST", "/login", "", gin.H{"email": "sam@example.com", "password": "wrong-password"})
	a.call(401, "POST", "/login", "", gin.H{"email": "nobody@example.com", "password": testPassword})

	res := a.call(200, "POST", "/login", "", gin.H{"email": " SAM@example.com ", "password": testPassword})
	user := res["user"].(map[string]any)
	if user["role"] != models.RoleUser {
		t.Errorf("a new account chose its own role: %v", user["role"])
	}
	if raw, _ := json.Marshal(res); strings.Contains(strings.ToLower(string(raw)), "$2a$") {
		t.Error("the response contains the password hash")
	}
}

func TestTokensAreChecked(t *testing.T) {
	a := newApp(t)
	id, token := a.account("sam", models.RoleUser)
	a.call(200, "GET", "/api/users/get", token, nil)
	a.call(401, "GET", "/api/users/get", "", nil)
	a.call(401, "GET", "/api/users/get", "not-a-token", nil)

	sign := func(method jwt.SigningMethod, key any, expires time.Time) string {
		claims := auth.Claims{UserID: id, RegisteredClaims: jwt.RegisteredClaims{ExpiresAt: jwt.NewNumericDate(expires)}}
		value, err := jwt.NewWithClaims(method, claims).SignedString(key)
		if err != nil {
			t.Fatal(err)
		}
		return value
	}
	later := time.Now().Add(time.Hour)
	a.call(401, "GET", "/api/users/get", sign(jwt.SigningMethodHS256, []byte(""), later), nil)
	a.call(401, "GET", "/api/users/get", sign(jwt.SigningMethodNone, jwt.UnsafeAllowNoneSignatureType, later), nil)
	a.call(401, "GET", "/api/users/get", sign(jwt.SigningMethodHS256, []byte(testSecret), time.Now().Add(-time.Hour)), nil)

	a.db.Delete(&models.User{}, id)
	a.call(401, "GET", "/api/users/get", token, nil)
}

func TestOwnerManagesTicket(t *testing.T) {
	a := newApp(t)
	_, sam := a.account("sam", models.RoleUser)
	_, kim := a.account("kim", models.RoleUser)

	// Fields that users must not control are ignored.
	res := a.call(201, "POST", "/api/tickets/create", sam, gin.H{
		"title": " Printer ", "description": "Paper jam", "status": "resolved", "assigned_to": 99, "user_id": 99,
	})
	if res["status"] != "open" || res["assigned_to"] != 0.0 || res["user_id"] != 1.0 || res["title"] != "Printer" || res["priority"] != "medium" {
		t.Fatalf("unexpected ticket: %v", res)
	}
	a.call(400, "POST", "/api/tickets/create", sam, gin.H{"title": " ", "description": "x"})
	a.call(400, "POST", "/api/tickets/create", sam, gin.H{"title": "x", "description": "x", "priority": "urgent"})

	res = a.call(200, "PUT", "/api/tickets/update/1", sam, gin.H{"title": "Printer 2", "description": "Fixed text", "priority": "high"})
	if res["title"] != "Printer 2" || res["priority"] != "high" || res["status"] != "open" {
		t.Fatalf("unexpected update: %v", res)
	}
	a.call(403, "PUT", "/api/tickets/status/1", sam, gin.H{"status": "resolved"})

	edit := gin.H{"title": "Mine now", "description": "x"}
	a.call(403, "GET", "/api/tickets/get/1", kim, nil)
	a.call(403, "PUT", "/api/tickets/update/1", kim, edit)
	a.call(403, "POST", "/api/tickets/comment/1", kim, gin.H{"body": "hi"})
	a.call(403, "DELETE", "/api/tickets/delete/1", kim, nil)

	a.db.Model(&models.Ticket{}).Where("id = 1").Update("status", "pending")
	a.call(409, "PUT", "/api/tickets/update/1", sam, edit)
	a.call(200, "DELETE", "/api/tickets/delete/1", sam, nil)
	a.call(404, "GET", "/api/tickets/get/1", sam, nil)
	a.call(400, "GET", "/api/tickets/get/abc", sam, nil)
}

func TestAssignmentAndStatus(t *testing.T) {
	a := newApp(t)
	userID, user := a.account("sam", models.RoleUser)
	agentID, agent := a.account("alex", models.RoleAgent)
	_, admin := a.account("admin", models.RoleAdmin)
	id := a.ticket(user, "Printer")
	assign, status := fmt.Sprintf("/api/tickets/assign/%d", id), fmt.Sprintf("/api/tickets/status/%d", id)

	if got := a.total("/api/tickets/get-assigned", agent); got != 0 {
		t.Fatalf("agent starts with %d tickets", got)
	}
	a.call(403, "GET", fmt.Sprintf("/api/tickets/get/%d", id), agent, nil)
	a.call(403, "PUT", status, agent, gin.H{"status": "pending"})
	a.call(403, "PUT", assign, user, gin.H{"assigned_to": agentID})
	a.call(400, "PUT", assign, admin, gin.H{"assigned_to": userID})
	a.call(400, "PUT", assign, admin, gin.H{})

	res := a.call(200, "PUT", assign, admin, gin.H{"assigned_to": agentID})
	if res["assignee"].(map[string]any)["name"] != "alex" || res["status"] != "open" {
		t.Fatalf("unexpected assignment: %v", res)
	}
	a.call(200, "PUT", status, agent, gin.H{"status": "pending"})
	a.call(400, "PUT", status, agent, gin.H{"status": "done"})
	a.call(201, "POST", fmt.Sprintf("/api/tickets/comment/%d", id), agent, gin.H{"body": "On it"})
	a.call(400, "POST", fmt.Sprintf("/api/tickets/comment/%d", id), agent, gin.H{"body": "  "})

	comments := a.call(200, "GET", fmt.Sprintf("/api/tickets/get/%d", id), user, nil)["comments"].([]any)
	if len(comments) != 1 || comments[0].(map[string]any)["user"].(map[string]any)["name"] != "alex" {
		t.Fatalf("unexpected comments: %v", comments)
	}

	// An admin editing the text must not clear the status.
	res = a.call(200, "PUT", fmt.Sprintf("/api/tickets/update/%d", id), admin, gin.H{"title": "Printer", "description": "x"})
	if res["status"] != "pending" {
		t.Errorf("status changed to %v", res["status"])
	}

	a.call(200, "PUT", assign, admin, gin.H{"assigned_to": 0})
	if got := a.total("/api/tickets/get-all?unassigned=true", admin); got != 1 {
		t.Errorf("unassigned tickets: %d", got)
	}
}

func TestFiltersAndStats(t *testing.T) {
	a := newApp(t)
	_, sam := a.account("sam", models.RoleUser)
	_, kim := a.account("kim", models.RoleUser)
	agentID, agent := a.account("alex", models.RoleAgent)
	_, admin := a.account("admin", models.RoleAdmin)
	for i := range 12 {
		a.ticket(sam, fmt.Sprintf("Printer %d", i))
	}
	last := a.ticket(kim, "100% broken")
	a.call(200, "PUT", fmt.Sprintf("/api/tickets/assign/%d", last), admin, gin.H{"assigned_to": agentID})
	a.call(200, "PUT", fmt.Sprintf("/api/tickets/status/%d", last), admin, gin.H{"status": "resolved"})

	for path, want := range map[string]int{
		"/api/tickets/get-all":                            13,
		"/api/tickets/get-all?q=PRINTER":                  12,
		"/api/tickets/get-all?q=%25":                      1,
		"/api/tickets/get-all?q=details&status=resolved":  1,
		"/api/tickets/get-all?priority=high":              0,
		"/api/tickets/get-all?unassigned=true&q=printer":  12,
		"/api/tickets/get-all?page=-4&limit=9999&q=print": 12,
	} {
		if got := a.total(path, admin); got != want {
			t.Errorf("%s: got %d, want %d", path, got, want)
		}
	}
	if got := a.total("/api/tickets/get-my?q=broken", sam); got != 0 {
		t.Errorf("sam can find another person's ticket")
	}
	page := a.call(200, "GET", "/api/tickets/get-my?page=2", sam, nil)["tickets"].([]any)
	if len(page) != 2 {
		t.Errorf("page 2 has %d tickets", len(page))
	}

	for name, check := range map[string]struct {
		token                 string
		total, open, resolved float64
	}{"user": {sam, 12, 12, 0}, "agent": {agent, 1, 0, 1}, "admin": {admin, 13, 12, 1}} {
		stats := a.call(200, "GET", "/api/tickets/get-tickets-stats", check.token, nil)
		if stats["total"] != check.total || stats["open"] != check.open || stats["resolved"] != check.resolved {
			t.Errorf("%s stats: %v", name, stats)
		}
	}

	// A closed ticket no longer waits for an agent.
	ticket := a.call(200, "GET", "/api/tickets/get-my?limit=1", sam, nil)["tickets"].([]any)[0].(map[string]any)
	a.call(200, "PUT", fmt.Sprintf("/api/tickets/status/%v", ticket["id"]), admin, map[string]any{"status": "rejected"})
	if stats := a.call(200, "GET", "/api/tickets/get-tickets-stats", admin, nil); stats["unassigned"] != 11.0 {
		t.Errorf("unassigned: %v", stats["unassigned"])
	}
}

func TestAccountsAndRoles(t *testing.T) {
	a := newApp(t)
	_, sam := a.account("sam", models.RoleUser)
	agentID, agent := a.account("alex", models.RoleAgent)
	adminID, admin := a.account("admin", models.RoleAdmin)

	if res := a.call(200, "PUT", "/api/users/update", sam, gin.H{"name": "Sam P"}); res["name"] != "Sam P" {
		t.Errorf("name: %v", res)
	}
	change := func(old, next string) gin.H { return gin.H{"old_password": old, "new_password": next} }
	a.call(400, "PUT", "/api/users/update-password", sam, change("wrong", "new-password"))
	a.call(400, "PUT", "/api/users/update-password", sam, change(testPassword, "short"))
	a.call(200, "PUT", "/api/users/update-password", sam, change(testPassword, "new-password"))
	a.call(401, "POST", "/login", "", gin.H{"email": "sam@example.com", "password": testPassword})
	a.call(200, "POST", "/login", "", gin.H{"email": "sam@example.com", "password": "new-password"})

	a.raw(403, "GET", "/api/users/get-all", sam, nil)
	a.call(403, "GET", "/api/tickets/get-all", agent, nil)
	a.call(403, "GET", "/api/tickets/get-assigned", sam, nil)
	if raw := string(a.raw(200, "GET", "/api/users/get-all?role=agent", admin, nil)); !strings.Contains(raw, "alex") || strings.Contains(raw, "sam@") {
		t.Errorf("agents: %s", raw)
	}
	a.call(400, "PUT", fmt.Sprintf("/api/users/role/%d", adminID), admin, gin.H{"role": "user"})
	a.call(400, "PUT", fmt.Sprintf("/api/users/role/%d", agentID), admin, gin.H{"role": "boss"})
	a.call(404, "PUT", "/api/users/role/999", admin, gin.H{"role": "agent"})

	// Someone who stops being an agent loses access at once, and open work returns to the queue.
	id := a.ticket(sam, "Printer")
	a.call(200, "PUT", fmt.Sprintf("/api/tickets/assign/%d", id), admin, gin.H{"assigned_to": agentID})
	a.call(200, "PUT", fmt.Sprintf("/api/users/role/%d", agentID), admin, gin.H{"role": "user"})
	a.call(403, "GET", "/api/tickets/get-assigned", agent, nil)
	if got := a.total("/api/tickets/get-all?unassigned=true", admin); got != 1 {
		t.Errorf("unassigned tickets: %d", got)
	}
}

func TestEnsureAdmin(t *testing.T) {
	a := newApp(t)
	cfg := &config.Config{AdminName: "Admin", AdminEmail: "Boss@example.com", AdminPassword: testPassword}
	for range 2 {
		if err := database.EnsureAdmin(a.db, cfg); err != nil {
			t.Fatal(err)
		}
	}
	var admins int64
	a.db.Model(&models.User{}).Where("role = ?", models.RoleAdmin).Count(&admins)
	if admins != 1 {
		t.Errorf("admins: %d", admins)
	}
	a.signIn("boss@example.com")
}
