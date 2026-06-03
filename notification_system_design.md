# Campus Notification Platform: System Design Document

This document outlines the architectural blueprint, API design, database schemas, optimization strategies, caching models, scalability pipelines, and priority algorithm formulations for a high-performance, enterprise-grade Campus Notification Platform.

---

## Stage 1: REST API Design

The Campus Notification Platform facilitates real-time dissemination of placements, events, and results. Below is the REST API specification mapping core actions, JSON contracts, and headers.

### 1.1 Core API Contracts

#### A. Fetch Paginated Notifications
* **Endpoint:** `GET /api/notifications`
* **Query Parameters:**
  * `limit` (integer, default: 10) - Number of items per page.
  * `page` (integer, default: 1) - Page number.
  * `notification_type` (string: `Placement`, `Result`, `Event`, `All`) - Filter by type.
* **Headers:**
  ```http
  Authorization: Bearer <JWT_ACCESS_TOKEN>
  Accept: application/json
  ```
* **Response (200 OK):**
  ```json
  {
    "success": true,
    "data": [
      {
        "id": "648f8c5b9e28f11248a04b12",
        "receiver": "ramkrishna@abc.edu",
        "type": "Placement",
        "message": "Microsoft has opened applications for Software Engineering Internships. Apply by June 10.",
        "deliveryStatus": "Sent",
        "isRead": false,
        "timestamp": "2026-06-03 14:00:00"
      }
    ],
    "pagination": {
      "totalItems": 152,
      "totalPages": 16,
      "currentPage": 1,
      "limit": 10
    }
  }
  ```

#### B. Create a Notification
* **Endpoint:** `POST /api/notifications`
* **Headers:**
  ```http
  Authorization: Bearer <JWT_ACCESS_TOKEN>
  Content-Type: application/json
  ```
* **Request Body:**
  ```json
  {
    "receiver": "ramkrishna@abc.edu",
    "type": "Result",
    "message": "Semester 4 results for Computer Networks have been published."
  }
  ```
* **Response (201 Created):**
  ```json
  {
    "success": true,
    "message": "Notification successfully created and queued for delivery.",
    "data": {
      "id": "648f8c9d9e28f11248a04b15",
      "receiver": "ramkrishna@abc.edu",
      "type": "Result",
      "message": "Semester 4 results for Computer Networks have been published.",
      "deliveryStatus": "Pending",
      "isRead": false,
      "timestamp": "2026-06-03 15:04:19"
    }
  }
  ```

#### C. Mark Notification as Read
* **Endpoint:** `PATCH /api/notifications/:id/read`
* **Headers:**
  ```http
  Authorization: Bearer <JWT_ACCESS_TOKEN>
  ```
* **Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "Notification marked as read.",
    "data": {
      "id": "648f8c5b9e28f11248a04b12",
      "isRead": true
    }
  }
  ```

#### D. Delete Notification
* **Endpoint:** `DELETE /api/notifications/:id`
* **Headers:**
  ```http
  Authorization: Bearer <JWT_ACCESS_TOKEN>
  ```
* **Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "Notification deleted successfully."
  }
  ```

---

### 1.2 Real-time Notification Engine: Server-Sent Events (SSE) vs WebSockets

For a notification-heavy platform, choosing the right transport protocol is critical. We adopt **Server-Sent Events (SSE)** rather than WebSockets.

```mermaid
sequenceDiagram
    participant Student as Student (Client)
    participant Server as App Server (SSE)
    participant Redis as Redis Pub/Sub
    
    Student->>Server: HTTP GET /api/notifications/stream (Auth: Bearer Token)
    Note over Server: Establish Persistent Connection<br/>Header: Content-Type: text/event-stream
    Server-->>Student: HTTP 200 OK (Keep-Alive)
    
    Note over Redis: Placement Office triggers "Notify All"
    Redis->>Server: Publish: New Placement Alert
    Server->>Student: event: notification<br/>data: {"id": 101, "type": "Placement", ...}
```

#### Why SSE Wins Over WebSockets for Notifications:
1. **Unidirectional Simplicity:** Notifications flow one-way (Server to Client). WebSockets support bidirectional communication, which introduces unnecessary overhead.
2. **HTTP/2 Multiplexing Native Compatibility:** SSE is built on standard HTTP. Under HTTP/2, a single TCP connection multiplexes all requests, bypassing the browser's 6-connection limit per domain.
3. **Robust Reconnection:** SSE clients automatically handle connection drops and use the `Last-Event-ID` header to resume the stream, retrieving missed alerts. WebSockets require complex client-side reconnection logic.
4. **Proxy & Firewall Friendly:** SSE uses port 80/443 (HTTP/S), bypassing firewall blockages and proxy configurations that frequently interrupt raw WebSocket TCP upgrades.

