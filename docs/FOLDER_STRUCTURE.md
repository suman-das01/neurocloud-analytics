# Final Folder Structure

```text
cloud-analytics-dashboard/
├── backend/
│   ├── controllers/
│   │   ├── analyticsController.js
│   │   ├── authController.js
│   │   └── revenueController.js
│   ├── middleware/
│   │   ├── auth.js
│   │   └── errorHandler.js
│   ├── models/
│   │   ├── Analytics.js
│   │   ├── Revenue.js
│   │   └── User.js
│   ├── routes/
│   │   ├── analytics.js
│   │   ├── auth.js
│   │   └── revenue.js
│   ├── services/
│   │   ├── analyticsService.js
│   │   ├── databaseService.js
│   │   ├── geminiService.js
│   │   └── socketService.js
│   ├── utils/
│   │   └── helpers.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── docs/
│   ├── API.md
│   ├── FOLDER_STRUCTURE.md
│   └── INSTALLATION.md
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── AssistantPanel.jsx
│   │   │   ├── AuthShell.jsx
│   │   │   ├── ChartsPanel.jsx
│   │   │   ├── EmptyState.jsx
│   │   │   ├── GlassCard.jsx
│   │   │   ├── Layout.jsx
│   │   │   ├── LoadingSkeleton.jsx
│   │   │   ├── Navbar.jsx
│   │   │   ├── ProtectedRoute.jsx
│   │   │   ├── RealtimeBridge.jsx
│   │   │   ├── Sidebar.jsx
│   │   │   ├── StatCard.jsx
│   │   │   ├── TablePanel.jsx
│   │   │   └── ToastContainer.jsx
│   │   ├── context/
│   │   │   ├── AuthContext.jsx
│   │   │   ├── DashboardContext.jsx
│   │   │   ├── ToastContext.jsx
│   │   │   └── UIContext.jsx
│   │   ├── hooks/
│   │   │   ├── useAnalytics.js
│   │   │   ├── useAuth.js
│   │   │   ├── useDashboard.js
│   │   │   ├── useToast.js
│   │   │   └── useUI.js
│   │   ├── pages/
│   │   │   ├── AnalyticsPage.jsx
│   │   │   ├── AssistantPage.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── DashboardPage.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   ├── NotFoundPage.jsx
│   │   │   ├── RegisterPage.jsx
│   │   │   └── RevenuePage.jsx
│   │   ├── services/
│   │   │   ├── analyticsService.js
│   │   │   ├── api.js
│   │   │   ├── authService.js
│   │   │   ├── revenueService.js
│   │   │   └── socket.js
│   │   ├── utils/
│   │   │   ├── constants.js
│   │   │   └── helpers.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   └── vite.config.js
├── .env.example
├── .gitignore
├── DEPLOYMENT.md
├── package.json
└── README.md
```
