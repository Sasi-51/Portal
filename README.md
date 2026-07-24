# MTIET AI & DS Department Portal
## Complete Full-Stack Application — Deployment Guide

---

## 📁 Project Structure
```
MTIET_Portal/
├── backend/          ← Node.js + Express + MongoDB API
│   ├── server.js
│   ├── package.json
│   ├── .env.example  ← Copy to .env and fill values
│   ├── config/
│   │   ├── db.js
│   │   └── cloudinary.js
│   ├── models/
│   │   └── index.js  ← All MongoDB models
│   ├── middleware/
│   │   └── auth.js
│   ├── routes/       ← All API endpoints
│   └── utils/
│       ├── email.js
│       └── seed.js
└── frontend/
    └── index.html    ← Complete single-file frontend
```

---

## 🚀 FREE Deployment (Step by Step)

### Step 1 — MongoDB Atlas (Free Database)
1. Go to **https://cloud.mongodb.com** → Sign up free
2. Create a **Free M0 cluster** (512MB, enough for a college department)
3. Click **Connect** → **Connect your application**
4. Copy the connection string — looks like:
   ```
   mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/
   ```
5. Replace `<username>` and `<password>` with your Atlas credentials

### Step 2 — Cloudinary (Free File Storage)
1. Go to **https://cloudinary.com** → Sign up free (25GB free)
2. From your dashboard, copy:
   - Cloud Name
   - API Key
   - API Secret

### Step 3 — Gmail App Password (Email)
1. Go to your Gmail → Settings → Security
2. Enable **2-Step Verification**
3. Click **App Passwords** → Select "Mail" → Generate
4. Copy the 16-character password (e.g. `xxxx xxxx xxxx xxxx`)

### Step 4 — Deploy Backend on Render.com (FREE)
1. Go to **https://render.com** → Sign up free
2. Click **New** → **Web Service**
3. Connect your GitHub repo (upload backend folder first)
   - OR use **Deploy from existing service** with manual deploy
4. Settings:
   - **Name:** mtiet-portal-api
   - **Runtime:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** Free
5. Add **Environment Variables** (click "Environment"):
   ```
   MONGO_URI        = mongodb+srv://...your Atlas URI...
   JWT_SECRET       = any_random_32_char_string
   JWT_EXPIRE       = 7d
   SMTP_HOST        = smtp.gmail.com
   SMTP_PORT        = 587
   SMTP_USER        = your_gmail@gmail.com
   SMTP_PASS        = your_16_char_app_password
   FROM_NAME        = MTIET AI & DS
   FROM_EMAIL       = your_gmail@gmail.com
   CLOUDINARY_CLOUD_NAME = your_cloud_name
   CLOUDINARY_API_KEY    = your_api_key
   CLOUDINARY_API_SECRET = your_api_secret
   CLIENT_URL       = https://your-frontend.netlify.app
   ADMIN_EMAIL      = admin@mtiet.edu.in
   ADMIN_PASSWORD   = Admin@MTIET2024
   HOD_EMAIL        = hod@mtiet.edu.in
   HOD_PASSWORD     = HOD@MTIET2024
   NODE_ENV         = production
   ```
6. Click **Create Web Service** — Render will give you a URL like:
   `https://mtiet-portal-api.onrender.com`

### Step 5 — Seed the Database
After Render deploys, open the **Shell** tab in Render and run:
```bash
npm run seed
```
This creates admin, HOD, faculty, and sample students.

### Step 6 — Deploy Frontend on Netlify (FREE)
1. Open `frontend/index.html` in a text editor
2. Find this line near the top of the API layer section:
   ```javascript
   const API_BASE = window.location.hostname === 'localhost'
     ? 'http://localhost:5000/api' : '/api';
   ```
3. Change the production URL to your Render URL:
   ```javascript
   const API_BASE = window.location.hostname === 'localhost'
     ? 'http://localhost:5000/api'
     : 'https://mtiet-portal-api.onrender.com/api';
   ```
4. Go to **https://app.netlify.com/drop**
5. Drag your `frontend/index.html` file into the browser
6. Netlify gives you a URL like: `https://amazing-name-123.netlify.app`

### Step 7 — Update CORS
Go back to Render → Environment Variables → Update:
```
CLIENT_URL = https://amazing-name-123.netlify.app
```
Click **Save** — Render restarts automatically.

---

## 🔑 Login Credentials (after seeding)

| Role    | Login ID             | Password         |
|---------|----------------------|------------------|
| Admin   | admin@mtiet.edu.in   | Admin@MTIET2024  |
| HOD     | hod@mtiet.edu.in     | HOD@MTIET2024    |
| Faculty | ranjith@mtiet.edu.in | Faculty@123      |
| Student | 24HR1A3001           | Student@123      |

---

## 🏃 Run Locally

```bash
# 1. Setup backend
cd backend
cp .env.example .env
# Fill in your .env values
npm install
npm run seed    # seed database
npm run dev     # starts on http://localhost:5000

# 2. Open frontend
# Just open frontend/index.html in your browser
# OR serve with any static server:
npx serve frontend
```

---

## 🌐 API Endpoints Reference

