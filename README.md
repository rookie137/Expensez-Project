# ExpenseEZ - Expense Reimbursement System

A full-stack web application for managing expense reimbursements with role-based access control.

## 🚀 Features

- **Employee Features:**
  - Submit expense claims with receipt uploads
  - View personal expense history
  - Track approval status (Pending, Approved, Rejected)

- **Manager Features:**
  - Review pending expense claims
  - Approve or reject expenses
  - View all employee submissions

- **Authentication & Security:**
  - JWT-based authentication
  - Role-based access control (Employee/Manager)
  - Secure API endpoints

## 🛠 Tech Stack

### Backend
- **Django 4.2.7** - Web framework
- **Django REST Framework** - API development
- **JWT Authentication** - Token-based auth
- **SQLite** - Database (development)
- **Python 3.13** - Programming language

### Frontend
- **React 18** - UI framework
- **TypeScript** - Type safety
- **Vite** - Build tool and dev server
- **Zustand** - State management
- **React Router** - Client-side routing
- **Axios** - HTTP client

## 📋 Prerequisites

Make sure you have the following installed:
- **Python 3.8+**
- **Node.js 16+** and **npm**
- **Git**

## 🔧 Installation & Setup

### 1. Clone the Repository
```bash
git clone <repository-url>
cd expensez
```

### 2. Backend Setup

#### Navigate to backend directory
```bash
cd backend
```

#### Create virtual environment
```bash
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

#### Install dependencies
```bash
pip install -r requirements.txt
```

#### Run database migrations
```bash
python manage.py makemigrations
python manage.py migrate
```

#### Create test users and sample data
```bash
python manage.py create_test_users
```

#### Start the backend server
```bash
python manage.py runserver
```

The backend API will be available at `http://127.0.0.1:8000`

### 3. Frontend Setup

#### Open a new terminal and navigate to frontend directory
```bash
cd frontend
```

#### Install dependencies
```bash
npm install
```

#### Start the development server
```bash
npm run dev
```

The frontend will be available at `http://localhost:5173`

## 👥 Test Credentials

The application comes with pre-created test accounts:

### Manager Account
- **Username:** `admin`
- **Password:** `admin123`
- **Access:** Manager dashboard with approval capabilities

### Employee Accounts
- **Username:** `employee` | **Password:** `employee123`
- **Username:** `jane` | **Password:** `jane123`
- **Access:** Employee dashboard with expense submission

## 🎯 Usage Guide

### For Employees:
1. Login with employee credentials
2. View your expense dashboard
3. Click "Submit New Expense" to create a new claim
4. Fill in expense details and upload receipt (optional)
5. Track status changes in your dashboard

### For Managers:
1. Login with manager credentials
2. View pending expense approvals
3. Review expense details and receipts
4. Approve or reject expenses with one click
5. Expenses disappear from pending list after action

## 📁 Project Structure

```
expensez/
├── backend/                 # Django backend
│   ├── accounts/           # User management app
│   ├── expenses/           # Expense management app
│   ├── expensez_backend/   # Main Django project
│   ├── manage.py
│   └── requirements.txt
├── frontend/               # React frontend
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── store/         # Zustand stores
│   │   └── App.tsx        # Main app component
│   ├── package.json
│   └── vite.config.ts
└── README.md
```

## 🔌 API Endpoints

### Authentication
- `POST /api/token/` - User login
- `POST /api/token/refresh/` - Refresh access token
- `POST /api/register/` - User registration

### Employee Endpoints
- `GET /api/expenses/` - List user's expenses
- `POST /api/expenses/` - Create new expense

### Manager Endpoints
- `GET /api/manager/pending-expenses/` - List pending expenses
- `PATCH /api/manager/expenses/<id>/` - Update expense status

## 🧪 Testing the Application

1. **Start both servers** (backend on :8000, frontend on :5173)
2. **Login as Employee:**
   - Submit a new expense with receipt
   - Verify it appears in your dashboard as "Pending"
3. **Login as Manager:**
   - See the pending expense in manager dashboard
   - Approve or reject the expense
4. **Login back as Employee:**
   - Verify the status has changed

## 🚀 Deployment Ready

The application is structured for easy deployment:
- Backend: Ready for platforms like Heroku, Railway, or DigitalOcean
- Frontend: Ready for Netlify, Vercel, or similar static hosting
- Database: Easily configurable for PostgreSQL in production

## 🔒 Security Features

- JWT token authentication with refresh mechanism
- Role-based access control
- CORS configuration for cross-origin requests
- Input validation and sanitization
- Secure file upload handling

## 📝 Sample Data

The application includes sample expenses for testing:
- Approved expenses (Uber ride)
- Pending expenses (Starbucks coffee, Amazon supplies)
- Rejected expenses (Restaurant meal)

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

---

**ExpenseEZ** - Making expense management simple and efficient! 💼✨
