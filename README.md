# Okane – Expense Tracking Application

Okane is a full-stack personal finance management application designed to help users track income, manage expenses, monitor transactions, and gain better control over their finances.

## Features

- Secure JWT authentication
- Role-based access control
- User registration and login
- Google authentication
- Income and expense tracking
- Transaction management
- Interactive financial dashboard
- Budget management
- Savings goals
- Recurring expenses
- Notifications
- Financial reports and exports
- User profile management

## Technology Stack

### Frontend
- React.js
- Vite
- JavaScript
- CSS
- Axios
- Recharts

### Backend
- Java 21
- Spring Boot 3.5.4
- Spring Security
- Spring Data JPA
- JWT

### Database
- PostgreSQL

## Project Structure

```text
okane/
├── okanefrontend/
├── okanebackend/
├── docs/
│   ├── screenshots/
│   │   ├── Landing Page.png
│   │   ├── User DashBoard.png
│   │   ├── Expenses and income.png
│   │   ├── Analytics and Reports.png
│   │   ├── Spendings.png
│   │   ├── Features.png
│   │   └── Logo.png
│   └── architecture/
├── .gitignore
└── README.md
```

## Prerequisites

- Node.js and npm
- Java 21
- Maven
- PostgreSQL
- Git

## Installation and Setup

### Frontend

```bash
cd okanefrontend
npm install
npm run dev
```

### Backend

Configure the required database environment variables first.

```cmd
cd okanebackend
mvnw.cmd spring-boot:run
```

### Database Setup

1. Install and start PostgreSQL.
2. Create a database named `okane_db`.
3. Configure `DB_URL`, `DB_USERNAME`, and `DB_PASSWORD`.
4. Start the backend.

Review `migration.sql` before applying it manually. Hibernate schema update is also configured in the current application.

## Application Screenshots

### 1. Landing Page
![Landing Page](./docs/screenshots/Landing%20Page.png)

### 2. User Dashboard
![User Dashboard](./docs/screenshots/User%20DashBoard.png)

### 3. Expenses and Income
![Expenses and Income](./docs/screenshots/Expenses%20and%20income.png)

### 4. Analytics and Reports
![Analytics and Reports](./docs/screenshots/Analytics%20and%20Reports.png)

### 5. Spendings
![Spendings](./docs/screenshots/Spendings.png)

### 6. Features
![Features](./docs/screenshots/Features.png)

### 7. Application Logo
![Application Logo](./docs/screenshots/Logo.png)
## Application Demo

See the application demo included in the repository.

## Author

Kumar Sai