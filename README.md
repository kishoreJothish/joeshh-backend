# Joeshh Fitness — Backend API

Node.js + Express + MongoDB backend for the Joeshh Fitness website.

---

## 📁 Project Structure

```
joeshh-backend/
├── config/
│   └── db.js                 # MongoDB connection
├── controllers/
│   ├── authController.js     # Register, login, profile logic
│   └── contactController.js  # Contact form logic
├── middleware/
│   ├── auth.js               # JWT protect + role restrict
│   └── errorHandler.js       # Global error & 404 handlers
├── models/
│   ├── User.js               # User schema (with password hashing)
│   └── Contact.js            # Contact form submission schema
├── routes/
│   ├── auth.js               # /api/auth/*
│   └── contact.js            # /api/contact/*
├── .env.example              # Environment variable template
├── .gitignore
├── package.json
└── server.js                 # App entry point
```

---

## 🚀 Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Set up environment variables
```bash
cp .env.example .env
# Then edit .env with your actual values
```

### 3. Start MongoDB
- **Local:** make sure MongoDB is running (`mongod`)
- **Atlas:** paste your connection string into `MONGO_URI` in `.env`

### 4. Run the server
```bash
# Development (auto-restart on save)
npm run dev

# Production
npm start
```

The API will be available at `http://localhost:5000`

---

## 🔐 Environment Variables

| Variable         | Description                              | Example                          |
|------------------|------------------------------------------|----------------------------------|
| `PORT`           | Server port                              | `5000`                           |
| `NODE_ENV`       | Environment                              | `development` / `production`     |
| `MONGO_URI`      | MongoDB connection string                | `mongodb://localhost:27017/joeshh` |
| `JWT_SECRET`     | Secret key for signing JWTs             | (long random string)             |
| `JWT_EXPIRES_IN` | JWT expiry duration                      | `7d`                             |
| `CLIENT_URL`     | Allowed CORS origin(s), comma-separated | `http://localhost:3000`          |

Generate a strong JWT secret:
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

---

## 📡 API Reference

### Health Check
```
GET /api/health
```

---

### Auth Routes — `/api/auth`

#### Register
```
POST /api/auth/register
```
**Body:**
```json
{
  "firstName": "Joe",
  "lastName": "Smith",
  "email": "joe@example.com",
  "password": "Secret123",
  "phone": "+91 98765 43210",         // optional
  "interestedIn": "Personal Training" // optional
}
```
**Response:** `201` with `{ token, user }`

---

#### Login
```
POST /api/auth/login
```
**Body:**
```json
{ "email": "joe@example.com", "password": "Secret123" }
```
**Response:** `200` with `{ token, user }`

---

#### Get Current User
```
GET /api/auth/me
Authorization: Bearer <token>
```
**Response:** `200` with `{ user }`

---

#### Update Profile
```
PUT /api/auth/update-profile
Authorization: Bearer <token>
```
**Body:** any of `firstName`, `lastName`, `phone`, `interestedIn`

---

#### Change Password
```
POST /api/auth/change-password
Authorization: Bearer <token>
```
**Body:**
```json
{ "currentPassword": "Secret123", "newPassword": "NewSecret456" }
```

---

#### Logout
```
POST /api/auth/logout
```
**Response:** `200` — client should discard the token

---

### Contact Routes — `/api/contact`

#### Submit Contact Form (Public)
```
POST /api/contact
```
**Body:**
```json
{
  "firstName": "Joe",
  "lastName": "Smith",
  "email": "joe@example.com",
  "phone": "+91 98765 43210",
  "interestedIn": "Free Trial Session",
  "message": "I'd love to start training!"
}
```
**Response:** `201` with confirmation

---

#### List Submissions (Admin only)
```
GET /api/contact?status=new&page=1&limit=20&search=joe
Authorization: Bearer <admin-token>
```

---

#### Update Submission Status (Admin only)
```
PATCH /api/contact/:id/status
Authorization: Bearer <admin-token>
```
**Body:** `{ "status": "replied" }` — one of: `new`, `read`, `replied`, `archived`

---

#### Delete Submission (Admin only)
```
DELETE /api/contact/:id
Authorization: Bearer <admin-token>
```

---

## 🗄️ Database Models

### User
| Field              | Type    | Notes                                      |
|--------------------|---------|--------------------------------------------|
| firstName          | String  | Required                                   |
| lastName           | String  | Required                                   |
| email              | String  | Required, unique, indexed                  |
| phone              | String  | Optional                                   |
| password           | String  | Hashed with bcrypt (hidden from queries)   |
| role               | String  | `member` (default) or `admin`              |
| membership.plan    | String  | `basic`, `pro`, `elite`, or `none`         |
| membership.isActive| Boolean | Whether membership is currently active     |
| interestedIn       | String  | From the contact form dropdown             |
| lastLogin          | Date    | Updated on each login                      |
| createdAt          | Date    | Auto (timestamps)                          |

### Contact
| Field       | Type     | Notes                                     |
|-------------|----------|-------------------------------------------|
| firstName   | String   | Required                                  |
| lastName    | String   | Required                                  |
| email       | String   | Required                                  |
| phone       | String   | Optional                                  |
| interestedIn| String   | Enum of service types                     |
| message     | String   | Max 1000 characters                       |
| status      | String   | `new` → `read` → `replied` / `archived`   |
| user        | ObjectId | Ref to User (if logged in when submitted) |
| ipAddress   | String   | Hidden from API responses, for spam only  |
| createdAt   | Date     | Auto                                      |

---

## 🛡️ Security Features

- **Helmet** — sets secure HTTP headers
- **CORS** — whitelist-based origin control
- **Rate limiting** — 100 req/15min general, 10 req/15min on auth, 5 msg/hour on contact
- **bcryptjs** — passwords hashed with 12 salt rounds
- **JWT** — stateless auth, configurable expiry
- **Input validation** — express-validator on all POST routes
- **Password hidden** — `select: false` on User.password field
- **Error normalization** — no stack traces leaked in production

---

## 🔧 Making a User an Admin

Run in MongoDB shell or Compass:
```js
db.users.updateOne(
  { email: "admin@joeshh.com" },
  { $set: { role: "admin" } }
)
```