---

## Stage 2: Database & Storage

The core operational database must handle structured relationships (students, placement metrics) and high-volume, append-heavy tables (notifications).

### 2.1 Database Choice: Relational (PostgreSQL) vs Document (MongoDB)

For the *entire* campus notification system (which involves managing student profiles, registration credentials, placements, and audits), **PostgreSQL** is selected as the primary relational database, supplemented by **MongoDB** for horizontal scaling of transient/archival notification delivery states.

* **ACID Compliance:** Transaction integrity is essential when managing audit logs and student placement records.
* **Strict Constraints:** Enforces relations so notifications cannot point to non-existent student IDs.
* **Maturity in Indexing:** PostgreSQL offers advanced indexing engines (B-Tree, GIN, Partial indexes) crucial for optimization.

### 2.2 Relational SQL DDL Schema

```sql
-- Enums for Notification Type and Delivery Status
CREATE TYPE notification_category AS ENUM ('Placement', 'Result', 'Event');
CREATE TYPE delivery_state AS ENUM ('Pending', 'Sent', 'Failed');

-- Students Table
CREATE TABLE students (
    student_id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    roll_no VARCHAR(50) UNIQUE NOT NULL,
    class_id VARCHAR(50) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Notifications Table
CREATE TABLE notifications (
    notification_id SERIAL PRIMARY KEY,
    student_id INTEGER REFERENCES students(student_id) ON DELETE CASCADE,
    type notification_category NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN DEFAULT FALSE NOT NULL,
    delivery_status delivery_state DEFAULT 'Pending' NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- Indexing for lookup speed
CREATE INDEX idx_notifications_student_unread ON notifications(student_id) WHERE is_read = FALSE;
```

### 2.3 Database Bottlenecks at Scale
As data scales to 5,000,000+ rows, the following database bottlenecks emerge:
1. **I/O Bound Queries (Table Scans):** Without proper indexes, querying unread notifications forces sequential disk reads of all 5M rows, spiking database CPU and disk usage.
2. **Buffer Pool Swapping:** If the index sizes exceed the RAM buffer cache, PostgreSQL swaps index pages in and out of disk, degrading query throughput.
3. **Lock Contention:** High-volume writes (e.g., sending placement alerts to 50,000 students simultaneously) lock tables/pages, blocking read requests.
4. **Sharding Requirements:** When the data outgrows a single node's storage capacity, table partitioning and read-replicas must be implemented.

### 2.4 Baseline Query
Query to retrieve unread notifications for a specific student (`student_id = 1042`):
```sql
SELECT notification_id, type, message, delivery_status, created_at
FROM notifications
WHERE student_id = 1042 AND is_read = FALSE
ORDER BY created_at DESC;
```

---

## Stage 3: Query Optimization & Indexing

### 3.1 Slowness Analysis of the Query
The target query is:
```sql
SELECT * FROM notifications WHERE studentID = 1042 AND isRead = false ORDER BY createdAt ASC;
```

#### Why it fails at scale (5 Million rows):
Without a composite index, the database engine must execute a **Sequential Scan** (reading all 5 million rows from disk) or perform a loose Index Scan on a single column (e.g., `studentID`), filter out the `isRead = false` records in memory, and then run an expensive **External Merge Sort** to arrange the results by `createdAt ASC`.

### 3.2 Composite Index Strategy
To optimize this, we define a multi-column **Composite B-Tree Index**:

```sql
CREATE INDEX idx_student_unread_created ON notifications (student_id, is_read, created_at ASC);
```

#### Structural Mechanics & Cost Trade-off:
* **The Equality-to-Sort Rule:** We index `student_id` (equality filter) first, `is_read` (equality filter) second, and `created_at` (ordering column) last. This allows the query planner to jump directly to the target student, filter by read status, and retrieve the items pre-sorted from the index structure.
* **Storage Cost:** A B-Tree index on three columns will add ~35 bytes per row. For 5 million rows, this requires ~175MB of storage, which easily fits in RAM.
* **Computation Cost:** Insert/Update operations will take slightly longer ($O(\log N)$) as the index tree must be rebalanced, but read operations drop from $O(N)$ to $O(\log N)$ time complexity.

