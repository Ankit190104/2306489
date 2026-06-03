# Campus Notification Platform

An enterprise-grade Full-Stack Campus Notification Platform allowing students to receive real-time updates regarding Placements, Events, and Results. Built strictly according to the evaluation design guidelines and performance specifications.

---

## Folder Structure

```
repository/
├── logging_middleware/
│   ├── logger.js               # Centralized Log forwarding API wrapper
│   └── package.json
├── notification_system_design.md # Stage 1 to 6 Architectural documentation
├── stage6_algorithm.js         # Command Line runner evaluating Stage 6 algorithms
├── docker-compose.yml          # Container configuration orchestrator
├── README.md                   # Setup, deployment & API documentations
├── notification_app_be/        # Backend MVC Node.js Application
│   ├── Dockerfile
│   ├── package.json
│   ├── server.js
│   ├── config/                 # Mongoose connections
│   ├── controllers/            # Route controllers
│   ├── middleware/             # Route Guards and Loggers
│   ├── models/                 # Database schemas
│   └── routes/                 # Express API routes
└── notification_app_fe/        # React + Material-UI Frontend Client
    ├── Dockerfile
    ├── package.json
    ├── public/
    └── src/
        ├── App.tsx
        ├── index.tsx
        ├── components/         # Layout panels
        ├── context/            # Auth and Theme States
        ├── pages/              # UI Views
        └── services/           # Axios network configurations
```

---

## Technology Stack

* **Frontend:** React.js, TypeScript, Material UI (MUI v5), Axios, Context API
* **Backend:** Node.js, Express.js, JWT, REST MVC Architecture
* **Database:** MongoDB (via Mongoose ODM)
* **Infrastructure:** Docker, Docker Compose, Nginx

---

## Setup & Running Instructions

### Method 1: Using Docker Compose (Recommended)

Make sure you have Docker and Docker Compose installed.

1. In the root workspace directory, boot the services:
   ```bash
   docker-compose up --build
   ```
2. Once initialization completes, open your browser and navigate to:
   * **React Client Port:** [http://localhost:3000](http://localhost:3000)
   * **Express API Port:** [http://localhost:5000](http://localhost:5000)
   * **MongoDB Service:** `localhost:27017`

### Method 2: Running Locally

#### Prerequisite:
Ensure MongoDB is running locally on `mongodb://localhost:27017`.

#### 1. Start the Backend:
```bash
cd notification_app_be
npm install
npm start
```
The backend server will launch on [http://localhost:5000](http://localhost:5000).

#### 2. Start the Frontend:
```bash
cd ../notification_app_fe
npm install
npm start
```
The client dashboard will compile and launch on [http://localhost:3000](http://localhost:3000).

#### 3. Run the Stage 6 Algorithm Evaluation Script:
To execute the priority sorting algorithm CLI:
```bash
cd ..
node stage6_algorithm.js
```

---

## REST API Specification

### Authentication Routes (`/api/auth`)

* **`POST /register`** - Registers candidate details with the test server, fetches integration tokens (`clientID`/`clientSecret`), and stores details.
  * *Body:* `{ name, email, rollNo, accessCode, password }`
* **`POST /login`** - Authenticates student credentials and fetches fresh session keys from the target server.
  * *Body:* `{ email, password }`
* **`GET /me`** - Returns the profile schema for the currently authenticated user.

### Notification Routes (`/api/notifications`)

* **`POST /`** - Queues and schedules a notification.
  * *Body:* `{ receiver, type, notification_type, message }`
* **`GET /?page=n&limit=m&notification_type=t`** - Retrieves a paginated list of notifications.
* **`PATCH /:id/read`** - Marks a specific notification status as read.
* **`DELETE /:id`** - Deletes a notification.

---

## Database Schemas (MongoDB)

### User Collection
```javascript
{
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  rollNo: { type: String, required: true, unique: true },
  accessCode: { type: String, required: true },
  clientID: { type: String, required: true },
  clientSecret: { type: String, required: true },
  password: { type: String, required: true },
  role: { type: String, default: "student" },
  createdAt: { type: Date, default: Date.now }
}
```

### Notification Collection
```javascript
{
  receiver: { type: String, required: true },
  type: { type: String, enum: ['Email', 'SMS', 'Push', 'In-App'], required: true },
  notification_type: { type: String, enum: ['Placement', 'Result', 'Event'], required: true },
  message: { type: String, required: true },
  deliveryStatus: { type: String, enum: ['Pending', 'Sent', 'Failed'], default: 'Pending' },
  isRead: { type: Boolean, default: false },
  timestamp: { type: String, required: true }, // Format: YYYY-MM-DD HH:mm:ss
  createdAt: { type: Date, default: Date.now }
}
```
*Index Configuration:* Compound Index defined on `{ receiver: 1, isRead: 1, createdAt: 1 }` to optimize retrieval queries.
