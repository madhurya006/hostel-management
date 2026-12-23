# Hostel Management System

**A web-based application for simplifying hostel administration and student services.**

The Hostel Management System provides separate interfaces for students and administrators to manage common hostel operations.

Students can access their room and fee information, submit leave applications and raise complaints. Administrators can manage student registrations, room allotments, courses and student requests through a central dashboard.


## Features

### Student Portal

- Student dashboard with hostel-related information.
- View room allocation and stay details.
- Access food, fee and guardian information.
- Submit temporary leave applications.
- Raise complaints and enquiries.
- View request and activity history.
- Update profile information.

### Admin Portal

- Dashboard for hostel and student information.
- Register and manage student accounts.
- Allocate hostel rooms.
- Manage room availability and room details.
- Add, edit and delete courses.
- View student leave applications.
- View complaints and enquiries.
- Search, sort and paginate records.


## Architecture

```text
                 React Frontend
               (React + TypeScript)
                        |
                        | API Requests
                        v
                   PHP REST API
                        |
          +-------------+-------------+
          |             |             |
          v             v             v
     Authentication  Student       Admin
       & Sessions     Routes       Routes
          |             |             |
          +-------------+-------------+
                        |
                        v
                Server-side Validation
                        |
                        v
                 PDO Database Layer
                        |
                        v
                    MySQL 8
```

The production frontend build is served through the PHP application, allowing the frontend and API to operate from the same origin.

### Technology Stack

| Component | Technologies |
|---|---|
| Frontend | React 18, React Router 6, TypeScript |
| Build Tool | Vite 5 |
| Backend | PHP 8 REST API |
| Database | MySQL 8 |
| Database Connectivity | PDO |
| Local Development | XAMPP, Docker Compose |
| Automation | GitHub Actions |



## Getting Started

### Prerequisites

- PHP 8.1 or later
- MySQL 8
- Node.js 22.12 or later, and npm

Alternatively, Docker and Docker Compose can be used.

### Option 1: XAMPP

1. Start Apache and MySQL from the XAMPP Control Panel.
2. Create a database named `hostel_management`.
3. Import the database schema and seed files from the `database/` directory.
4. Copy `api/.env.example` to `api/.env` and set the database credentials.
5. Install and build the frontend.

```bash
cd client
npm install
npm run build
```

6. Start the PHP application:

```bash
php -S 127.0.0.1:8000 -t api/public api/public/index.php
```

Open:

```text
http://127.0.0.1:8000
```

**Required PHP extensions.** XAMPP already has these turned on. If you installed PHP on its own (for example the official Windows build from windows.php.net):

1. Find your `php.ini` with `php --ini`. If it says "Loaded Configuration File: (none)", copy `php.ini-production` to `php.ini` in your PHP folder and point `php --ini` at it again to confirm.
2. In `php.ini`, make sure `extension_dir` points to PHP's `ext` folder, for example `extension_dir = "ext"` (relative to the PHP folder) or the full path.
3. Make sure these two lines are present and not commented out:

```ini
extension=pdo_mysql
extension=mbstring
```

`pdo_mysql` is needed for the database and `mbstring` for Unicode-safe string functions. Both ship with PHP; the file just needs the lines enabled.

### Option 2: Docker

One command builds the React app, starts MySQL with the demo data and serves everything:

```bash
docker compose up --build
```

Open:

```text
http://localhost:8080
```

### Demo accounts

| Role | Sign in with | Password |
|---|---|---|
| Admin | `admin` | `Admin@123` |
| Student | `aarav@demo.test` | `Student@123` |

Change or remove these before anyone else can reach the app.

### Frontend Development

For frontend development with Vite:

```bash
cd client
npm run dev
```

The development server uses the configured API proxy to communicate with the PHP backend.

## Testing

The repository includes an API end-to-end test script.

```bash
bash api/tests/api_test.sh
```

It needs the app running on port 8000 with freshly loaded demo data.

GitHub Actions lints the PHP, runs the API tests against MySQL, builds the frontend, and starts the whole app with Docker Compose.



> **About the workflows under `.github/workflows/`:** they run on GitHub for the repository maintainer. If you cloned this repo for your own use, you can ignore them.

## Limitations

- The application currently focuses on student and administrator workflows.
- Room suggestions, approving or rejecting leave, and replying to complaints work in the API but have no buttons in the current interface.
- The application uses MySQL 8 and requires a configured database.
- Demo accounts and seeded credentials are intended for local testing only.
- Before a public deployment, configure production credentials, HTTPS and appropriate database access restrictions.

## Project Structure

```text
api/
    public/
        API entry point and frontend build
    src/
        Authentication, validation and API routes
    tests/
        API tests

client/
    src/
        React pages and components

database/
    Database schema and seed data

.github/workflows/
    CI/CD automation

docker-compose.yml
    Container configuration
```

Started as a PHP/MySQL college project in November 2023, based on a CodeAstro template. Rebuilt with React and a PHP REST API in 2026.