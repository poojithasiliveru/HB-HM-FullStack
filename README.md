# Hotel Booking System – Full Stack

## New features added
- User registration with email OTP verification.
- User forgot password using email OTP and a time-limited reset token.
- Razorpay checkout during hotel booking.
- Server-side Razorpay payment signature verification.
- Booking is marked `Confirmed` only after successful payment verification.
- Payment status and Razorpay payment ID are shown in My Bookings.

## Project requirements
- Python 3.10+
- Node.js and npm
- MySQL 8+
- Gmail account with 2-Step Verification and a Gmail App Password (for SMTP)
- Razorpay account API keys (start with Test Mode keys)

## 1. Database setup
1. Start MySQL.
2. For a new database, open MySQL Workbench and run `HBS.sql`.
3. If you already have the old `hotel_management` database, run `Database_Updates.sql` instead.
4. The backend uses `hotel_management` as the database name by default.

If your existing `admins` table does not contain `admin_role`, run this once:
```sql
ALTER TABLE admins ADD COLUMN admin_role VARCHAR(30) NOT NULL DEFAULT 'sub_admin';
```
Do not run that ALTER statement if the column already exists.

## 2. Backend setup
Open a terminal in the `Backend` folder:
```bash
python -m venv venv
```
Windows:
```bash
venv\\Scripts\\activate
```
Install dependencies:
```bash
pip install -r requirements.txt
```
Copy `.env.example` to `.env` (or edit the provided `.env`) and configure:

```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=YOUR_MYSQL_PASSWORD
DB_NAME=hotel_management
FLASK_SECRET_KEY=PUT_A_LONG_RANDOM_SECRET_HERE

SMTP_EMAIL=your-email@gmail.com
SMTP_APP_PASSWORD=your-16-character-gmail-app-password

RAZORPAY_KEY_ID=rzp_test_your_key_id
RAZORPAY_KEY_SECRET=your_razorpay_test_secret
```

### Gmail App Password
Use a Google App Password, not your normal Gmail password. Gmail App Passwords require 2-Step Verification to be enabled on the Google account.

### Razorpay Test Keys
Create API keys from the Razorpay Dashboard in Test Mode. Keep the Key Secret only in the backend `.env`. Never put the secret in React code or commit `.env` to GitHub.

Start Flask:
```bash
python app.py
```
Backend runs at `http://127.0.0.1:5000`.

## 3. Frontend setup
Open another terminal in `Hotel-Management-System-Frontend-project-main`:
```bash
npm install
npm run dev
```
Open the Vite URL shown in the terminal (normally `http://localhost:5173`).

The existing Vite proxy forwards `/api` requests to Flask at port 5000. Keep Flask running while using the frontend.

## 4. User registration and OTP
1. Open Sign Up.
2. Enter name, email and password.
3. The backend sends a six-digit OTP to that email.
4. Enter the OTP on the verification page. OTP expires in five minutes and allows up to five attempts.
5. After verification, login with the registered credentials.

## 5. Forgot password
1. On User Login, click `Forgot Password?`.
2. Enter the registered email and submit.
3. Enter the OTP received by email.
4. Set and confirm the new password.
5. Login using the new password.

## 6. Hotel booking and payment
1. Login as a user and select a room.
2. Choose check-in, check-out and guest count.
3. Click `Pay ₹... & Confirm Booking`.
4. Razorpay Checkout opens. Complete a test payment using Razorpay's current test payment details.
5. The Flask backend verifies the Razorpay signature. Only then is the booking marked `Confirmed`.
6. Check payment status in My Bookings.

A checkout that is closed or a failed payment does not confirm the booking. It can leave a `Pending Payment` booking/payment record in the database; an admin can review these records.

## Important notes
- Do not upload your `.env` file or share Gmail/Razorpay secrets.
- Use Razorpay Test Mode until the complete flow has been tested.
- A successful frontend callback alone is not proof of payment. The backend signature verification endpoint is authoritative.
- Email sending requires valid SMTP settings. Razorpay payment requires valid Test Mode keys.
- Existing Flask session authentication and admin routes are retained.
