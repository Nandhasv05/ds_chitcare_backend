# 💰 DS ChitCare Backend

### 🚀 TypeScript REST API Backend for Chit Fund Management

A scalable backend API developed for managing **Chit Fund / RD Fund operations**, including customers, agents, collections, authentication and financial transactions.

Built with **Node.js, TypeScript, Express.js and MySQL**.

---

## 🛠️ Tech Stack

<p align="center">

<img src="https://skillicons.dev/icons?i=nodejs,typescript,express,mysql,git,github" />

</p>

### Backend

* Node.js
* TypeScript
* Express.js
* REST API
* JWT Authentication
* MySQL
* ESLint

### Development Tools

* Git
* GitHub
* Postman
* npm
* VS Code

---

# ✨ Features

### 🔐 Authentication

* User Login
* JWT Authentication
* Token Validation
* Role-Based Access

### 👥 Customer Management

* Create Customer
* Update Customer
* Customer Details
* Customer Search
* Customer Status Management

### 🤝 Agent Management

* Agent Registration
* Agent Management
* Agent-Customer Mapping
* Agent Collection Tracking

### 💰 Chit / RD Management

* Chit Plan Management
* RD Account Management
* Installment Management
* Collection Management
* Payment Tracking

### 📊 Reports

* Collection Reports
* Customer Reports
* Agent Reports
* Payment Reports
* Transaction History

---

# 🏗️ Project Structure

```text
ds_chitcare_backend
│
├── src
│   ├── controllers
│   ├── routes
│   ├── services
│   ├── middleware
│   ├── models
│   ├── utils
│   └── config
│
├── .env.example
├── .gitignore
├── eslint.config.mjs
├── package.json
├── package-lock.json
└── tsconfig.json
```

> Folder names may vary depending on the current implementation.

---

# ⚙️ Installation

### 1. Clone the repository

```bash
git clone https://github.com/Nandhasv05/ds_chitcare_backend.git
```

### 2. Navigate to the project

```bash
cd ds_chitcare_backend
```

### 3. Install dependencies

```bash
npm install
```

### 4. Create environment file

```bash
cp .env.example .env
```

For Windows:

```bash
copy .env.example .env
```

### 5. Configure environment variables

Example:

```env
PORT=5000

DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=chitcare

JWT_SECRET=your_secret_key
```

---

# ▶️ Run the Project

### Development

```bash
npm run dev
```

### Build

```bash
npm run build
```

### Production

```bash
npm start
```

---

# 🔌 API Architecture

```text
Client
   │
   ▼
REST API
   │
   ▼
Express.js
   │
   ▼
Controllers
   │
   ▼
Services
   │
   ▼
MySQL Database
```

---

# 🔐 Authentication Flow

```text
Login
  │
  ▼
Validate Credentials
  │
  ▼
Generate JWT
  │
  ▼
Client Stores Token
  │
  ▼
Authorization Header
  │
  ▼
JWT Middleware
  │
  ▼
Protected API
```

---

# 🧪 API Testing

The APIs can be tested using:

* Postman
* Thunder Client
* REST Client

Example:

```http
POST /api/auth/login
```

```json
{
  "username": "example",
  "password": "example"
}
```

---

# 🔒 Environment Variables

Never commit sensitive credentials to GitHub.

Use:

```text
.env
```

for local secrets.

Commit only:

```text
.env.example
```

---

# 🚀 Future Improvements

* [ ] Swagger API Documentation
* [ ] Docker Support
* [ ] CI/CD Pipeline
* [ ] AWS Deployment
* [ ] Redis Caching
* [ ] Automated Testing
* [ ] API Rate Limiting
* [ ] Logging & Monitoring

---

# 👨‍💻 Developer

### Nandhakumar S V

Full Stack Developer specializing in:

```text
React
React Native
TypeScript
JavaScript
PHP
Node.js
MySQL
REST APIs
Payment Integrations
AWS
Docker
```

🌐 **Portfolio:** https://nandhakumarsvdev.netlify.app/

💼 **Freelance:** https://buildnexdev.in/

---

## ⭐ Support

If you find this project useful, consider giving it a ⭐ on GitHub.

<p align="center">

### 🚀 Built with TypeScript & Node.js

</p>
