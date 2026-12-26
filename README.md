# Support Ticket System

A support ticket app with a Go API and a Next.js frontend. Users raise tickets, admins assign them, and agents see the ones assigned to them.

![Go](https://img.shields.io/badge/Go-00ADD8?style=flat-square&logo=go&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)

![List of support tickets with their status](docs/images/my-tickets.jpg)

## Features

- Register and sign in with JSON Web Tokens
- Create, update and delete tickets
- Dashboard with ticket counts by status
- Roles for users, agents and admins
- Admin API to list all tickets and assign them to agents

## Screenshots

The names and tickets are sample data.

**Dashboard**

![Dashboard with ticket counts by status](docs/images/dashboard.jpg)

**Create a ticket**

![Form for a new ticket](docs/images/create-ticket.jpg)

## Tech stack

| Part | Technology |
|---|---|
| Frontend | Next.js, React, TypeScript, Tailwind CSS |
| API | Go, Gin, GORM |
| Database | PostgreSQL |

## Run it

You need Go 1.24+, Node.js and PostgreSQL.

```bash
git clone https://github.com/DahamiSathsarani/Support-Ticket-System.git
```

### 1. API

Create an empty PostgreSQL database, then add `backend/.env`:

```env
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=your-password
DB_NAME=support_tickets
FRONTEND_URL=http://localhost:3000
```

Set `JWT_SECRET` in your terminal as well. The app reads it before it loads `.env`, so a value in the file has no effect:

```bash
cd Support-Ticket-System/backend
export JWT_SECRET="a-long-random-value"
go run main.go
```

In PowerShell, use `$env:JWT_SECRET = "a-long-random-value"` instead of `export`. The API runs at http://localhost:8080 and creates its tables when it starts.

### 2. Frontend

```bash
cd Support-Ticket-System/frontend
npm install
npm run dev
```

Open http://localhost:3000. New accounts are regular users. To get an admin or agent, change the `role` value in the `users` table.

## API

| Method | Path | Access |
|---|---|---|
| POST | `/register`, `/login` | Everyone |
| GET | `/api/users/get` | Signed in |
| PUT | `/api/users/update-password` | Signed in |
| POST | `/api/tickets/create` | Signed in |
| GET | `/api/tickets/get-my`, `/api/tickets/get-assigned`, `/api/tickets/get-tickets-stats` | Signed in |
| PUT | `/api/tickets/update/:id` | Owner or admin |
| DELETE | `/api/tickets/delete/:id` | Owner or admin |
| GET | `/api/tickets/get-all` | Admin |
| PUT | `/api/tickets/assign/:id` | Admin |

## Known limitations

- The web pages cover a user's own tickets. The Profile, Admin Panel and Assigned Tickets links don't have pages yet, so those tasks are only available through the API.
- `JWT_SECRET` must be set in the terminal, as described above. Without it, sign-in tokens are not secure.
- The frontend expects the API at `http://localhost:8080`. Change it in `frontend/src/lib/api.ts`.

## Author

**[Dahami Sathsarani](https://github.com/DahamiSathsarani)**
