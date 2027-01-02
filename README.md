# CleanCity | Smart Waste Management System

**Smart Tracking for Cleaner Streets**

A MERN Stack based Smart Waste Management and Collection Tracking Platform developed as a Final Year Project (FYP).

CleanCity aims to improve urban waste management through digital complaint reporting, complaint tracking, administrative management, and organized waste collection workflows.

## Project Overview

CleanCity provides a centralized platform connecting citizens, administrators, and collection staff to improve waste reporting and collection management.

The platform is designed to support:

- Citizen registration and authentication
- Online waste complaint submission
- Complaint status tracking
- Image upload and secure image retrieval
- Admin complaint management
- Staff assignment and collection tracking
- Role-based dashboards
- Smart waste classification and location-based management (planned)

## Technology Stack

**Frontend**
- React 18
- Vite 5
- JavaScript (JSX)
- Tailwind CSS 3
- React Router DOM 6
- Lucide React

**Backend**
- Node.js
- Express.js
- MongoDB
- Mongoose
- JWT Authentication
- bcryptjs
- Multer
- Sharp

**Planned Integrations**
- Leaflet
- OpenStreetMap
- OSRM
- Socket.IO
- AI-based waste classification

## Core Features

### Citizen Module
- User registration and login
- Profile management
- Submit waste complaints
- Capture complaint coordinates with GPS and detect a readable address
- Upload complaint images
- View submitted complaints
- Track complaint status

### Admin Module
- Admin authentication
- Complaint management
- Complaint assignment
- User management
- Complaint statistics and analytics

### Collection Staff Module
- Staff authentication
- View assigned complaints
- Update collection progress
- Manage complaint status

### Security
- Password hashing with bcrypt
- JWT-based authentication
- Role-based access control
- Protected API routes
- Image upload validation
- Secure complaint image retrieval

## Project Structure

```text
CleanCity/
├── public/
├── src/
│   ├── components/
│   │   ├── auth/
│   │   ├── dashboard/
│   │   ├── forms/
│   │   ├── layout/
│   │   └── ui/
│   ├── context/
│   ├── config/
│   ├── data/
│   ├── pages/
│   │   ├── public/
│   │   ├── citizen/
│   │   ├── admin/
│   │   └── staff/
│   ├── services/
│   └── utils/
├── server/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── scripts/
│   └── utils/
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## Installation and Setup

### 1. Clone Repository

```bash
git clone https://github.com/RootedAsad/CleanCity-Smart-Waste-Management-System.git
cd CleanCity-Smart-Waste-Management-System
```

### 2. Install Frontend Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create the required environment files using the provided `.env.example` templates.

Configure MongoDB connection, JWT secret, server port, and frontend API URL according to the project configuration.

Never commit actual environment files or secret credentials.

### 4. Install Backend Dependencies

```bash
cd server
npm install
```

### 5. Start Backend

```bash
npm start
```

### 6. Start Frontend

Open another terminal in the project root:

```bash
npm run dev
```

Frontend development server:

`http://localhost:5173`

## Development Status

CleanCity is under active development.

**Implemented**
- React frontend and role-based dashboard layouts
- Express backend
- MongoDB user and complaint models
- JWT authentication
- Password hashing
- Role-based authorization
- Complaint submission and tracking
- Complaint image upload and retrieval
- Basic admin analytics
- Staff complaint assignment and status updates

**In Development / Planned**
- Advanced assignment and collection workflow
- Collection teams management
- GPS and interactive maps
- AI waste image classification
- Duplicate complaint detection
- OSRM route optimization
- Real-time notifications with Socket.IO
- Advanced analytics and reporting
- Automated testing
- Production deployment

## Project Roadmap

1. Backend stabilization and security improvements
2. Complaint workflow enhancement
3. Staff and team management
4. Assignment and collection verification
5. GPS and interactive mapping
6. AI-based waste classification
7. Route planning and optimization
8. Real-time notification system
9. Analytics and reporting
10. Testing and deployment

## Developer

**RootedAsad**

GitHub: https://github.com/RootedAsad

LinkedIn: https://www.linkedin.com/in/rootedasad/



---

**CleanCity | Building Smarter Waste Management for Cleaner Communities.**