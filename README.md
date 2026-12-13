# Hotel Booking System – Full Stack

A full-stack Hotel Booking System developed using React.js, Python Flask, and MySQL. The application allows users to explore hotels, book rooms, verify their email using OTP, reset passwords, and make secure online payments using Razorpay.

## 🚀 Features

### User Features
- User Registration and Login
- Email OTP Verification
- Forgot Password with Email OTP
- Browse Available Rooms
- Search and Filter Hotels
- View Room Details
- Book Hotel Rooms
- Razorpay Online Payment Integration
- View My Bookings
- View Payment Status
- User Profile Management

### Admin Features
- Admin Login
- Main Admin and Sub Admin Roles
- Admin Dashboard with Dynamic Statistics
- Manage Rooms
- Manage Bookings
- Manage Users
- Manage Admins
- View Booking and Payment Details

### Payment Features
- Razorpay Payment Gateway Integration
- Secure Payment Verification
- Server-Side Payment Signature Validation
- Payment Status Tracking
- Booking Confirmation After Successful Payment

## 🛠️ Technologies Used

**Frontend**
- React.js
- JavaScript
- HTML5
- CSS3
- Bootstrap

**Backend**
- Python
- Flask
- REST APIs
- Flask Sessions

**Database**
- MySQL

**Integrations**
- Gmail SMTP for Email OTP
- Razorpay Payment Gateway

**Tools**
- Visual Studio Code
- MySQL Workbench
- Git
- GitHub
- Postman

## 📂 Project Structure

```text
Hotel-Booking-System/
│
├── Backend/
│   ├── app.py
│   ├── requirements.txt
│   ├── .env
│   └── ...
│
├── Hotel-Management-System-Frontend-project-main/
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── ...
│
├── HBS.sql
├── README.md
└── .gitignore
```

## ⚙️ Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/poojithasiliveru/HB-HM-FullStack.git
```

```bash
cd HB-HM-FullStack
```

### 2. Database Setup

1. Open MySQL Workbench.
2. Start MySQL Server.
3. Open and execute `HBS.sql`.
4. Verify that the `hotel_management` database and required tables are created.

For an existing database, execute the required database update SQL scripts provided with the project.

### 3. Backend Setup

Open the Backend folder:

```bash
cd Backend
```

Create a virtual environment:

```bash
python -m venv venv
```

Activate the virtual environment on Windows:

```bash
venv\Scripts\activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

### 4. Environment Configuration

Create or update the `.env` file inside the Backend folder.

```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=YOUR_MYSQL_PASSWORD
DB_NAME=hotel_management

FLASK_SECRET_KEY=YOUR_RANDOM_SECRET_KEY

SMTP_EMAIL=your-email@gmail.com
SMTP_APP_PASSWORD=YOUR_GMAIL_APP_PASSWORD

RAZORPAY_KEY_ID=YOUR_RAZORPAY_TEST_KEY_ID
RAZORPAY_KEY_SECRET=YOUR_RAZORPAY_TEST_SECRET
```

**Note:**
- Use Gmail App Password instead of your regular Gmail password.
- Enable 2-Step Verification in your Google Account.
- Generate Razorpay API keys using Test Mode.
- Never upload `.env` or share secret credentials on GitHub.

### 5. Run the Backend

```bash
python app.py
```

Backend URL:

```text
http://127.0.0.1:5000
```

### 6. Frontend Setup

Open another terminal and navigate to the frontend folder:

```bash
cd Hotel-Management-System-Frontend-project-main
```

Install dependencies:

```bash
npm install
```

Start the React application:

```bash
npm run dev
```

Frontend URL:

```text
http://localhost:5173
```

## 📧 Email OTP Verification

1. Register with name, email, and password.
2. Receive a six-digit OTP through email.
3. Enter the OTP to verify the email.
4. Complete registration and log in.

OTP verification includes expiry and attempt limits.

## 🔐 Forgot Password

1. Click Forgot Password on the User Login page.
2. Enter the registered email address.
3. Receive an OTP through email.
4. Verify the OTP.
5. Enter and confirm the new password.
6. Log in using the updated password.

## 💳 Razorpay Payment Process

1. Log in to the application.
2. Select a hotel room.
3. Enter check-in and check-out dates.
4. Select the number of guests.
5. Proceed to payment.
6. Complete payment through Razorpay Checkout.
7. Backend verifies the payment signature.
8. Booking is confirmed after successful payment verification.
9. View booking and payment details in My Bookings.

**Note:** Use Razorpay Test Mode for testing. Failed or incomplete payments should not be treated as confirmed bookings.

## 🔒 Security Features

- Flask Session-Based Authentication
- Password Hashing
- Email OTP Verification
- OTP Expiration and Attempt Limits
- Secure Password Reset
- Server-Side Razorpay Signature Verification
- Environment Variables for Sensitive Credentials
- Role-Based Admin Access

## 🎯 Project Objective

The main objective of this project is to develop a user-friendly hotel booking platform that simplifies room reservations, provides secure authentication, supports online payments, and enables administrators to manage hotel operations efficiently.

## 👩‍💻 Developer

**Poojitha Siliveru**

GitHub: https://github.com/poojithasiliveru

---

⭐ If you find this project useful, consider giving it a star on GitHub.
