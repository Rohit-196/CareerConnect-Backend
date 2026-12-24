# CareerConnect – Backend API

CareerConnect Backend is a RESTful API built using Node.js, Express.js, and MongoDB. It powers the CareerConnect job portal by handling user authentication, company management, job postings, job applications, and profile management.

The backend provides secure API endpoints for both job seekers and recruiters, enabling seamless communication between the frontend and database.

**Frontend Repository:** https://github.com/Rohit-196/CareerConnect-Frontend

**Backend Repository:** https://github.com/Rohit-196/CareerConnect-Backend

## 🚀 Features

### 🔐 Authentication & Authorization
- User registration and login.
- JWT-based authentication.
- Secure password hashing using bcrypt.
- HTTP-only cookie-based authentication.
- Role-based access for Students and Recruiters.
- Protected API routes.

### 👤 User Management
- Create and manage user profiles.
- Update profile information.
- Upload and update profile photos.
- Manage skills and user details.
- Upload and manage resumes.

### 🏢 Company Management
- Register and manage companies.
- Update company information.
- Upload company logos.
- Retrieve company details.

### 💼 Job Management
- Create and publish job postings.
- Retrieve available jobs.
- Search and filter job listings.
- Retrieve job details.
- Manage recruiter job postings.

### 📋 Application Management
- Apply for job opportunities.
- Retrieve user job applications.
- View applicants for posted jobs.
- Update application status.
- Manage job application records.

### ☁️ Additional Features
- MongoDB database integration using Mongoose.
- Cloudinary integration for file uploads.
- RESTful API architecture.
- CORS configuration.
- Centralized error handling.
- Secure environment variable configuration.

## 🛠️ Tech Stack

**Backend Technologies**
- Node.js
- Express.js 5
- JavaScript (ES6+)
- MongoDB
- Mongoose

**Authentication & Security**
- JSON Web Token (JWT)
- bcrypt
- Cookie Parser
- CORS
- Express Mongo Sanitize

**File Upload & Storage**
- Multer
- Cloudinary
- Data URI

**Development Tools**
- Git & GitHub
- VS Code
- Postman
- npm

**Deployment**
- Render (Backend Hosting)
- MongoDB Atlas (Database Hosting)
- Cloudinary (Media Storage)

## 📂 Project Structure

```text
CareerConnect-Backend/
│
├── controllers/
│   ├── userController.js
│   ├── companyController.js
│   ├── jobController.js
│   └── applicationController.js
│
├── middlewares/
│   └── isAuthenticated.js
│
├── models/
│   ├── User.js
│   ├── Company.js
│   ├── Job.js
│   └── Application.js
│
├── routes/
│   ├── userRoute.js
│   ├── companyRoute.js
│   ├── jobRoute.js
│   └── applicationRoute.js
│
├── utils/
│
├── .gitignore
├── index.js
├── package.json
├── package-lock.json
└── README.md
```

## ⚙️ Installation & Setup

Follow these steps to run the backend locally.

### 1. Clone the Repository

```bash
git clone https://github.com/Rohit-196/CareerConnect-Backend.git
```

### 2. Navigate to the Project Directory

```bash
cd CareerConnect-Backend
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env` file in the root directory and configure the following variables:

```env
PORT=8000

MONGO_URI=your_mongodb_connection_string

JWT_SECRET=your_jwt_secret

FRONTEND_URL=http://localhost:5173

CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
```

Replace the placeholder values with your actual credentials.

**Important:** Never upload your `.env` file or expose database credentials, JWT secrets, or Cloudinary API secrets on GitHub.

### 5. Start the Development Server

```bash
npm run dev
```

The backend will run at:

```text
http://localhost:8000
```

### 6. Start the Production Server Locally

```bash
npm start
```

## 🌐 API Endpoints

The backend provides the following API modules:

| Module | Base Endpoint | Description |
|---|---|---|
| User | `/api/v1/user` | Authentication and user profiles |
| Company | `/api/v1/company` | Company management |
| Job | `/api/v1/job` | Job posting and management |
| Application | `/api/v1/application` | Job applications |

**Base URL (Local):**

```text
http://localhost:8000
```

**Base URL (Production):**

```text
https://your-backend.onrender.com
```

For detailed request bodies, HTTP methods, and responses, refer to the respective route and controller files.

## 🗄️ Database

CareerConnect uses MongoDB Atlas as its cloud database and Mongoose for database modeling and operations.

The database manages:
- User information and authentication.
- Company details.
- Job postings.
- Job application records.

## ☁️ Deployment

The backend is deployed using Render, with MongoDB Atlas providing cloud database services.

**Deployment Configuration:**

1. Push the backend source code to GitHub.
2. Create a new Web Service on Render.
3. Connect the CareerConnect-Backend repository.
4. Configure the build and start commands.
5. Add the required environment variables in Render.
6. Configure MongoDB Atlas Network Access.
7. Set `FRONTEND_URL` to the deployed Vercel frontend URL.
8. Deploy the backend and verify the API.

**Render Configuration:**

| Setting | Value |
|---|---|
| Runtime | Node |
| Build Command | `npm install` |
| Start Command | `npm start` |

## 🧪 API Testing

API endpoints can be tested using Postman.

Testing includes:
- User registration and login.
- Authentication and authorization.
- Profile updates.
- Company creation and updates.
- Job creation and retrieval.
- Job applications and status updates.
- File upload functionality.

## 📚 Learning Outcomes

Through this project, I gained practical experience in:

- Building RESTful APIs using Express.js.
- Managing MongoDB databases with Mongoose.
- Implementing JWT authentication.
- Creating authentication and authorization middleware.
- Performing CRUD operations.
- Integrating Cloudinary for file uploads.
- Managing environment variables.
- Connecting React frontend with backend APIs.
- Deploying backend applications using Render.

## 👨‍💻 Author

**Rohit Bhoi**

MERN Stack Developer | React.js Developer

- GitHub: https://github.com/Rohit-196
- LinkedIn: https://linkedin.com/in/rohitbhoi8308

---

⭐ If you find this project useful, consider giving it a star!
