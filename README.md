# Expense Tracker

A web-based expense tracking application with user authentication and cloud storage.

## Features

- 🔐 **User Authentication** - Secure login and registration with Firebase
- 💰 **Expense Management** - Add, edit, delete expenses easily
- 📊 **Category Breakdown** - Track spending by category
- 🔍 **Search & Filter** - Find expenses quickly
- 💾 **Cloud Storage** - All data synced across devices with Firestore
- 📱 **Responsive Design** - Works on desktop and mobile

## Setup

### Prerequisites
- Firebase Account (free at https://firebase.google.com)

### Installation

1. Clone the repository
```bash
git clone https://github.com/Alkamaliy/expense-tracker.git
cd expense-tracker
```

2. Open `index.html` in your browser

3. Configure Firebase:
   - Go to [Firebase Console](https://console.firebase.google.com)
   - Create a new project
   - Enable Authentication (Email/Password)
   - Create a Firestore Database
   - Copy your config from Project Settings
   - Replace the `firebaseConfig` in `app.js` with your actual config

4. Create an account and start tracking expenses!

## Technologies Used

- HTML5
- CSS3
- JavaScript (ES6+)
- Firebase Authentication
- Cloud Firestore

## Features Included

- ✅ User registration and login
- ✅ Add/delete expenses
- ✅ Search by description
- ✅ Filter by category
- ✅ Real-time statistics
- ✅ Category breakdown
- ✅ Clear all expenses
- ✅ Responsive mobile design

## License

MIT License
