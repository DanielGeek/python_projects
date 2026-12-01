# role-based-routing Specification

## Purpose

Enforces role-based access control across the application by routing users to the appropriate portal based on their role. Middleware and server-side validation ensure that staff and family users access only their designated areas of the application.

## Requirements

### Requirement: Root route role-based redirection
The system SHALL redirect authenticated users from the root route `/` to the portal appropriate for their role.

#### Scenario: Staff user accesses root
- **GIVEN** an authenticated user with role "admin" or "staff"
- **WHEN** they navigate to `/`
- **THEN** the system redirects them to `/` (staff dashboard)

#### Scenario: Parent user accesses root
- **GIVEN** an authenticated user with role "parent"
- **WHEN** they navigate to `/`
- **THEN** the system redirects them to `/family`

#### Scenario: Unauthenticated user accesses root
- **GIVEN** an unauthenticated user
- **WHEN** they navigate to `/`
- **THEN** the system redirects them to `/login`

### Requirement: Family portal route protection
The system SHALL restrict access to `/family/*` routes to users with the "parent" role.

#### Scenario: Parent accesses family routes
- **GIVEN** an authenticated user with role "parent"
- **WHEN** they access any `/family/*` route
- **THEN** the system allows access and renders the requested page

#### Scenario: Staff user attempts family route
- **GIVEN** an authenticated user with role "admin" or "staff"
- **WHEN** they attempt to access `/family/*`
- **THEN** the system redirects them to `/`

#### Scenario: Unauthenticated user attempts family route
- **GIVEN** an unauthenticated user
- **WHEN** they attempt to access `/family/*`
- **THEN** the system redirects them to `/login`

### Requirement: Staff routes role protection
The system SHALL restrict access to staff routes to users with "admin" or "staff" roles.

#### Scenario: Staff user accesses staff routes
- **GIVEN** an authenticated user with role "admin" or "staff"
- **WHEN** they access staff routes (e.g., `/children`, `/add-child`)
- **THEN** the system allows access and renders the requested page

#### Scenario: Parent user attempts staff route
- **GIVEN** an authenticated user with role "parent"
- **WHEN** they attempt to access staff routes
- **THEN** the system redirects them to `/family`

#### Scenario: Unauthenticated user attempts staff route
- **GIVEN** an unauthenticated user
- **WHEN** they attempt to access staff routes
- **THEN** the system redirects them to `/login`

### Requirement: Proxy role validation
The system SHALL validate user roles in the proxy file before allowing access to protected routes.

#### Scenario: Proxy validates role on family routes
- **GIVEN** a request to `/family/*`
- **WHEN** the proxy executes
- **THEN** it checks the user's role and redirects if not "parent"

#### Scenario: Proxy validates role on staff routes
- **GIVEN** a request to staff routes (excluding public routes like `/login`)
- **WHEN** the proxy executes
- **THEN** it checks the user's role and redirects if "parent"

### Requirement: Server component role verification
The system SHALL verify user roles in server components as a secondary validation layer.

#### Scenario: Server component verifies parent role
- **GIVEN** a family portal page rendering
- **WHEN** the server component executes
- **THEN** it verifies the user has role "parent" before querying data

#### Scenario: Server component verifies staff role
- **GIVEN** a staff page rendering
- **WHEN** the server component executes
- **THEN** it verifies the user has role "admin" or "staff" before querying data