### Auth
| Method | Endpoint               | Access      |
|--------|------------------------|-------------|
| POST   | /api/auth/login        | Public      |
| POST   | /api/auth/register     | Admin/HOD   |
| GET    | /api/auth/me           | Any logged  |
| PUT    | /api/auth/updatepassword| Any logged |

### Students
| Method | Endpoint               | Access          |
|--------|------------------------|-----------------|
| GET    | /api/students          | Admin/HOD/Faculty|
| GET    | /api/students/me       | Student         |
| POST   | /api/students          | Admin/HOD       |
| PUT    | /api/students/:id      | Admin/HOD       |
| DELETE | /api/students/:id      | Admin           |

### Attendance
| Method | Endpoint                    | Access          |
|--------|-----------------------------|-----------------|
| GET    | /api/attendance/student/me  | Student         |
| POST   | /api/attendance/mark        | Faculty/HOD     |
| POST   | /api/attendance/qr/generate | Faculty/HOD     |
| POST   | /api/attendance/qr/scan     | Student         |
| GET    | /api/attendance/report      | Admin/HOD       |

### Results
| Method | Endpoint               | Access          |
|--------|------------------------|-----------------|
| GET    | /api/results/me        | Student         |
| GET    | /api/results/:studentId| Faculty/HOD     |
| POST   | /api/results           | Faculty/HOD     |

### Events
| Method | Endpoint                  | Access      |
|--------|---------------------------|-------------|
| GET    | /api/events               | Public      |
| POST   | /api/events               | Faculty/HOD |
| PUT    | /api/events/:id/approve   | HOD/Admin   |
| POST   | /api/events/:id/register  | Student     |

### Admissions
| Method | Endpoint                    | Access    |
|--------|-----------------------------|-----------|
| GET    | /api/admissions             | Admin/HOD |
| POST   | /api/admissions             | Public    |
| PUT    | /api/admissions/:id/approve | HOD/Admin |
| PUT    | /api/admissions/:id/reject  | HOD/Admin |

---

## ⚡ Real-Time Events (Socket.io)

| Event                  | Direction         | Triggered when                    |
|------------------------|-------------------|-----------------------------------|
| attendance_updated     | Server → Student  | Faculty marks attendance          |
| result_published       | Server → Student  | Results uploaded                  |
| broadcast_notification | Server → All      | Admin sends announcement          |
| student_scanned        | Server → Faculty  | Student scans QR code             |
| new_complaint          | Server → Admin    | Student files complaint           |
| placement_update       | Server → Student  | Placement record updated          |
| new_announcement       | Server → All      | New announcement posted           |

---

## 🛡️ Features Summary

| Feature                | Status   | Notes                        |
|------------------------|----------|------------------------------|
| Student login          | ✅ Live  | JWT auth, session restore    |
| Faculty login          | ✅ Live  | JWT auth                     |
| HOD login              | ✅ Live  | JWT auth + role guards       |
| Admin login            | ✅ Live  | Full CRUD access             |
| Attendance marking     | ✅ Live  | Per class, real-time         |
| QR attendance          | ✅ Live  | Token expires in 2 hours     |
| Results publishing     | ✅ Live  | Auto SGPA calc + email       |
| Admission form         | ✅ Live  | Email confirmation sent      |
| Admission approval     | ✅ Live  | Email notification           |
| Alumni directory       | ✅ Live  | Batch filter                 |
| Complaint filing       | ✅ Live  | Real-time admin alert        |
| Student feedback       | ✅ Live  | Anonymous option             |
| Placement tracking     | ✅ Live  | CSV export                   |
| Internship tracking    | ✅ Live  | Student + admin view         |
| Bulk email             | ✅ Live  | Nodemailer SMTP              |
| Event management       | ✅ Live  | Approval workflow            |
| Announcements          | ✅ Live  | Real-time broadcast          |
| File uploads           | ✅ Live  | Cloudinary storage           |
| Real-time updates      | ✅ Live  | Socket.io                    |
| Notifications          | ✅ Live  | Per user + broadcast         |
| PDF export             | ✅ Live  | Browser print-to-PDF         |
| CSV export             | ✅ Live  | Direct download              |
| ID card download       | ✅ Live  | SVG → PNG export             |
| Resume builder         | ✅ Live  | Print-to-PDF                 |
| Certificate gen        | ✅ Live  | Print-to-PDF                 |
| Offline fallback       | ✅ Live  | Demo data if backend down    |

---

## 💰 Cost Summary (All FREE tiers)

| Service        | Provider   | Free Tier               |
|----------------|------------|-------------------------|
| Database       | MongoDB Atlas | 512MB / shared cluster|
| Backend        | Render.com | 750 hrs/month free      |
| Frontend       | Netlify    | Unlimited static sites  |
| File Storage   | Cloudinary | 25GB free               |
| Email          | Gmail SMTP | 500 emails/day          |
| **Total**      |            | **₹0 / month**          |

> ⚠️ Render free tier spins down after 15 min inactivity.
> First request after sleep takes ~30 seconds to wake up.
> Upgrade to Render Starter ($7/mo) for always-on.

---

## 📞 Support
Department of AI & Data Science
Mother Theresa Institute of Engineering & Technology
Palamaner, Chittoor, AP — 517408
hod.aids@mtiet.edu.in
