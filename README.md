# 🏠 Hostel Room Expense Tracker

An industry-grade roommate expense tracking system built for 5 roommates living together. Track who paid, who owes whom, and settlement status on daily, weekly, and monthly basis.

## 👥 Team Members

| Name | Role |
|------|------|
| Muhammad Uzair | Developer / Admin |
| Ameer Hamza | Roommate |
| Abdul Rafay | Roommate |
| Abdul Rehman | Roommate |
| (You) | Roommate |

## ✨ Features

### Core Features
- 📊 **Dashboard** - Overview of total spending, recent expenses, and quick actions
- 💰 **Expense Management** - Add, edit, delete expenses with smart split options
- 👥 **Roommate Management** - Manage flatmates with role-based access
- 🤝 **Settlements** - Record and track payments between roommates
- 📈 **Reports & Analytics** - Daily, weekly, monthly reports with charts

### Expense Split Options
- **Equal Split** - Divide equally among all participants
- **Custom Split** - Specify exact amounts for each person
- **Percentage Split** - Split by percentage

### Advanced Features
- 🔍 Advanced filtering and search
- 📤 Export expenses to CSV
- 📱 Fully responsive design
- 🔐 Secure authentication (JWT)
- 📊 Visual charts and analytics

## 🛠️ Tech Stack

### Frontend
- **React 18** - UI library
- **Vite** - Build tool
- **Tailwind CSS** - Styling
- **React Router** - Navigation
- **Zustand** - State management
- **Recharts** - Charts and analytics
- **Lucide React** - Icons

### Backend
- **Node.js** - Runtime
- **Express.js** - Web framework
- **MongoDB** - Database
- **Mongoose** - ODM
- **JWT** - Authentication
- **bcryptjs** - Password hashing

## 📁 Project Structure

```
hostel-expense-tracker/
├── backend/
│   ├── config/
│   │   └── db.js              # Database connection
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── expenseController.js
│   │   ├── settlementController.js
│   │   ├── userController.js
│   │   └── dashboardController.js
│   ├── middlewares/
│   │   ├── auth.js
│   │   └── error.js
│   ├── models/
│   │   ├── User.js
│   │   ├── Expense.js
│   │   ├── Settlement.js
│   │   └── index.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── expenseRoutes.js
│   │   ├── settlementRoutes.js
│   │   ├── userRoutes.js
│   │   └── dashboardRoutes.js
│   ├── utils/
│   │   ├── calculations.js
│   │   └── validators.js
│   ├── server.js
│   └── package.json
│
├── Hostel-Expense-Tracker/
│   ├── src/
│   │   ├── components/
│   │   │   ├── common/
│   │   │   │   ├── Button.jsx
│   │   │   │   ├── Card.jsx
│   │   │   │   ├── Input.jsx
│   │   │   │   ├── Badge.jsx
│   │   │   │   └── Modal.jsx
│   │   │   ├── expenses/
│   │   │   │   ├── ExpenseCard.jsx
│   │   │   │   └── ExpenseForm.jsx
│   │   │   └── layout/
│   │   │       └── Layout.jsx
│   │   ├── pages/
│   │   │   ├── Login.jsx
│   │   │   ├── Register.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── ExpenseList.jsx
│   │   │   ├── Roommates.jsx
│   │   │   ├── Settlements.jsx
│   │   │   ├── Reports.jsx
│   │   │   └── Settings.jsx
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── store/
│   │   │   ├── authStore.js
│   │   │   ├── userStore.js
│   │   │   ├── expenseStore.js
│   │   │   ├── settlementStore.js
│   │   │   └── dashboardStore.js
│   │   ├── utils/
│   │   │   └── helpers.js
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.js
│
└── README.md
```

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ 
- MongoDB (local or Atlas)
- npm or yarn

### Backend Setup

1. Navigate to backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create `.env` file:
```bash
cp .env.example .env
```