### 3.3 Debunking "Index Every Column"
Adding an index to every column is a **critical anti-pattern**:
1. **Write Overhead:** Every `INSERT`, `UPDATE`, or `DELETE` statement must update all indices. This leads to write amplification and locks up resources.
2. **Optimizer Confusion:** The database query planner must evaluate dozens of indexes, slowing down the compilation of execution plans.
3. **Cache Pollution:** Unused indexes consume buffer pool space in RAM, pushing hot pages out of memory and increasing disk I/O.

### 3.4 Optimized 7-Day Query
Finding students who received a "Placement" notification in the last 7 days:
```sql
SELECT DISTINCT s.student_id, s.name, s.email
FROM students s
INNER JOIN notifications n ON s.student_id = n.student_id
WHERE n.type = 'Placement' 
  AND n.created_at >= NOW() - INTERVAL '7 days';
```

---

## Stage 4: Caching & Performance

To prevent 50,000 active students from hitting the database on every page reload, we introduce a **Redis Caching Layer**.

```
[Student Client] ---> [Express App Server] ---> [Redis Cache (In-Memory)]
                                 | (Cache Miss)
                                 v
                         [PostgreSQL DB]
```

### 4.1 Implementation Strategy: Cache-Aside (Lazy Loading)
1. When a student requests their notification inbox, the backend queries Redis using the key `student:1042:unread`.
2. **Cache Hit:** The backend returns the cached JSON string immediately.
3. **Cache Miss:** The backend queries PostgreSQL, writes the result to Redis with a Time-To-Live (TTL) of 3600 seconds (1 hour), and returns it to the client.

### 4.2 Cache Invalidation Policy
* **Event-Driven Write-Through:** Whenever a new notification is created for a student, or a notification is marked as read, the backend must invalidate or update the cache key:
  ```javascript
  // Invalidate cache key upon state change
  await redisClient.del(`student:${studentId}:unread`);
  ```
* This ensures cache consistency and prevents students from seeing outdated unread counts.

### 4.3 Technical Trade-offs

| Strategy | Pros | Cons |
| :--- | :--- | :--- |
| **Cache-Aside** | • Database is only queried on cache misses.<br>• Resilient to Redis node crashes (falls back to DB). | • First request suffers from latency (Cache Miss).<br>• Overhead of key management and expiration. |
| **Write-Through** | • Cache is always up-to-date.<br>• Reads are consistently sub-millisecond. | • Write latency increases as data is written to both DB and Cache.<br>• Cache gets populated with data that might never be read. |

---

## Stage 5: System Scaling & Failure Handling

### 5.1 Shortcomings of a Naive Synchronous Sequential Loop
A naive sequential loop (e.g., `for (student of list) { await sendEmail(student); await db.save(); }`) is highly vulnerable:
1. **Execution Blockage:** If sending an email takes 500ms, processing 50,000 students sequentially will take **7 hours**. The API request will time out, blocking event loop threads.
2. **Lack of Fault Isolation:** If the 201st email fails due to a network timeout, the entire process crashes, leaving the remaining 49,800 students without notifications.
3. **No Idempotency:** Restarting the loop after a crash risks double-sending notifications to students who already received them.

### 5.2 Redesigning for Reliability and Idempotency
To solve this, we decouple **scheduling** from **delivery** using an asynchronous message queue (RabbitMQ or Kafka) and separate worker processes.

```mermaid
graph TD
    HR[HR Publisher Client] -->|POST /notify-all| API[Express API Server]
    API -->|Write metadata| DB[(Postgres DB)]
    API -->|Publish Batch Job| Exchange[RabbitMQ Exchange]
    Exchange -->|Route to Queue| Queue[notification.delivery.queue]
    Queue --> Worker1[Worker Process 1]
    Queue --> Worker2[Worker Process 2]
    Worker1 -->|Send Email API| SendGrid[SMTP/Email Gateway]
    Worker1 -->|Update Status| DB
```

#### Idempotency Protocol:
* A unique UUID (`delivery_job_id`) is generated for each recipient.
* Before a worker calls the external email API, it executes an atomic operation in PostgreSQL or Redis using a transactional insert:
  ```sql
  INSERT INTO sent_notifications_log (delivery_job_id, status) 
  VALUES ('job_uuid_1042', 'Processing') 
  ON CONFLICT (delivery_job_id) DO NOTHING;
  ```
* If the row is inserted, the worker sends the email. If the insertion fails due to a duplicate key, the job is discarded as it is already being processed.

#### Database Synchronization:
* **Should saving to the DB and sending emails happen synchronously?** No. 
* Writing to the DB and sending email must be decoupled. Email APIs depend on external networks and are slow. Database transactions must be completed quickly to avoid holding connection locks open.

### 5.3 Asynchronous Pipeline Pseudocode

