# Notification System Design Documentation



## Stage 1: API Contracts and Structural Design
The architecture deploys RESTful interfaces engineered with absolute naming parameters over lightweight decoupled JSON transmission representations.

### Contracts Definitions Matrix
* **POST `/api/notifications`**: Handles ingestion payloads securely. Validates structural constraints over transactional layers.
* **GET `/api/notifications/:userId`**: Evaluates individual dynamic historical parameters over safe parsing boundaries.
* **PATCH `/api/notifications/:id/read`**: Mutates boolean evaluation arrays inside data storage abstraction.
* **DELETE `/api/notifications/:id`**: Explicit structural purge vector across cluster nodes.



## Stage 2: Persistent Storage Engineering Choice
The production blueprint configures **PostgreSQL** or any enterprise-grade transactional relational engine as its persistent master state hub.

### Logical Rationale
* **ACID Transactions Isolation**: Crucial for strict notification metrics where data drops are unacceptable.
* **Complex Joins Mapping Engine**: Efficiently bridges user authentication metadata arrays against physical dynamic event payloads without latency drifts.
* **Relational Schema Schematics Blueprint**:
  ```sql
  CREATE TABLE notifications (
      id VARCHAR(64) PRIMARY KEY,
      user_id VARCHAR(64) NOT NULL,
      notification_type VARCHAR(24) CHECK (notification_type IN ('Placement', 'Result', 'Event', 'info')),
      title VARCHAR(255) NOT NULL,
      message TEXT NOT NULL,
      is_read BOOLEAN DEFAULT FALSE,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
  );
  CREATE INDEX idx_user_unread ON notifications (user_id, is_read);