# Okane – Setup Guide

## Prerequisites

Install the following tools:

- Node.js and npm
- Java JDK 21
- PostgreSQL
- Maven

## 1. Clone the Repository

```bash
git clone https://github.com/kumarsaiyarlagadda-cell/Okane---Expense-Tracking-Application.git
cd Okane---Expense-Tracking-Application
```

## 2. Configure the Database

1. Open PostgreSQL.
2. Create a database named `okane_db`.
3. Configure your database username and password using environment variables.

## 3. Configure the Backend

Open a terminal:

```bash
cd okanebackend
```

Set your database environment variables in CMD:

```cmd
set DB_URL=jdbc:postgresql://localhost:5433/okane_db
set DB_USERNAME=postgres
set DB_PASSWORD=your_password
```

Start the backend:

```bash
mvn spring-boot:run
```

## 4. Configure the Frontend

Open another terminal:

```bash
cd okanefrontend
npm install
npm run dev
```

## 5. Open the Application

Open the local URL displayed by Vite in your browser.

**Important:** Configure any required Google OAuth credentials before using Google authentication.