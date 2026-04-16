# AutoFinance Setup Guide

## 🎯 Conversion Complete!

Your AutoFinance app has been successfully converted from a vanilla HTML/CSS/JS app to a modern **React + Node.js stack** with the following architecture:

- **Frontend**: React 18 with Vite, React Router, Zustand
- **Backend**: Fastify with PostgreSQL
- **Authentication**: JWT-based authentication
- **Database**: PostgreSQL with complete schema

---

## 🔧 Installation & Setup

### Step 1: Install PostgreSQL

If you don't have PostgreSQL installed:
1. Download from: https://www.postgresql.org/download/
2. Install with default settings
3. Note your password for the `postgres` user

### Step 2: Create Database

Open PowerShell and create the database:

```powershell
createdb autofinance
```

If that doesn't work, use:
```powershell
psql -U postgres -c "CREATE DATABASE autofinance;"
```

### Step 3: Import Database Schema

```powershell
cd c:\Users\siddh\OneDrive\Desktop\FINONMOB\server
psql -d autofinance -f database.sql
```

This creates all necessary tables for loans, EMI, payments, etc.

### Step 4: Setup Backend

```powershell
cd c:\Users\siddh\OneDrive\Desktop\FINONMOB\server
npm install
```

Create `.env` file in the `server` folder:
```env
DATABASE_URL=postgresql://postgres:your_password@localhost:5432/autofinance
JWT_SECRET=your_secret_key_here_change_in_production
PORT=3000
NODE_ENV=development
```

### Step 5: Setup Frontend

```powershell
cd c:\Users\siddh\OneDrive\Desktop\FINONMOB\client
npm install
```

### Step 6: Start Development

**Option A - Run separately (easier for debugging):**

Terminal 1 (Backend):
```powershell
cd c:\Users\siddh\OneDrive\Desktop\FINONMOB\server
npm run dev
```

Terminal 2 (Frontend):
```powershell
cd c:\Users\siddh\OneDrive\Desktop\FINONMOB\client
npm run dev
```

**Option B - Run both together:**

First install npm-run-all globally:
```powershell
npm install -g npm-run-all
```

Then from root directory:
```powershell
cd c:\Users\siddh\OneDrive\Desktop\FINONMOB
npm run dev
```

---

## 🌐 Access the App

- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:3000
- **API Health Check**: http://localhost:3000/api/health

### Default Credentials

- **Firm Name**: Demo
- **Password**: admin

---

## 📱 Project Structure Explained

```
FINONMOB/
├── client/                    # React Frontend
│   ├── src/
│   │   ├── pages/
│   │   │   ├── LoginPage.jsx    # Authentication page
│   │   │   ├── Dashboard.jsx    # Main dashboard with loan list
│   │   │   ├── CreateLoan.jsx   # Create new loan form
│   │   │   ├── LoanDetails.jsx  # View loan & EMI details
│   │   │   └── Payments.jsx     # Payment history
│   │   ├── api.js              # Axios HTTP client
│   │   ├── store.js            # Zustand state management
│   │   └── App.jsx             # Main app with routing
│   └── vite.config.js          # Vite configuration
│
├── server/                    # Fastify Backend
│   ├── src/
│   │   ├── routes/
│   │   │   ├── auth.js         # Login/Register endpoints
│   │   │   ├── loans.js        # Loan CRUD endpoints
│   │   │   ├── emi.js          # EMI schedule endpoints
│   │   │   └── payments.js     # Payment endpoints
│   │   ├── db.js               # PostgreSQL connection pool
│   │   └── index.js            # Fastify server setup
│   ├── database.sql            # Database schema
│   └── .env.example            # Environment variables template
│
└── www/                        # Old static files (legacy)
```

---

## 🔌 API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - New firm registration
- `GET /api/auth/verify` - Verify JWT token

### Loans
- `GET /api/loans` - Get all loans
- `POST /api/loans` - Create new loan
- `GET /api/loans/:loanId` - Get specific loan
- `PUT /api/loans/:loanId` - Update loan
- `DELETE /api/loans/:loanId` - Delete loan

### EMI Schedule
- `GET /api/emi/loan/:loanId` - Get EMI schedule
- `POST /api/emi/generate` - Generate EMI schedule (auto-called on loan creation)

### Payments
- `POST /api/payments` - Record EMI payment
- `GET /api/payments` - Get all payments
- `GET /api/payments/loan/:loanId` - Get payments for specific loan
- `POST /api/payments/partial` - Record partial payment

---

## 🚨 Troubleshooting

### Database Connection Error
```
Error: connect ECONNREFUSED 127.0.0.1:5432
```
**Solution**: 
- Make sure PostgreSQL is running
- Check DATABASE_URL in .env matches your setup
- Verify user and password are correct

### Port Already in Use
```
Error: listen EADDRINUSE: address already in use :::3000
```
**Solution**:
- Change PORT in server/.env to a different number (e.g., 3001)
- Or kill the process using the port:
  ```powershell
  Get-Process -Id ((Get-NetTCPConnection -LocalPort 3000)[0].OwningProcess) | Stop-Process
  ```

### CORS Error
Frontend can't talk to backend
**Solution**:
- Ensure backend is running on http://localhost:3000
- Check CORS is enabled in `server/src/index.js`
- Verify frontend API base URL in `client/src/api.js`

---

## 📝 Next Steps

1. **Customize Features**
   - Modify components in `client/src/pages/`
   - Add new pages by creating files in the pages folder
   - Update API calls in `client/src/api.js`

2. **Add More Features**
   - PDF receipt generation (already have jsPDF)
   - Excel export (already have xlsx)
   - SMS notifications
   - Email receipts

3. **Deployment**
   - Build frontend: `cd client && npm run build`
   - Host on Vercel, Netlify, or your own server
   - Deploy backend on Railway, Heroku, or AWS

---

## 🎓 Technology Guide

**React Components**
- Use functional components with hooks
- Use Zustand for global state management
- React Router v6 for navigation

**Fastify**
- All routes use JWT authentication
- Database queries use parameterized statements (SQL injection safe)
- Error handling with proper HTTP status codes

**PostgreSQL**
- Tables: firms, loans, emi_schedule, payments, partial_payments
- Relationships: loans → firms (1-to-many)
- Indexes on foreign keys for performance

---

## 📞 Support

For issues:
1. Check `.env` file configuration
2. Verify database schema: `psql -d autofinance -c "\dt"`
3. Check backend logs in terminal
4. Check browser console for frontend errors

---

**Happy coding! 🚀**
