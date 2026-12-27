# Support Ticket System

[![Tests](https://github.com/DahamiSathsarani/Support-Ticket-System/actions/workflows/tests.yml/badge.svg?branch=main)](https://github.com/DahamiSathsarani/Support-Ticket-System/actions/workflows/tests.yml)
![Go](https://img.shields.io/badge/Go-00ADD8?style=flat-square&logo=go&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)

A help desk web app with a Go API and a Next.js frontend. People raise tickets, admins assign them to agents, and everyone follows the conversation until the problem is solved.

![Admin dashboard with ticket counts by status and the latest tickets](docs/images/dashboard.jpg)

## Features

| Role | What they can do |
|---|---|
| **User** | Raise tickets with a priority, edit them while they are open, reply, delete, and follow the status |
| **Agent** | See the tickets assigned to them, reply, and move each one to pending, resolved or rejected |
| **Admin** | See every ticket, assign agents, change any status, and choose who is a user, agent or admin |

Everyone also gets:

- Search, filters by status and priority, and paging on every ticket list
- A dashboard with counts for their own tickets
- A profile page to change their name and password
- A layout that works on phones, tablets and desktops

## Screenshots

The names and tickets are sample data.

**A ticket and its conversation**

![Ticket page with the description, replies, status and assigned agent](docs/images/ticket.jpg)

**Every ticket, with search and filters**

![List of tickets with search, status, priority and agent filters](docs/images/all-tickets.jpg)

**Raise a ticket**

![Form for a new ticket](docs/images/create-ticket.jpg)

**On a phone**

<p>
  <img src="docs/images/phone-dashboard.jpg" width="240" alt="Dashboard on a phone">
  <img src="docs/images/phone-tickets.jpg" width="240" alt="Ticket list on a phone">
  <img src="docs/images/phone-menu.jpg" width="240" alt="Menu on a phone">
</p>

## Tech stack

| Part | Technology |
|---|---|
| Frontend | Next.js 15, React 19, TypeScript, Tailwind CSS 4, Headless UI |
| API | Go, Gin, GORM |
| Database | PostgreSQL |
| Sign-in | JSON Web Tokens, bcrypt password hashes |
| Tests | Go tests against a real PostgreSQL database, run by GitHub Actions |

## Run it

You need Go 1.24+, Node.js 20+ and PostgreSQL.

```bash
git clone https://github.com/DahamiSathsarani/Support-Ticket-System.git
cd Support-Ticket-System
```

### 1. API

Create an empty PostgreSQL database called `support_tickets`. Then copy the sample settings and fill them in:

```bash
cd backend
cp .env.example .env
go run .
```

| Setting | What it is |
|---|---|
| `JWT_SECRET` | A random value of at least 32 characters. The API does not start without it. |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_SSLMODE` | The PostgreSQL connection |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | The first admin, created when the API starts |
| `FRONTEND_URL` | The address the frontend runs on, for CORS |

The API runs at http://localhost:8080 and creates its tables when it starts.

### 2. Frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:3000. If the API is not at `http://localhost:8080`, copy `.env.example` to `.env.local` and change the address there.

Sign in with the admin from your `.env`, or create a new account. New accounts are users. An admin can make them agents on the **People** page.

### 3. Tests

The API tests need an empty database of their own, because they clear its tables:

```bash
cd backend
export TEST_DATABASE_URL="host=localhost user=postgres password=your-password dbname=tickets_test sslmode=disable"
go test ./...
```

In PowerShell, use `$env:TEST_DATABASE_URL = "..."` instead of `export`.

## API

Send the token from `/login` as `Authorization: Bearer <token>`.

| Method | Path | Access |
|---|---|---|
| POST | `/register`, `/login` | Everyone |
| GET | `/api/users/get` | Signed in |
| PUT | `/api/users/update`, `/api/users/update-password` | Signed in |
| GET | `/api/users/get-all` | Admin |
| PUT | `/api/users/role/:id` | Admin |
| POST | `/api/tickets/create` | Signed in |
| GET | `/api/tickets/get-my`, `/api/tickets/get-tickets-stats` | Signed in |
| GET | `/api/tickets/get-assigned` | Agent |
| GET | `/api/tickets/get-all` | Admin |
| GET | `/api/tickets/get/:id` | Owner, assigned agent or admin |
| POST | `/api/tickets/comment/:id` | Owner, assigned agent or admin |
| PUT | `/api/tickets/update/:id` | Owner while the ticket is open, or admin |
| PUT | `/api/tickets/status/:id` | Assigned agent or admin |
| PUT | `/api/tickets/assign/:id` | Admin |
| DELETE | `/api/tickets/delete/:id` | Owner or admin |

The ticket lists accept `status`, `priority`, `q`, `page` and `limit`.

## Author

**[Dahami Sathsarani](https://github.com/DahamiSathsarani)**
