# Entity-Relationship Diagram

SiarHub uses a document database (MongoDB Atlas) with **9 collections**. Relationships are modelled with `ObjectId` references (normalized), and Mongoose `ref` and `populate` resolve them. MongoDB has no foreign-key constraints, so referential integrity is enforced in the application:

* **Required refs + validation**: every reference is `required` and validated as a `MongoId` before it is used.
* **Existence checks**: a car is looked up before a report, review, favourite or conversation is created for it.
* **Cascading deletes**: deleting a car removes its reports, reviews, conversations and messages, and pulls it from users' favourites. Deleting a user removes their cars and refresh tokens.
* **Unique compound indexes**: these enforce business rules (one report per user per car, one review per buyer per car, one conversation per buyer per car).

```mermaid
erDiagram
  USER ||--o{ CAR : "owns (owner)"
  USER }o--o{ CAR : "favourites (favoriteCars[])"
  USER ||--o{ REPORT : "files (reportedBy)"
  CAR  ||--o{ REPORT : "is reported in"
  USER ||--o{ REVIEW : "writes (reviewer)"
  USER ||--o{ REVIEW : "receives (seller)"
  CAR  ||--o{ REVIEW : "context of"
  CAR  ||--o{ CONVERSATION : "is discussed in"
  USER }o--o{ CONVERSATION : "participates (participants[])"
  CONVERSATION ||--o{ MESSAGE : contains
  USER ||--o{ MESSAGE : sends
  USER ||--o{ NOTIFICATION : receives
  USER ||--o{ REFRESH_TOKEN : "has sessions"
  USER ||--o{ AUDIT_LOG : "performs (actor)"
  USER ||--o{ CAR : "moderates (moderatedBy)"

  USER {
    ObjectId _id PK
    string firstName
    string lastName
    string email UK
    string password "bcrypt hash, select:false"
    enum role "user | moderator | admin"
    bool isActive
    string phone
    string imageUrl "Cloudinary URL"
    ObjectId[] favoriteCars FK
    date lastLoginAt
  }
  CAR {
    ObjectId _id PK
    ObjectId owner FK
    string title
    string brand
    string model
    int year
    enum category
    enum condition
    enum fuelType
    enum transmission
    int mileage
    number price
    enum city
    enum status "pending | active | sold | rejected"
    ObjectId moderatedBy FK
    string rejectionReason
    date soldAt
    int views
    int inquiries
    string[] images "Cloudinary URLs"
  }
  REPORT {
    ObjectId _id PK
    ObjectId car FK
    ObjectId reportedBy FK
    string reason
    enum status "pending | resolved"
    ObjectId resolvedBy FK
  }
  REVIEW {
    ObjectId _id PK
    ObjectId seller FK
    ObjectId reviewer FK
    ObjectId car FK
    int rating "1-5"
    string comment
  }
  CONVERSATION {
    ObjectId _id PK
    ObjectId car FK
    ObjectId buyer FK
    ObjectId seller FK
    ObjectId[] participants FK
    object lastMessage
  }
  MESSAGE {
    ObjectId _id PK
    ObjectId conversation FK
    ObjectId sender FK
    string body
    ObjectId[] readBy FK
  }
  NOTIFICATION {
    ObjectId _id PK
    ObjectId user FK
    enum type
    string title
    string body
    string link
    bool read
  }
  REFRESH_TOKEN {
    ObjectId _id PK
    ObjectId user FK
    string tokenHash UK "SHA-256"
    string family
    date expiresAt "TTL index"
    date revokedAt
  }
  AUDIT_LOG {
    ObjectId _id PK
    ObjectId actor FK
    string action
    enum targetType
    ObjectId targetId
    mixed meta
  }
```

## Indexes

| Collection | Index | Purpose |
|---|---|---|
| users | `email` (unique), `role`, `createdAt` | login lookup, admin filters |
| cars | `{status, createdAt}`, `{owner, createdAt}`, `{brand, model}`, `{city, status}`, `price`, text(`title, brand, model, description`) | browse/filter/sort, "my listings", search |
| reports | `{status, createdAt}`, `{car, reportedBy}` unique | moderation queue, duplicate prevention |
| reviews | `{seller, createdAt}`, `{reviewer, car}` unique | seller page, one review per deal |
| conversations | `{car, buyer}` unique, `{participants, updatedAt}` | inbox |
| messages | `{conversation, createdAt}` | paginated history |
| notifications | `{user, read, createdAt}`, TTL 90 days | bell badge, auto clean-up |
| refreshtokens | `tokenHash` unique, `family`, TTL on `expiresAt` | rotation, reuse detection, auto expiry |
| auditlogs | `createdAt`, `{actor, createdAt}` | admin audit page |

Indexes are created by migration `001-sync-indexes.js` (`autoIndex` is disabled in production).
