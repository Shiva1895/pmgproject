# Smart Task and Project Management System

Enterprise-level Task, Project, Team, Collaboration, Analytics, and AI-Assisted Management Platform inspired by Linear, ClickUp, Jira, Asana, and Monday.com.

## Repository Structure

```text
Smart-Task-and-Project-Management-System/
|-- frontend/                     # React + TypeScript + Vite + Tailwind + Shadcn/UI (Phase 2)
|-- backend/                      # Spring Boot 3.x + Java 21 + Spring Security + JPA (Phase 3)
|-- database/
|   |-- migrations/               # Flyway SQL migrations (Phase 3)
|   |-- documentation/            # ER diagram & schema docs
|-- docs/
|   |-- system-architecture.md    # Modular architecture, RBAC, AI & workflow design
|   |-- database-design.md        # Normalized PostgreSQL schema & Flyway plan
|   |-- security-documentation.md # Role-permission matrix & security controls
|   |-- api-documentation.md      # REST API v1 contract & WebSocket endpoints
|   |-- diagrams.md               # Use Case, DFD, Class & Sequence diagrams
|   |-- ui-ux-plan.md             # Design tokens, layout shell & 6 role dashboards
|   |-- ui-ux-screen-design.md    # Screen wireframes, interactions & implementation states
|   |-- implementation-plan.md    # 11-phase delivery checklist
|-- .env.example                  # Environment variables template
|-- docker-compose.yml            # Containerized PostgreSQL, Backend & Frontend (Phase 11)
```

## Documentation Index
- [System Architecture](docs/system-architecture.md)
- [Database Design](docs/database-design.md)
- [ER Diagram](database/documentation/er-diagram.md)
- [Security & Role-Permission Matrix](docs/security-documentation.md)
- [API Documentation](docs/api-documentation.md)
- [System Diagrams (Use Case, DFD, Class, Sequence)](docs/diagrams.md)
- [UI/UX Design Plan](docs/ui-ux-plan.md)
- [Interactive Design System (Light & Dark Mode)](docs/design-system.html)
- [UI/UX Screen Design Specification](docs/ui-ux-screen-design.md)
- [11-Phase Implementation Plan](docs/implementation-plan.md)