4. Configure environment variables:
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/hostel-expense-tracker
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRE=7d
FRONTEND_URL=http://localhost:5173
```

5. Start the server:
```bash
npm run dev
```

### Frontend Setup

1. Navigate to frontend directory:
```bash
cd Hostel-Expense-Tracker
```

2. Install dependencies:
```bash
npm install
```

3. Start development server:
```bash
npm run dev
```

4. Open http://localhost:5173 in your browser

## 📡 API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login user |
| GET | `/api/auth/me` | Get current user |

### Users
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/users` | Get all users |
| POST | `/api/users` | Create user |
| GET | `/api/users/:id` | Get user by ID |
| PUT | `/api/users/:id` | Update user |
| DELETE | `/api/users/:id` | Delete user |
| PUT | `/api/users/:id/toggle-status` | Toggle user active status |

### Expenses
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/expenses` | Get all expenses (with filters) |
| POST | `/api/expenses` | Create expense |
| GET | `/api/expenses/:id` | Get expense by ID |
| PUT | `/api/expenses/:id` | Update expense |
| DELETE | `/api/expenses/:id` | Delete expense |
| GET | `/api/expenses/stats` | Get expense statistics |

### Settlements
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/settlements` | Get all settlements |
| POST | `/api/settlements` | Create settlement |
| GET | `/api/settlements/balance` | Get balance sheet |
| DELETE | `/api/settlements/:id` | Delete settlement |

### Dashboard
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/dashboard/stats` | Get dashboard statistics |
| GET | `/api/dashboard/monthly-comparison` | Get monthly comparison |

## 📊 Database Schema

### User Schema
```javascript
{
  name: String,          // Required
  email: String,         // Required, unique
  password: String,      // Required
  role: String,          // 'admin' or 'user', default: 'user'
  isActive: Boolean,     // default: true
  phone: String,         // Optional
  createdAt: Date
}
```

### Expense Schema
```javascript
{
  title: String,         // Required
  description: String,
  amount: Number,        // Required
  paidBy: ObjectId,      // Reference to User
  splitMethod: String,   // 'equal', 'custom', 'percentage'
  splitDetails: [{
    user: ObjectId,      // Reference to User
    share: Number,
    shareType: String    // 'amount' or 'percentage'
  }],
  category: String,      // food, groceries, rent, etc.
  date: Date,
  notes: String,
  createdBy: ObjectId,
  status: String         // 'pending', 'partial', 'settled'
}
```

### Settlement Schema
```javascript
{
  from: ObjectId,        // Reference to User (payer)
  to: ObjectId,          // Reference to User (payee)
  amount: Number,        // Required
  method: String,        // 'cash', 'bank_transfer', etc.
  date: Date,
  notes: String,
  recordedBy: ObjectId
}
```

## 🎨 UI Components

### Available Components
- **Button** - Primary, secondary, danger, outline, ghost variants
- **Input** - With label, error handling, disabled state
- **Card** - With header, body, footer sections
- **Badge** - Status badges with color variants
- **Modal** - Responsive modal with animations

### Usage Example
```jsx
import { Button, Card, Input, Badge, Modal } from './components/common';

<Card>
  <Card.Header>Title</Card.Header>
  <Card.Body>
    <Input label="Email" placeholder="Enter email" />
    <Badge variant="success">Active</Badge>
  </Card.Body>
  <Card.Footer>
    <Button variant="primary">Submit</Button>
  </Card.Footer>
</Card>
```

## 📱 Responsive Design

The application is fully responsive and works on:
- Mobile (< 640px)
- Tablet (640px - 1024px)
- Desktop (> 1024px)

## 🔒 Security Features

- JWT-based authentication
- Password hashing with bcrypt
- Protected routes
- Role-based access control
- Input validation and sanitization
- Error handling middleware

## 🧪 Testing

To test the application:

1. Register a new account
2. Add your roommates as users
3. Start adding expenses
4. Record settlements when paying back
5. Check reports for analytics

## 📈 Future Improvements

- [ ] Dark mode support
- [ ] Push notifications
- [ ] Mobile app (React Native)
- [ ] PDF export
- [ ] Multi-room support
- [ ] Offline mode
- [ ] AI-powered suggestions

## 📝 License

This project is for educational and personal use.

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

Built with ❤️ for the team

