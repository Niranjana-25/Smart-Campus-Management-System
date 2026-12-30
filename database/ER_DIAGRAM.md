# Smart Campus Database ER Diagram

```mermaid
erDiagram
    USERS {
        BIGINT UNSIGNED id PK
        VARCHAR_100 name
        VARCHAR_255 email UK
        VARCHAR_255 password_hash
        ENUM role
        TIMESTAMP created_at
    }

    RESOURCES {
        BIGINT UNSIGNED id PK
        VARCHAR_150 facility_name
        ENUM facility_type
        VARCHAR_200 location
        INT UNSIGNED capacity
        ENUM availability_status
        TIMESTAMP created_at
    }

    BOOKINGS {
        BIGINT UNSIGNED id PK
        BIGINT UNSIGNED user_id FK
        BIGINT UNSIGNED resource_id FK
        DATE booking_date
        TIME start_time
        TIME end_time
        purpose VARCHAR_255
        ENUM status
        BIGINT UNSIGNED approved_by FK
        TIMESTAMP approved_at
        TIMESTAMP created_at
    }

    MAINTENANCE {
        BIGINT UNSIGNED id PK
        BIGINT UNSIGNED user_id FK
        BIGINT UNSIGNED resource_id FK
        VARCHAR_150 complaint_title
        TEXT complaint_description
        DATE complaint_date
        ENUM status
        ENUM priority
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }

    MAINTENANCE_UPDATES {
        BIGINT UNSIGNED id PK
        BIGINT UNSIGNED complaint_id FK
        BIGINT UNSIGNED staff_id FK
        TEXT remarks
        ENUM previous_status
        ENUM new_status
        TIMESTAMP updated_at
    }

    USERS ||--o{ BOOKINGS : creates
    RESOURCES ||--o{ BOOKINGS : receives
    USERS ||--o{ MAINTENANCE : submits
    RESOURCES ||--o{ MAINTENANCE : has
    MAINTENANCE ||--o{ MAINTENANCE_UPDATES : has
    USERS ||--o{ MAINTENANCE_UPDATES : records
```
