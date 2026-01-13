// Firebase Configuration
// IMPORTANT: Replace with your Firebase config from Firebase Console
const firebaseConfig = {
    apiKey: "YOUR_API_KEY",
    authDomain: "YOUR_AUTH_DOMAIN",
    projectId: "YOUR_PROJECT_ID",
    storageBucket: "YOUR_STORAGE_BUCKET",
    messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
    appId: "YOUR_APP_ID"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();

// Authentication Functions
function toggleForms() {
    document.getElementById('loginForm').classList.toggle('active');
    document.getElementById('registerForm').classList.toggle('active');
}

// Login
document.getElementById('loginFormElement').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    const errorDiv = document.getElementById('loginError');

    try {
        errorDiv.classList.remove('show');
        await auth.signInWithEmailAndPassword(email, password);
    } catch (error) {
        showError(errorDiv, error.message);
    }
});

// Register
document.getElementById('registerFormElement').addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('registerName').value;
    const email = document.getElementById('registerEmail').value;
    const password = document.getElementById('registerPassword').value;
    const passwordConfirm = document.getElementById('registerPasswordConfirm').value;
    const errorDiv = document.getElementById('registerError');

    if (password !== passwordConfirm) {
        showError(errorDiv, 'Passwords do not match');
        return;
    }

    try {
        errorDiv.classList.remove('show');
        const userCredential = await auth.createUserWithEmailAndPassword(email, password);
        
        // Save user profile
        await db.collection('users').doc(userCredential.user.uid).set({
            name: name,
            email: email,
            createdAt: new Date()
        });
        
        // Update display name
        await userCredential.user.updateProfile({ displayName: name });
    } catch (error) {
        showError(errorDiv, error.message);
    }
});

// Logout
document.getElementById('logoutBtn').addEventListener('click', async () => {
    await auth.signOut();
});

function showError(element, message) {
    element.textContent = message;
    element.classList.add('show');
}

// Auth State Change
auth.onAuthStateChanged((user) => {
    const authContainer = document.getElementById('authContainer');
    const appContainer = document.getElementById('appContainer');

    if (user) {
        // User is logged in
        authContainer.style.display = 'none';
        appContainer.style.display = 'block';
        document.getElementById('userName').textContent = `Welcome, ${user.displayName || user.email}`;
        
        if (!window.tracker) {
            tracker = new ExpenseTracker(user.uid);
        }
    } else {
        // User is logged out
        authContainer.style.display = 'flex';
        appContainer.style.display = 'none';
        document.getElementById('loginFormElement').reset();
        document.getElementById('registerFormElement').reset();
    }
});

// Expense Tracker Application
class ExpenseTracker {
    constructor(userId) {
        this.userId = userId;
        this.expenses = [];
        this.setupEventListeners();
        this.setTodayDate();
        this.loadExpensesFromFirebase();
    }

    // Setup Event Listeners
    setupEventListeners() {
        const form = document.getElementById('expenseForm');
        const clearBtn = document.getElementById('clearBtn');
        const searchInput = document.getElementById('searchInput');
        const filterCategory = document.getElementById('filterCategory');

        form.addEventListener('submit', (e) => this.addExpense(e));
        clearBtn.addEventListener('click', () => this.clearAll());
        searchInput.addEventListener('input', () => this.render());
        filterCategory.addEventListener('change', () => this.render());
    }

    // Set today's date as default
    setTodayDate() {
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('date').value = today;
    }

    // Load expenses from Firestore
    loadExpensesFromFirebase() {
        db.collection('expenses')
            .where('userId', '==', this.userId)
            .orderBy('date', 'desc')
            .onSnapshot((snapshot) => {
                this.expenses = [];
                snapshot.forEach((doc) => {
                    this.expenses.push({ id: doc.id, ...doc.data() });
                });
                this.render();
            });
    }

    // Add new expense to Firestore
    addExpense(e) {
        e.preventDefault();

        const amount = parseFloat(document.getElementById('amount').value);
        const category = document.getElementById('category').value;
        const date = document.getElementById('date').value;
        const description = document.getElementById('description').value;

        if (!amount || !category || !date) {
            alert('Please fill in all required fields');
            return;
        }

        db.collection('expenses').add({
            userId: this.userId,
            amount,
            category,
            date,
            description,
            createdAt: new Date()
        }).then(() => {
            this.resetForm();
        }).catch((error) => {
            console.error('Error adding expense:', error);
            alert('Failed to add expense. Please try again.');
        });
    }