#### Publisher (Express API Server)
```javascript
async function handleNotifyAll(req, res) {
  const { type, message, targets } = req.body;
  const batchId = generateUUID();
  
  // 1. Log the batch operation metadata in the DB
  await db.query("INSERT INTO batches (id, type, message) VALUES ($1, $2, $3)", [batchId, type, message]);
  
  // 2. Queue jobs to RabbitMQ
  for (const student of targets) {
    const jobId = `${batchId}:${student.id}`;
    const payload = {
      jobId,
      studentId: student.id,
      email: student.email,
      type,
      message
    };
    
    // Publish message with persistent flag for durability
    await rabbitChannel.sendToQueue('notification.delivery.queue', Buffer.from(JSON.stringify(payload)), {
      persistent: true
    });
  }
  
  return res.status(202).json({ success: true, batchId, status: "Accepted" });
}
```

#### Background Worker (Consumer)
```javascript
async function consumeNotificationJobs() {
  rabbitChannel.consume('notification.delivery.queue', async (msg) => {
    if (!msg) return;
    
    const job = JSON.parse(msg.content.toString());
    const { jobId, studentId, email, type, message } = job;
    
    try {
      // 1. Idempotency Check & Lock
      const lockAcquired = await db.query(
        "INSERT INTO delivery_locks (job_id, status) VALUES ($1, 'processing') ON CONFLICT DO NOTHING RETURNING 1",
        [jobId]
      );
      
      if (lockAcquired.rowCount === 0) {
        // Job already handled, acknowledge and skip
        rabbitChannel.ack(msg);
        return;
      }
      
      // 2. Send the Email/SMS
      await emailGateway.send({ to: email, subject: `New ${type} Alert`, body: message });
      
      // 3. Update status in Database
      await db.query(
        "INSERT INTO notifications (student_id, type, message, delivery_status, created_at) VALUES ($1, $2, $3, 'Sent', NOW())",
        [studentId, type, message]
      );
      
      // 4. Acknowledge message delivery
      rabbitChannel.ack(msg);
      
    } catch (error) {
      // Log failure and dead-letter/requeue job based on retry count
      await logger.error(`Job failed: ${jobId}`, error);
      
      if (shouldRequeue(msg)) {
        rabbitChannel.nack(msg, false, true); // Requeue
      } else {
        await db.query("UPDATE delivery_locks SET status = 'failed' WHERE job_id = $1", [jobId]);
        rabbitChannel.ack(msg); // Route to Dead-Letter Queue
      }
    }
  });
}
```

---

## Stage 6: Priority Inbox Theoretical Approach

Managing a real-time 'Top 10' priority list dynamically under a high-throughput event stream requires efficient data structures to prevent constant sorting operations.

### 6.1 Priority Weight Formulation
Each incoming notification is assigned a combined priority score $S$ calculated as:
$$S = W(\text{Type}) \times C + T(\text{Timestamp})$$
Where:
* $W(\text{Type})$ is the category weight: $\text{Placement} (30) > \text{Result} (20) > \text{Event} (10)$
* $C$ is a scaling constant.
* $T(\text{Timestamp})$ is the epoch time in seconds. Because newer timestamps take absolute precedence during tie-breaks, the timestamp value will dominate score calculations for identical types.

### 6.2 Data Structure: Bounded Min-Heap
To maintain the **Top K** (K = 10) elements, we use a **Min-Heap of size K**.

```
          [Min-Heap (Size K = 10)]
               (Priority: 25)  <-- Root (Lowest Priority of Top 10)
               /            \
         (Priority: 40)   (Priority: 35)
             /    \          /    \
           ...    ...      ...    ...
```

#### Insertion Algorithm:
1. **Initial Phase:** Insert the first 10 items into the heap. The time complexity is $O(K \log K)$.
2. **Streaming Phase:** For every new incoming notification:
   * Compare the score of the new notification with the root of the Min-Heap (which represents the minimum priority element currently in the Top 10 list).
   * **If $S_{\text{new}} \le S_{\text{root}}$:** Discard the new item immediately. It does not rank in the Top 10. (Time complexity: $O(1)$).
   * **If $S_{\text{new}} > S_{\text{root}}$:** Remove the root element (`extractMin`) and insert the new item (`insert`). (Time complexity: $O(\log K)$).
3. **Retrieval Phase:** To display the Priority Inbox, extract all elements from the Min-Heap and reverse them. (Time complexity: $O(K \log K)$).

Using this bounded min-heap strategy, the system operates in $O(\log K)$ space-time complexity rather than sorting the entire notification array ($O(N \log N)$), ensuring high performance under heavy loads.
