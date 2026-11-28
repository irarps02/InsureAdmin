# InsureAdmin

Insurance Policy and Claims Administration System

An internal web application for insurance operations teams to maintain **customers, insurance products,
policies, claims and claim-document metadata**. It replaces spreadsheet-based tracking of policy validity,
claim status and outstanding documentation.

| Layer | Technology |
|-------|-----------|
| Frontend | Angular 22 (standalone components, signals, Router, Reactive Forms, HttpClient), Bootstrap 5, Bootstrap Icons |
| Backend | Spring Boot 3.5 (Java 17), Spring Web, Spring Data JPA (Hibernate), Bean Validation |
| Database | MySQL 8 (InnoDB) |
| Tools | Maven, npm, Postman, MySQL Workbench, VS Code, Git/GitHub |
| Cloud (free) | Vercel (frontend), Render (API, Docker), TiDB Cloud Starter (MySQL-compatible database) |

> Academic project: demonstrates the policy and claim lifecycle with validation of policy dates and claim
> references. Out of scope: underwriting automation, premium payment, legal decisions, file storage and security.

---

## Contents

1. [Features](#1-features)
2. [Project structure](#2-project-structure)
3. [Prerequisites](#3-prerequisites)
4. [Quick start (one-step setup)](#4-quick-start-one-step-setup)
5. [Manual setup, step by step](#5-manual-setup-step-by-step)
6. [Configuration](#6-configuration)
7. [Testing with Postman](#7-testing-with-postman)
8. [Deploying for free (TiDB + Render + Vercel)](#8-deploying-for-free-tidb--render--vercel)
9. [Troubleshooting](#9-troubleshooting)
10. [Submission checklist mapping](#10-submission-checklist-mapping)

Other documents: [User guide](USER_GUIDE.md) · [API summary](docs/API.md) · [ER diagram](docs/ER-diagram.md) ·
[Test cases](docs/TESTING.md) · [SQL schema](database/schema.sql) · [Sample data](database/sample-data.sql)

---

## 1. Features

- **Operations dashboard**: customers, active products, active policies, open claims and pending documents;
  claims grouped by status; policies by status; policies expiring in 30 days; recent claims.
- **Customer and product master**: list, search, add, edit, details, delete (blocked when in use), product activate/deactivate.
- **Policies**: issue (auto policy number), edit, renew (creates the next-term policy and marks the old one *Renewed*),
  mark expired, cancel, delete (blocked when the policy has claims).
- **Claims**: register against an existing policy; the **incident date must be inside the policy period**;
  controlled status workflow (Registered -> Under Review -> Pending Documents -> Approved -> Settled -> Closed, or Rejected).
- **Claim documents**: metadata only (type, reference, received date, verification status), per-claim checklist,
  and a pending-documents view across all claims.
- Consistent **JSON error responses** and meaningful HTTP status codes (400 / 404 / 409 / 422).
- Demo data is inserted automatically on first start.

## 2. Project structure

```
insurance-claims-admin/
├── backend/                         Spring Boot REST API
│   ├── pom.xml                      Maven dependencies
│   ├── Dockerfile                   Container used by Render
│   └── src/main/java/com/insurance/admin/
│       ├── controller/              REST controllers (/api/...)
│       ├── service/                 Business rules and validation
│       ├── repository/              Spring Data JPA repositories
│       ├── entity/                  JPA entities + enums (5 tables)
│       ├── dto/                     Request/response records with validation
│       ├── exception/               Custom exceptions + global JSON error handler
│       └── config/                  CORS and demo-data seeder
│   └── src/main/resources/application.properties
├── frontend/                        Angular application
│   ├── package.json                 npm dependencies
│   ├── vercel.json                  Vercel build settings
│   ├── scripts/set-env.mjs          Writes the API URL for production builds
│   └── src/app/
│       ├── core/                    Models + HttpClient services
│       ├── shared/                  Reusable components (status badge, confirm dialog, toasts) + validators
│       └── features/                dashboard, customers, products, policies, claims, documents
├── database/                        schema.sql and sample-data.sql
├── postman/                         Postman collection (46 requests with tests)
├── docs/                            API summary, ER diagram, test cases, screenshots
├── render.yaml                      Render blueprint for the API
├── docker-compose.yml               Optional local MySQL in Docker
├── requirements.txt                 Prerequisites and dependency list
├── setup.bat / setup.sh             One-step dependency installation
├── README.md                        This file
└── USER_GUIDE.md                    How to use the application
```

## 3. Prerequisites

Install these once on your PC:

| Software | Version | Download | Check with |
|----------|---------|----------|-----------|
| Java JDK | 17 or 21 | https://adoptium.net | `java -version` |
| Apache Maven | 3.9+ | https://maven.apache.org/download.cgi | `mvn -v` |
| Node.js (includes npm) | 22.22+ or 24 LTS | https://nodejs.org | `node -v` |
| MySQL Server | 8.0 or 8.4 | https://dev.mysql.com/downloads/installer/ | MySQL Workbench connects |
| VS Code | latest | https://code.visualstudio.com | |
| Postman (optional) | latest | https://www.postman.com/downloads/ | |

**Installing Maven on Windows:** download the *Binary zip archive*, extract it (e.g. `C:\tools\apache-maven-3.9.x`),
then add `C:\tools\apache-maven-3.9.x\bin` to the *Path* environment variable (Start -> "Edit the system environment
variables" -> Environment Variables -> Path -> New). Make sure `JAVA_HOME` points to your JDK folder. Open a **new**
terminal and run `mvn -v`. (With Chocolatey: `choco install maven`.)

**MySQL:** during installation set the root password to `root` (the default the app expects), or set your own
password with the `DB_PASSWORD` variable (section 6). No database needs to be created by hand - the app creates
`insurance_db` and its tables automatically. Alternative with Docker Desktop: `docker compose up -d`.

When you open the folder in VS Code, accept the prompt to install the recommended extensions
(Java Extension Pack, Spring Boot Extension Pack, Angular Language Service).

## 4. Quick start (one-step setup)

> **About `requirements.txt`:** Java and Angular projects do not use `pip install -r requirements.txt`.
> Their dependencies live in `backend/pom.xml` (Maven) and `frontend/package.json` (npm).
> `requirements.txt` documents everything, and the **setup script installs all of it with one command**.

1. Unzip the project and open the folder in VS Code (*File -> Open Folder...*).
2. Make sure MySQL is running.
3. Open a terminal in VS Code (*Terminal -> New Terminal*) and run:

   ```bash
   # Windows (PowerShell or Command Prompt)
   .\setup.bat

   # macOS / Linux / Git Bash
   ./setup.sh
   ```
   This checks Java/Maven/Node, downloads all backend libraries and builds the API, then runs `npm install` for the frontend.

4. Start the backend (terminal 1):
   ```bash
   cd backend
   mvn spring-boot:run
   ```
   Wait for `Started InsuranceAdminApplication`. Check http://localhost:8080/api/health shows `{"status":"UP",...}`.

5. Start the frontend (terminal 2 - click **+** in the terminal panel):
   ```bash
   cd frontend
   npm start
   ```
   The browser opens http://localhost:4200 with the dashboard and demo data.

## 5. Manual setup, step by step

If you prefer not to use the setup script:

```bash
# Backend: download dependencies, compile and run
cd backend
mvn clean package -DskipTests      # downloads everything in pom.xml, builds target/insurance-admin-api.jar
mvn spring-boot:run                # or: java -jar target/insurance-admin-api.jar

# Frontend (in a second terminal)
cd frontend
npm install                        # downloads everything in package.json
npm start                          # ng serve on http://localhost:4200
```

Optional - create the schema and sample data by hand (e.g. for MySQL Workbench screenshots):
1. Open `database/schema.sql` in MySQL Workbench and run it.
2. Run `database/sample-data.sql`.
3. Start the backend with `SEED_DATA=false` so it does not insert its own demo data
   (it skips automatically anyway when data already exists).

Production build of the frontend: `npm run build` (output in `frontend/dist/frontend/browser`).

## 6. Configuration

All backend settings are in `backend/src/main/resources/application.properties` and can be overridden with
environment variables (see `.env.example`). No passwords need to be committed.

| Variable | Default | Purpose |
|----------|---------|---------|
| `DB_URL` | `jdbc:mysql://localhost:3306/insurance_db?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC` | JDBC URL |
| `DB_USERNAME` | `root` | Database user |
| `DB_PASSWORD` | `root` | Database password |
| `PORT` | `8080` | HTTP port (Render sets this automatically) |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:4200,https://*.vercel.app` | Front-end origins allowed to call the API |
| `SEED_DATA` | `true` | Insert demo data when the database is empty |
| `DDL_AUTO` | `update` | Hibernate schema mode |

Setting a variable for one run:

```powershell
# Windows PowerShell
$env:DB_PASSWORD="MyPassword"; mvn spring-boot:run
```
```bash
# macOS / Linux
DB_PASSWORD=MyPassword mvn spring-boot:run
```

Frontend API URL: `frontend/src/environments/environment.ts` (development, `http://localhost:8080/api`) and
`environment.prod.ts` (production; regenerated on Vercel from the `API_URL` variable).

## 7. Testing with Postman

1. Postman -> **Import** -> select `postman/Insurance-Admin-API.postman_collection.json`.
2. The collection variable `baseUrl` is `http://localhost:8080/api` (change it to your Render URL + `/api` for cloud tests).
3. Click the collection -> **Run** -> run all 46 requests in order. Each request has tests; IDs created by earlier
   requests are stored automatically for later ones.
4. The collection covers GET / POST / PUT / PATCH / DELETE for every resource, validation errors (400), not found (404),
   blocked deletes (409) and business-rule rejections (422), including *claim outside policy dates*.

Full API reference: [docs/API.md](docs/API.md). Test case table: [docs/TESTING.md](docs/TESTING.md).

## 8. Deploying for free (TiDB + Render + Vercel)

The app needs three pieces in the cloud: a MySQL-compatible database, the Spring Boot API and the Angular site.

> **Database choice.** Render's free database is PostgreSQL (not MySQL), and Aiven stopped creating new free MySQL
> services in November 2026. **TiDB Cloud Starter** is MySQL-compatible, works with the MySQL JDBC driver used
> here, and has a free monthly allowance. Free tiers change - check each provider's pricing page when you deploy.

### 8.1 Push the code to GitHub

```bash
git init
git add .
git commit -m "Insurance Policy and Claims Administration System"
git branch -M main
git remote add origin https://github.com/<your-user>/insurance-claims-admin.git
git push -u origin main
```
(`.gitignore` already excludes `node_modules`, `target` and `.env`. Never commit passwords.)

### 8.2 Create the database (TiDB Cloud Starter)

1. Sign up at https://tidbcloud.com and create a **Starter** instance (MySQL-compatible), any region.
2. Open **Connect**, choose *Connect with: Java* (or *General*) and **generate a password**. Note the host, port
   (4000), user (looks like `xxxxxxxx.root`) and password.
3. Your JDBC URL is:
   ```
   jdbc:mysql://<HOST>:4000/insurance_db?createDatabaseIfNotExist=true&sslMode=VERIFY_IDENTITY&enabledTLSProtocols=TLSv1.2,TLSv1.3
   ```
   (If the database is not created automatically, run `CREATE DATABASE insurance_db;` in TiDB's SQL editor.)

### 8.3 Deploy the API on Render

1. Sign in at https://render.com with GitHub -> **New -> Blueprint** -> pick your repository. Render reads `render.yaml`.
   (Alternative: **New -> Web Service** -> Docker, *Dockerfile path* `backend/Dockerfile`, *Docker context* `backend`,
   instance type **Free**, health check path `/api/health`.)
2. Enter the environment variables: `DB_URL` (from 8.2), `DB_USERNAME`, `DB_PASSWORD`.
   `CORS_ALLOWED_ORIGINS` already allows `https://*.vercel.app`.
3. Deploy. The first build takes several minutes. Open `https://<service>.onrender.com/api/health` to confirm.
4. Note: free Render services sleep after 15 minutes without traffic; the first request afterwards takes about a minute.

### 8.4 Deploy the frontend on Vercel

1. Sign in at https://vercel.com with GitHub -> **Add New -> Project** -> import the repository.
2. Set **Root Directory** to `frontend`. Vercel reads `frontend/vercel.json`
   (build command `npm run build:vercel`, output `dist/frontend/browser`, SPA rewrites).
3. Add the environment variable **`API_URL`** = `https://<service>.onrender.com/api`.
4. Deploy and open the `https://<project>.vercel.app` URL.
5. If you use a custom domain, add it to `CORS_ALLOWED_ORIGINS` on Render.

## 9. Troubleshooting

| Problem | Fix |
|---------|-----|
| `mvn` / `java` not recognised | Install it and add to PATH; open a **new** terminal. Set `JAVA_HOME`. |
| `Access denied for user 'root'@'localhost'` | Your MySQL password is not `root`: set `DB_PASSWORD` (section 6). |
| `Communications link failure` | MySQL is not running or not on port 3306. Start the MySQL80 service / `docker compose up -d`. |
| Port 8080 or 4200 already in use | Stop the other program, or run `mvn spring-boot:run -Dspring-boot.run.arguments=--server.port=8081` (then update `environment.ts`). |
| UI shows "Cannot reach the server" | Start the backend first and check http://localhost:8080/api/health. |
| CORS error in browser console | Add your front-end URL to `CORS_ALLOWED_ORIGINS`. |
| `npm install` fails with engine warning | Install Node 22.22+ or 24 LTS. |
| Vercel site loads but data does not | Check `API_URL` on Vercel ends with `/api`, redeploy, and wake the Render service by opening `/api/health`. |
| Want to reset demo data | Drop the database (`DROP DATABASE insurance_db;`) and restart the backend. |

## 10. Submission checklist mapping

| Requirement | Where |
|-------------|-------|
| Problem, objective, users, scope, workflow | This README section 1 + [USER_GUIDE.md](USER_GUIDE.md) |
| Angular components, routing, forms, HttpClient services | `frontend/src/app` (`app.routes.ts`, `core/services`, `features/*`) |
| Spring Boot controller / service / repository layers | `backend/src/main/java/com/insurance/admin/{controller,service,repository}` |
| MySQL schema, PK/FK, ER diagram | `database/schema.sql`, [docs/ER-diagram.md](docs/ER-diagram.md) |
| CRUD with documented status/deletion rules | [docs/API.md](docs/API.md), [docs/ER-diagram.md](docs/ER-diagram.md#status-and-deletion-rules) |
| REST APIs tested with Postman and called from Angular | `postman/`, `frontend/src/app/core/services/api.services.ts` |
| Screenshots (create, read, update, delete/status, API, database) | Take them while following [USER_GUIDE.md section 8](USER_GUIDE.md#8-screenshot-guide-for-the-report) |