    // Delete expense from Firestore
    deleteExpense(id) {
        if (confirm('Are you sure you want to delete this expense?')) {
            db.collection('expenses').doc(id).delete().catch((error) => {
                console.error('Error deleting expense:', error);
                alert('Failed to delete expense. Please try again.');
            });
        }
    }

    // Clear all expenses from Firestore
    clearAll() {
        if (confirm('Are you sure you want to delete ALL expenses? This cannot be undone!')) {
            const batch = db.batch();
            
            this.expenses.forEach((expense) => {
                batch.delete(db.collection('expenses').doc(expense.id));
            });

            batch.commit().catch((error) => {
                console.error('Error clearing expenses:', error);
                alert('Failed to clear expenses. Please try again.');
            });
        }
    }

    // Reset form
    resetForm() {
        document.getElementById('expenseForm').reset();
        this.setTodayDate();
    }

    // Get filtered expenses
    getFilteredExpenses() {
        const searchInput = document.getElementById('searchInput').value.toLowerCase();
        const filterCategory = document.getElementById('filterCategory').value;

        return this.expenses.filter(expense => {
            const matchesSearch = expense.description.toLowerCase().includes(searchInput);
            const matchesCategory = !filterCategory || expense.category === filterCategory;
            return matchesSearch && matchesCategory;
        });
    }

    // Calculate total amount
    calculateTotal() {
        return this.getFilteredExpenses().reduce((sum, exp) => sum + exp.amount, 0);
    }

    // Calculate category summary
    getCategorySummary() {
        const summary = {};
        this.getFilteredExpenses().forEach(expense => {
            summary[expense.category] = (summary[expense.category] || 0) + expense.amount;
        });
        return summary;
    }

    // Format currency
    formatCurrency(amount) {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD'
        }).format(amount);
    }

    // Format date
    formatDate(dateString) {
        const options = { year: 'numeric', month: 'short', day: 'numeric' };
        return new Date(dateString).toLocaleDateString('en-US', options);
    }

    // Get emoji for category
    getCategoryEmoji(category) {
        const emojis = {
            'Food': '🍔',
            'Transport': '🚗',
            'Entertainment': '🎬',
            'Utilities': '💡',
            'Health': '🏥',
            'Shopping': '🛍️',
            'Other': '📌'
        };
        return emojis[category] || '📌';
    }

    // Render the entire app
    render() {
        this.renderExpenses();
        this.renderStats();
        this.renderCategorySummary();
    }

    // Render expenses list
    renderExpenses() {
        const expensesList = document.getElementById('expensesList');
        const filtered = this.getFilteredExpenses();

        if (filtered.length === 0) {
            expensesList.innerHTML = '<p class="empty-message">No expenses found</p>';
            return;
        }

        expensesList.innerHTML = filtered.map(expense => `
            <div class="expense-item">
                <div class="expense-details">
                    <div class="expense-header">
                        <span class="category-badge">${this.getCategoryEmoji(expense.category)} ${expense.category}</span>
                        <span class="expense-amount">${this.formatCurrency(expense.amount)}</span>
                    </div>
                    ${expense.description ? `<div class="expense-description">${expense.description}</div>` : ''}
                    <div class="expense-date">${this.formatDate(expense.date)}</div>
                </div>
                <button class="btn-delete" onclick="tracker.deleteExpense('${expense.id}')">Delete</button>
            </div>
        `).join('');
    }

    // Render statistics
    renderStats() {
        const total = this.calculateTotal();
        const count = this.getFilteredExpenses().length;

        document.getElementById('totalAmount').textContent = this.formatCurrency(total);
        document.getElementById('totalCount').textContent = count;
    }

    // Render category summary
    renderCategorySummary() {
        const summary = this.getCategorySummary();
        const summaryDiv = document.getElementById('categorySummary');

        if (Object.keys(summary).length === 0) {
            summaryDiv.innerHTML = '<p class="empty-message">Add expenses to see category breakdown</p>';
            return;
        }

        summaryDiv.innerHTML = Object.entries(summary)
            .sort((a, b) => b[1] - a[1])
            .map(([category, amount]) => `
                <div class="category-card">
                    <h4>${this.getCategoryEmoji(category)} ${category}</h4>
                    <div class="category-amount">${this.formatCurrency(amount)}</div>
                </div>
            `).join('');
    }
}

let tracker;