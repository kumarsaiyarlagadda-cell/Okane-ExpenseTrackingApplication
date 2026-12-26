# Okane – System Architecture

## Architecture Overview

Okane follows a frontend-backend-database architecture.

### 1. Frontend
The React application provides the user interface and communicates with the backend using Axios and HTTP requests.

### 2. Backend
The Spring Boot application handles:
- Authentication and authorization.
- Business logic.
- Transaction management.
- Budget and category management.
- API endpoints.

### 3. Database
PostgreSQL stores application data, including user and financial information.

## Request Flow

1. User interacts with the React frontend.
2. Frontend sends an API request to the Spring Boot backend.
3. Backend processes the request.
4. Backend reads or updates data in PostgreSQL.
5. Backend returns a response to the frontend.