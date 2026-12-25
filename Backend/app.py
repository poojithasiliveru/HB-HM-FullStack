
import os
import smtplib
import secrets
import hashlib
import json
from email.message import EmailMessage
import mysql.connector
from datetime import datetime, timedelta
from functools import wraps

from flask import Flask, request, jsonify, session
from flask_cors import CORS
from dotenv import load_dotenv
from database import get_db_connection
from werkzeug.security import generate_password_hash, check_password_hash
from itsdangerous import URLSafeTimedSerializer, BadSignature, SignatureExpired
import razorpay

load_dotenv()

app = Flask(__name__)

app.config["SECRET_KEY"] = os.getenv("FLASK_SECRET_KEY") or "development-only-change-this-secret"
app.config["SESSION_COOKIE_NAME"] = "session"
app.config["SESSION_COOKIE_HTTPONLY"] = True
app.config["SESSION_COOKIE_SAMESITE"] = "Lax"
app.config["SESSION_COOKIE_SECURE"] = False
app.config["PERMANENT_SESSION_LIFETIME"] = timedelta(hours=2)

CORS(
    app,
    supports_credentials=True,
    origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type"]
)

@app.after_request
def after_request(response):
    print("Response Status:", response.status_code)
    print("Response Headers:", response.headers)
    return response


def admin_required(function):
    @wraps(function)
    def wrapper(*args, **kwargs):
        if "role" not in session:
            return jsonify({"message": "Please login first"}), 401

        if session.get("role") != "admin":
            return jsonify({"message": "Admin access required"}), 403

        return function(*args, **kwargs)

    return wrapper

def main_admin_required(function):
    @wraps(function)
    def wrapper(*args, **kwargs):

        if "admin_id" not in session:
            return jsonify({"message": "Please login first"}), 401

        if session.get("admin_role") != "main_admin":
            return jsonify({
                "message": "Only Main Admin can manage admins"
            }), 403

        return function(*args, **kwargs)

    return wrapper

def user_required(function):
    @wraps(function)
    def wrapper(*args, **kwargs):
        if "role" not in session:
            return jsonify({"message": "Please login first"}), 401

        if session.get("role") != "user":
            return jsonify({"message": "User access required"}), 403

        return function(*args, **kwargs)

    return wrapper

# HOME ROUTE
@app.route("/")
def home():
    return jsonify({"message": "Hotel Management Backend Running"})


# TEST DATABASE CONNECTION
@app.route("/test-db")
def test_db():
    db = get_db_connection()

    if db:
        db.close()
        return jsonify({"message": "Database Connected Successfully"})

    return jsonify({"message": "Database Connection Failed"}), 500

# CHECK LOGIN SESSION
@app.route("/auth/me", methods=["GET"])
def get_current_user():

    # ADMIN SESSION
    if "admin_id" in session:
        return jsonify({
            "admin_id": session["admin_id"],
            "username": session["username"],
            "email": session["email"],
            "role": "admin",
            "admin_role": session.get("admin_role")
        }), 200

    # USER SESSION
    if "user_id" in session:
        return jsonify({
            "user_id": session["user_id"],
            "username": session["username"],
            "email": session["email"],
            "role": "user"
        }), 200

    return jsonify({
        "message": "User not logged in"
    }), 401


# USER REGISTRATION - SEND EMAIL OTP (account is created only after OTP verification)
@app.route("/user/register", methods=["POST"])
def user_register():
    data = request.get_json(silent=True) or {}
    username = str(data.get("username", "")).strip()
    email = str(data.get("email", "")).strip().lower()
    password = data.get("password", "")

    if not username or not email or not password:
        return jsonify({"message": "All fields are required"}), 400
    if len(password) < 8:
        return jsonify({"message": "Password must contain at least 8 characters"}), 400

    db = get_db_connection()
    if db is None:
        return jsonify({"message": "Database connection failed"}), 500
    cursor = db.cursor(dictionary=True)
    try:
        cursor.execute("SELECT user_id FROM users WHERE LOWER(email)=%s", (email,))
        if cursor.fetchone():
            return jsonify({"message": "Email is already registered. Please login."}), 409

        otp = generate_otp()
        payload = json.dumps({
            "username": username,
            "password_hash": generate_password_hash(password)
        })
        save_email_otp(cursor, email, "register", otp, payload)
        db.commit()
        send_otp_email(email, otp, "Verify your Hotel Booking account")
        return jsonify({"message": "OTP sent to your email. Please verify to complete registration.", "email": email}), 200
    except Exception as error:
        db.rollback()
        app.logger.exception("Registration OTP error")
        return jsonify({"message": safe_error_message(error)}), 500
    finally:
        cursor.close()
        db.close()


# ADMIN REGISTRATION - Only logged-in admin can create another admin
@app.route("/admin/register", methods=["POST"])
@admin_required
def admin_register():

    data = request.get_json() or {}

    username = data.get("username", "").strip()
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    if not username or not email or not password:
        return jsonify({"message": "All fields are required"}), 400

    if len(password) < 8:
        return jsonify({"message": "Password must contain at least 8 characters"}), 400

    db = get_db_connection()
    cursor = db.cursor()

    hashed_password = generate_password_hash(password)

    query = """
        INSERT INTO admins (username, email, password)
        VALUES (%s, %s, %s)
    """

    try:
        cursor.execute(query, (username, email, hashed_password))
        db.commit()

        return jsonify({
            "message": "New Admin Registered Successfully"
        }), 201

    except Exception as error:
        db.rollback()
        return jsonify({
            "message": "Admin Registration Failed. Email may already exist."
        }), 400

    finally:
        cursor.close()
        db.close()

# CREATE NEW ADMIN
@app.route("/admin/create-admin", methods=["POST"])
@main_admin_required
def create_admin():

    data = request.get_json()

    username = data.get("username")
    email = data.get("email", "").strip().lower()
    password = data.get("password")

    if not username or not email or not password:
        return jsonify({"message": "All fields are required"}), 400

    if len(password) < 8:
        return jsonify({"message": "Password must contain at least 8 characters"}), 400

    db = get_db_connection()
    cursor = db.cursor()

    hashed_password = generate_password_hash(password)

    try:
        query = """
            INSERT INTO admins (username, email, password)
            VALUES (%s, %s, %s)
        """

        cursor.execute(query, (username, email, hashed_password))
        db.commit()

        return jsonify({
            "message": "New Admin Created Successfully"
        }), 201

    except Exception:
        db.rollback()
        return jsonify({
            "message": "Admin creation failed. Email may already exist."
        }), 400

    finally:
        cursor.close()
        db.close()



# GET ALL ADMINS
@app.route("/admin/admins", methods=["GET"])
@main_admin_required
def get_all_admins():

    db = get_db_connection()
    cursor = db.cursor(dictionary=True)

    try:
        query = """
            SELECT admin_id, username, email, admin_role
            FROM admins
            ORDER BY admin_id DESC
        """

        cursor.execute(query)
        admins = cursor.fetchall()

        return jsonify(admins), 200

    finally:
        cursor.close()
        db.close()



# UPDATE ADMIN
@app.route("/admin/admins/<int:admin_id>", methods=["PUT"])
@main_admin_required
def update_admin(admin_id):

    data = request.get_json()

    username = data.get("username")
    email = data.get("email", "").strip().lower()

    if not username or not email:
        return jsonify({"message": "All fields are required"}), 400

    db = get_db_connection()
    cursor = db.cursor()

    try:
        cursor.execute(
            """
            UPDATE admins
            SET username = %s, email = %s
            WHERE admin_id = %s
            """,
            (username, email, admin_id)
        )

        db.commit()

        if cursor.rowcount == 0:
            return jsonify({"message": "Admin not found or no changes made"}), 404

        return jsonify({
            "message": "Admin updated successfully"
        }), 200

    except Exception:
        db.rollback()
        return jsonify({
            "message": "Email already exists or update failed"
        }), 400

    finally:
        cursor.close()
        db.close()



# DELETE ADMIN
@app.route("/admin/admins/<int:admin_id>", methods=["DELETE"])
@main_admin_required
def delete_admin(admin_id):

    db = get_db_connection()
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute(
            "SELECT admin_id, admin_role FROM admins WHERE admin_id = %s",
            (admin_id,)
        )

        admin = cursor.fetchone()

        if not admin:
            return jsonify({"message": "Admin not found"}), 404

        # Main Admin cannot be deleted
        if admin["admin_role"] == "main_admin":
            return jsonify({
                "message": "Main Admin cannot be deleted"
            }), 403

        # Prevent self deletion
        if session.get("admin_id") == admin_id:
            return jsonify({
                "message": "You cannot delete your own account"
            }), 403

        # Main Admin can delete Sub Admin
        cursor.execute(
            "DELETE FROM admins WHERE admin_id = %s",
            (admin_id,)
        )

        db.commit()

        return jsonify({
            "message": "Sub Admin deleted successfully"
        }), 200

    except Exception:
        db.rollback()
        return jsonify({
            "message": "Admin deletion failed"
        }), 400

    finally:
        cursor.close()
        db.close()



from flask import request, jsonify, session
from werkzeug.security import check_password_hash
from database import get_db_connection


@app.route("/user/login", methods=["POST"])
def user_login():

    db = None
    cursor = None

    try:
        data = request.get_json(silent=True)

        if not data:
            return jsonify({
                "message": "Invalid request data"
            }), 400

        email = data.get("email", "").strip().lower()
        password = data.get("password", "")

        if not email or not password:
            return jsonify({
                "message": "Email and password are required"
            }), 400

        # Database connection
        db = get_db_connection()

        if db is None:
            return jsonify({
                "message": "Database connection failed"
            }), 500

        cursor = db.cursor(dictionary=True)

        # Find user
        cursor.execute(
            "SELECT * FROM users WHERE LOWER(email) = %s",
            (email,)
        )

        user = cursor.fetchone()

        # Validate credentials
        if not user:
            return jsonify({
                "message": "User email not found"
            }), 401

        if not check_password_hash(user["password"], password):
            return jsonify({
                "message": "Incorrect password"
            }), 401

        # Create Flask session
        session.clear()
        session.permanent = True

        session["user_id"] = user["user_id"]
        session["email"] = user["email"]
        session["username"] = user["username"]
        session["role"] = "user"

        print("User Login Successful:", user["email"])
        print("Session Data:", dict(session))

        return jsonify({
            "message": "User Login Successful",
            "user_id": user["user_id"],
            "email": user["email"],
            "username": user["username"],
            "role": "user"
        }), 200

    except Exception as error:
        print("User Login Error:", error)

        return jsonify({
            "message": "Something went wrong during login"
        }), 500

    finally:
        if cursor:
            cursor.close()

        if db:
            db.close()


# ADMIN LOGIN
@app.route("/admin/login", methods=["POST"])
def admin_login():

    data = request.get_json()

    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    if not email or not password:
        return jsonify({"message": "All fields are required"}), 400

    db = get_db_connection()
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute(
            "SELECT * FROM admins WHERE email = %s",
            (email,)
        )

        admin = cursor.fetchone()

        if admin and check_password_hash(admin["password"], password):

            session.clear()
            session.permanent = True

            session["admin_id"] = admin["admin_id"]
            session["email"] = admin["email"]
            session["username"] = admin["username"]
            session["role"] = "admin"
            session["admin_role"] = admin["admin_role"]

            return jsonify({
                "message": "Admin Login Successful",
                "admin_id": admin["admin_id"],
                "email": admin["email"],
                "username": admin["username"],
                "role": "admin",
                "admin_role": admin["admin_role"]
            }), 200

        return jsonify({
            "message": "Invalid admin email or password"
        }), 401

    finally:
        cursor.close()
        db.close()


# ADMIN DASHBOARD STATISTICS
@app.route("/admin/dashboard-stats", methods=["GET"])
@admin_required
def admin_dashboard_stats():

    db = get_db_connection()
    cursor = db.cursor(dictionary=True)

    try:
        query = """
            SELECT
                (SELECT COUNT(*) FROM rooms) AS total_rooms,
                (SELECT COUNT(*) FROM bookings) AS total_bookings,
                (SELECT COUNT(*) FROM users) AS total_users,
                (
                    SELECT COALESCE(SUM(total_price), 0)
                    FROM bookings
                    WHERE LOWER(status) != 'cancelled'
                ) AS total_revenue
        """

        cursor.execute(query)
        stats = cursor.fetchone()

        return jsonify(stats), 200

    except Exception as e:
        return jsonify({"message": str(e)}), 500

    finally:
        cursor.close()
        db.close()


# =========================
# ADMIN - VIEW ALL ROOMS
# =========================
@app.route("/admin/rooms", methods=["GET"])
def admin_get_rooms():

    db = get_db_connection()

    if not db:
        return jsonify({"message": "Database connection failed"}), 500

    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute("SELECT * FROM rooms ORDER BY room_id DESC")
        rooms = cursor.fetchall()

        return jsonify(rooms), 200

    finally:
        cursor.close()
        db.close()


# =========================
# ADMIN - ADD ROOM
# =========================
@app.route("/admin/rooms", methods=["POST"])
@admin_required
def admin_add_room():

    data = request.get_json()

    if not data:
        return jsonify({"message": "No input data"}), 400

    property_name = data.get("property_name")
    image_url = data.get("image_url")
    location = data.get("location")
    property_type = data.get("property_type")
    description = data.get("description")
    price_per_night = data.get("price_per_night")

    if not all([property_name, location, property_type, price_per_night]):
        return jsonify({"message": "All required fields are needed"}), 400

    db = get_db_connection()

    if not db:
        return jsonify({"message": "Database connection failed"}), 500

    cursor = db.cursor()

    try:
        query = """
            INSERT INTO rooms
            (property_name, image_url, location, property_type,
             description, price_per_night)
            VALUES (%s, %s, %s, %s, %s, %s)
        """

        cursor.execute(query, (
            property_name,
            image_url,
            location,
            property_type,
            description,
            price_per_night
        ))

        db.commit()

        return jsonify({
            "message": "Room Added Successfully",
            "room_id": cursor.lastrowid
        }), 201

    except Exception as error:
        db.rollback()
        return jsonify({"message": str(error)}), 500

    finally:
        cursor.close()
        db.close()


# =========================
# ADMIN - UPDATE ROOM
# =========================
@app.route("/admin/rooms/<int:room_id>", methods=["PUT"])
@admin_required
def admin_update_room(room_id):

    data = request.get_json()

    if not data:
        return jsonify({"message": "No input data"}), 400

    property_name = data.get("property_name")
    image_url = data.get("image_url")
    location = data.get("location")
    property_type = data.get("property_type")
    description = data.get("description")
    price_per_night = data.get("price_per_night")

    if not all([property_name, location, property_type, price_per_night]):
        return jsonify({"message": "All required fields are needed"}), 400

    db = get_db_connection()

    if not db:
        return jsonify({"message": "Database connection failed"}), 500

    cursor = db.cursor()

    try:
        query = """
            UPDATE rooms
            SET property_name = %s,
                image_url = %s,
                location = %s,
                property_type = %s,
                description = %s,
                price_per_night = %s
            WHERE room_id = %s
        """

        cursor.execute(query, (
            property_name,
            image_url,
            location,
            property_type,
            description,
            price_per_night,
            room_id
        ))

        db.commit()

        if cursor.rowcount == 0:
            return jsonify({"message": "Room not found"}), 404

        return jsonify({"message": "Room Updated Successfully"}), 200

    except Exception as error:
        db.rollback()
        return jsonify({"message": str(error)}), 500

    finally:
        cursor.close()
        db.close()


# =========================
# ADMIN - DELETE ROOM
# =========================
@app.route("/admin/rooms/<int:room_id>", methods=["DELETE"])
@admin_required
def admin_delete_room(room_id):

    db = get_db_connection()

    if not db:
        return jsonify({"message": "Database connection failed"}), 500

    cursor = db.cursor()

    try:
        cursor.execute(
            "DELETE FROM rooms WHERE room_id = %s",
            (room_id,)
        )

        if cursor.rowcount == 0:
            return jsonify({"message": "Room not found"}), 404

        db.commit()

        return jsonify({"message": "Room Deleted Successfully"}), 200

    except Exception as error:
        db.rollback()
        return jsonify({"message": str(error)}), 500

    finally:
        cursor.close()
        db.close()



from flask import request, jsonify
from database import get_db_connection
from datetime import datetime


def check_room_date_conflict(
    cursor,
    room_id,
    check_in_date,
    check_out_date,
    exclude_booking_id=None
):
    query = """
        SELECT booking_id
        FROM bookings
        WHERE room_id = %s
        AND COALESCE(LOWER(status), '') != 'cancelled'
        AND check_in < %s
        AND check_out > %s
    """

    params = [room_id, check_out_date, check_in_date]

    if exclude_booking_id is not None:
        query += " AND booking_id != %s"
        params.append(exclude_booking_id)

    query += " LIMIT 1"

    cursor.execute(query, tuple(params))
    return cursor.fetchone() is not None

def check_room_date_conflict(
    cursor,
    room_id,
    check_in_date,
    check_out_date,
    exclude_booking_id=None
):
    query = """
        SELECT booking_id
        FROM bookings
        WHERE room_id = %s
        AND LOWER(COALESCE(status, '')) NOT IN ('cancelled', 'expired')
        AND check_in < %s
        AND check_out > %s
    """

    params = [room_id, check_out_date, check_in_date]

    if exclude_booking_id is not None:
        query += " AND booking_id != %s"
        params.append(exclude_booking_id)

    query += " LIMIT 1"

    cursor.execute(query, tuple(params))
    return cursor.fetchone() is not None
@app.route('/user/bookings', methods=['POST'])
def create_booking():
    if 'user_id' not in session:
        return jsonify({"error": "Please login first"}), 401

    data = request.get_json()

    room_id = data.get('room_id')
    check_in = data.get('check_in')
    check_out = data.get('check_out')
    guests = data.get('guests', 1)

    if not all([room_id, check_in, check_out]):
        return jsonify({"error": "Missing booking details"}), 400

    try:
        check_in_date = datetime.strptime(check_in, '%Y-%m-%d').date()
        check_out_date = datetime.strptime(check_out, '%Y-%m-%d').date()

        if check_out_date <= check_in_date:
            return jsonify({"error": "Invalid booking dates"}), 400

        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        connection.start_transaction()

        cursor.execute("""
            SELECT room_id, price_per_night
            FROM rooms
            WHERE room_id = %s
            FOR UPDATE
        """, (room_id,))

        room = cursor.fetchone()

        if not room:
            connection.rollback()
            return jsonify({"error": "Room not found"}), 404

        conflict = check_room_date_conflict(
            cursor,
            room_id,
            check_in_date,
            check_out_date
        )

        if conflict:
            connection.rollback()
            return jsonify({
                "error": "This room is already booked for the selected dates. Please choose different dates."
            }), 409

        nights = (check_out_date - check_in_date).days
        total_price = nights * float(room['price_per_night'])

        cursor.execute("""
            INSERT INTO bookings
            (user_id, room_id, check_in, check_out, guests,
             total_price, status)
            VALUES (%s, %s, %s, %s, %s, %s, %s)
        """, (
            session['user_id'],
            room_id,
            check_in_date,
            check_out_date,
            guests,
            total_price,
            'Pending'
        ))

        booking_id = cursor.lastrowid
        connection.commit()

        return jsonify({
            "message": "Booking created successfully",
            "booking_id": booking_id
        }), 201

    except Exception as e:
        if 'connection' in locals():
            connection.rollback()
        print("Booking Error:", str(e))
        return jsonify({"error": "Booking failed"}), 500

    finally:
        if 'cursor' in locals():
            cursor.close()
        if 'connection' in locals():
            connection.close()
# GET LOGGED-IN USER BOOKINGS
@app.route("/user/bookings", methods=["GET"])
@user_required
def get_user_bookings():

    user_id = session.get("user_id")

    connection = get_db_connection()

    if connection is None:
        return jsonify({
            "message": "Database connection failed"
        }), 500

    cursor = connection.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT
                b.booking_id,
                b.check_in,
                b.check_out,
                b.guests,
                b.total_price,
                b.status,
                p.payment_status,
                p.razorpay_payment_id,
                r.property_name,
                r.location,
                r.image_url,
                r.property_type,
                r.price_per_night,
                u.username,
                u.email
            FROM bookings b
            JOIN users u ON b.user_id = u.user_id
            JOIN rooms r ON b.room_id = r.room_id
            LEFT JOIN payments p ON p.booking_id = b.booking_id
            WHERE b.user_id = %s
            ORDER BY b.booking_id DESC
        """, (user_id,))

        bookings = cursor.fetchall()

        for booking in bookings:
            booking["check_in"] = booking["check_in"].strftime("%Y-%m-%d")
            booking["check_out"] = booking["check_out"].strftime("%Y-%m-%d")
            booking["total_price"] = float(booking["total_price"])
            booking["price_per_night"] = float(booking["price_per_night"])

        return jsonify(bookings), 200

    except Exception as error:
        print("Get Bookings Error:", error)

        return jsonify({
            "message": "Unable to fetch bookings"
        }), 500

    finally:
        cursor.close()
        connection.close()

# UPDATE USER BOOKING
@app.route('/user/bookings/<int:booking_id>', methods=['PUT'])
def update_user_booking(booking_id):
    if 'user_id' not in session:
        return jsonify({"error": "Please login first"}), 401

    data = request.get_json()

    check_in = data.get('check_in')
    check_out = data.get('check_out')
    guests = data.get('guests', 1)

    if not check_in or not check_out:
        return jsonify({"error": "Missing booking dates"}), 400

    try:
        check_in_date = datetime.strptime(check_in, '%Y-%m-%d').date()
        check_out_date = datetime.strptime(check_out, '%Y-%m-%d').date()

        if check_out_date <= check_in_date:
            return jsonify({"error": "Invalid booking dates"}), 400

        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        connection.start_transaction()

        cursor.execute("""
            SELECT b.booking_id, b.room_id, b.status,
                   b.payment_status, r.price_per_night
            FROM bookings b
            JOIN rooms r ON b.room_id = r.room_id
            WHERE b.booking_id = %s AND b.user_id = %s
            FOR UPDATE
        """, (booking_id, session['user_id']))

        booking = cursor.fetchone()

        if not booking:
            connection.rollback()
            return jsonify({"error": "Booking not found"}), 404

        if str(booking.get('payment_status', '')).lower() == 'paid':
            connection.rollback()
            return jsonify({"error": "Paid bookings cannot be modified"}), 400

        if str(booking.get('status', '')).lower() == 'cancelled':
            connection.rollback()
            return jsonify({"error": "Cancelled bookings cannot be modified"}), 400

        room_id = booking['room_id']

        cursor.execute("""
            SELECT room_id
            FROM rooms
            WHERE room_id = %s
            FOR UPDATE
        """, (room_id,))

        conflict = check_room_date_conflict(
            cursor,
            room_id,
            check_in_date,
            check_out_date,
            exclude_booking_id=booking_id
        )

        if conflict:
            connection.rollback()
            return jsonify({
                "error": "This room is already booked for the selected dates."
            }), 409

        nights = (check_out_date - check_in_date).days
        total_price = nights * float(booking['price_per_night'])

        cursor.execute("""
            UPDATE bookings
            SET check_in = %s,
                check_out = %s,
                guests = %s,
                total_price = %s
            WHERE booking_id = %s AND user_id = %s
        """, (
            check_in_date,
            check_out_date,
            guests,
            total_price,
            booking_id,
            session['user_id']
        ))

        connection.commit()

        return jsonify({"message": "Booking updated successfully"}), 200

    except Exception as e:
        if 'connection' in locals():
            connection.rollback()
        print("Update Booking Error:", str(e))
        return jsonify({"error": "Booking update failed"}), 500

    finally:
        if 'cursor' in locals():
            cursor.close()
        if 'connection' in locals():
            connection.close()

# DELETE USER BOOKING
@app.route("/user/bookings/<int:booking_id>", methods=["DELETE"])
@user_required
def delete_user_booking(booking_id):

    user_id = session.get("user_id")

    connection = get_db_connection()

    if connection is None:
        return jsonify({
            "message": "Database connection failed"
        }), 500

    cursor = connection.cursor()

    try:
        payment_cursor = connection.cursor(dictionary=True)
        payment_cursor.execute(
            "SELECT payment_status FROM payments WHERE booking_id = %s",
            (booking_id,)
        )
        payment = payment_cursor.fetchone()
        payment_cursor.close()

        if payment and payment["payment_status"] == "Paid":
            return jsonify({
                "status": "error",
                "message": "A paid booking cannot be deleted. Please contact support."
            }), 409

        cursor.execute("DELETE FROM payments WHERE booking_id = %s", (booking_id,))
        cursor.execute("""
            DELETE FROM bookings
            WHERE booking_id = %s AND user_id = %s
        """, (booking_id, user_id))

        if cursor.rowcount == 0:
            return jsonify({
                "status": "error",
                "message": "Booking not found"
            }), 404

        connection.commit()

        return jsonify({
            "status": "success",
            "message": "Booking deleted successfully"
        }), 200

    except Exception as error:
        connection.rollback()
        print("Delete Booking Error:", error)

        return jsonify({
            "message": "Unable to delete booking"
        }), 500

    finally:
        cursor.close()
        connection.close()


@app.route("/auth/logout", methods=["POST"])
def logout():

    session.clear()

    return jsonify({
        "message": "Logout successful"
    }), 200

@app.route("/admin/bookings", methods=["GET"])
@admin_required
def get_all_bookings():

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    query = """
        SELECT
            b.booking_id,
            b.user_id,
            b.room_id,
            u.username,
            u.email,
            r.property_name,
            r.location,
            b.check_in,
            b.check_out,
            b.guests,
            b.total_price,
            b.status
        FROM bookings b
        JOIN users u ON b.user_id = u.user_id
        JOIN rooms r ON b.room_id = r.room_id
        ORDER BY b.booking_id DESC
    """

    cursor.execute(query)
    bookings = cursor.fetchall()

    cursor.close()
    connection.close()

    return jsonify(bookings), 200

@app.route("/admin/bookings/<int:booking_id>", methods=["PUT"])
@admin_required
def update_booking_status(booking_id):

    data = request.get_json()
    status = data.get("status")

    if status not in ["Pending", "Pending Payment", "Confirmed", "Cancelled"]:
        return jsonify({"message": "Invalid booking status"}), 400

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    cursor.execute(
        "SELECT payment_status FROM payments WHERE booking_id = %s",
        (booking_id,)
    )
    payment = cursor.fetchone()
    if status == "Confirmed" and (not payment or payment["payment_status"] != "Paid"):
        cursor.close()
        connection.close()
        return jsonify({"message": "A booking can be confirmed only after successful Razorpay payment."}), 409

    query = """
        UPDATE bookings
        SET status = %s
        WHERE booking_id = %s
    """

    cursor.execute(query, (status, booking_id))
    connection.commit()

    if cursor.rowcount == 0:
        cursor.close()
        connection.close()
        return jsonify({"message": "Booking not found"}), 404

    cursor.close()
    connection.close()

    return jsonify({"message": "Booking status updated successfully"}), 200

@app.route("/admin/bookings/<int:booking_id>", methods=["DELETE"])
@admin_required
def delete_booking(booking_id):

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        cursor.execute(
            "SELECT payment_status FROM payments WHERE booking_id = %s",
            (booking_id,)
        )
        payment = cursor.fetchone()
        if payment and payment["payment_status"] == "Paid":
            return jsonify({"message": "Paid bookings cannot be deleted. Cancel/refund must be handled separately."}), 409

        cursor.execute("DELETE FROM payments WHERE booking_id = %s", (booking_id,))
        cursor.execute("DELETE FROM bookings WHERE booking_id = %s", (booking_id,))
        if cursor.rowcount == 0:
            connection.rollback()
            return jsonify({"message": "Booking not found"}), 404

        connection.commit()
        return jsonify({"message": "Booking deleted successfully"}), 200
    except Exception as error:
        connection.rollback()
        app.logger.exception("Admin booking delete failed")
        return jsonify({"message": "Unable to delete booking."}), 500
    finally:
        cursor.close()
        connection.close()
@app.route("/admin/users", methods=["GET"])
@admin_required
def get_all_users():

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    query = """
        SELECT user_id, username, email
        FROM users
        ORDER BY user_id DESC
    """

    cursor.execute(query)
    users = cursor.fetchall()

    cursor.close()
    connection.close()

    return jsonify(users), 200
@app.route("/admin/users/<int:user_id>", methods=["PUT"])
@admin_required
def update_user(user_id):

    data = request.get_json()

    username = data.get("username")
    email = data.get("email")

    if not username or not email:
        return jsonify({"message": "All fields are required"}), 400

    connection = get_db_connection()
    cursor = connection.cursor()

    query = """
        UPDATE users
        SET username = %s, email = %s
        WHERE user_id = %s
    """

    try:
        cursor.execute(query, (username, email, user_id))
        connection.commit()

        if cursor.rowcount == 0:
            return jsonify({"message": "User not found"}), 404

        return jsonify({"message": "User updated successfully"}), 200

    except mysql.connector.IntegrityError:
        return jsonify({"message": "Email already exists"}), 409

    finally:
        cursor.close()
        connection.close()

@app.route("/admin/users/<int:user_id>", methods=["DELETE"])
@admin_required
def delete_user(user_id):

    connection = get_db_connection()
    cursor = connection.cursor()

    cursor.execute(
        "SELECT user_id FROM users WHERE user_id = %s",
        (user_id,)
    )

    user = cursor.fetchone()

    if not user:
        cursor.close()
        connection.close()
        return jsonify({"message": "User not found"}), 404

    cursor.execute(
        "SELECT booking_id FROM bookings WHERE user_id = %s LIMIT 1",
        (user_id,)
    )

    booking = cursor.fetchone()

    if booking:
        cursor.close()
        connection.close()
        return jsonify({
            "message": "Cannot delete user because bookings exist"
        }), 409

    cursor.execute(
        "DELETE FROM users WHERE user_id = %s",
        (user_id,)
    )

    connection.commit()

    cursor.close()
    connection.close()

    return jsonify({"message": "User deleted successfully"}), 200


# GET ALL ROOMS (USER)
@app.route("/user/rooms", methods=["GET"])
def get_user_rooms():

    db = get_db_connection()
    cursor = db.cursor(dictionary=True)

    try:
        query = """
            SELECT
                room_id,
                property_name,
                image_url,
                location,
                property_type,
                description,
                price_per_night
            FROM rooms
            ORDER BY room_id DESC
        """

        cursor.execute(query)
        rooms = cursor.fetchall()

        return jsonify(rooms), 200

    except Exception as e:
        return jsonify({"message": str(e)}), 500

    finally:
        cursor.close()
        db.close()



# ==========================================================
# EMAIL OTP, USER FORGOT PASSWORD AND RAZORPAY PAYMENT APIs
# ==========================================================

def generate_otp():
    return f"{secrets.randbelow(1000000):06d}"


def send_otp_email(recipient, otp, subject):
    """Send OTP using Gmail SMTP SSL."""

    smtp_email = os.getenv("SMTP_EMAIL")
    smtp_password = (os.getenv("SMTP_APP_PASSWORD") or "").replace(" ", "")

    if not smtp_email or not smtp_password:
        raise RuntimeError("Gmail SMTP credentials are missing in .env")

    message = EmailMessage()
    message["Subject"] = subject
    message["From"] = smtp_email
    message["To"] = recipient

    message.set_content(
        f"Your Hotel Booking System OTP is: {otp}\n\n"
        "This OTP expires in 5 minutes. Do not share it with anyone."
    )

    with smtplib.SMTP_SSL(
        "smtp.gmail.com",
        465,
        timeout=30
    ) as server:

        server.login(smtp_email, smtp_password)
        server.send_message(message)

    print("OTP email sent successfully")

def save_email_otp(cursor, email, purpose, otp, payload=None):
    otp_hash = hashlib.sha256(otp.encode("utf-8")).hexdigest()
    cursor.execute("""
        INSERT INTO email_otps (email, purpose, otp_hash, expires_at, attempts, payload)
        VALUES (%s, %s, %s, DATE_ADD(UTC_TIMESTAMP(), INTERVAL 5 MINUTE), 0, %s)
        ON DUPLICATE KEY UPDATE
          otp_hash=VALUES(otp_hash),
          expires_at=VALUES(expires_at),
          attempts=0,
          payload=VALUES(payload),
          created_at=CURRENT_TIMESTAMP
    """, (email, purpose, otp_hash, payload))


def safe_error_message(error):
    # Keep secrets and SQL internals out of API responses.
    app.logger.error("%s", error)
    return "Request could not be completed. Check server configuration and try again."


def get_otp_row(cursor, email, purpose):
    cursor.execute("""
        SELECT otp_hash, expires_at, attempts, payload
        FROM email_otps WHERE email=%s AND purpose=%s
    """, (email, purpose))
    return cursor.fetchone()


@app.route("/user/verify-registration-otp", methods=["POST"])
def verify_registration_otp():
    data = request.get_json(silent=True) or {}
    email = str(data.get("email", "")).strip().lower()
    otp = str(data.get("otp", "")).strip()
    if not email or len(otp) != 6 or not otp.isdigit():
        return jsonify({"message": "Enter the six-digit OTP."}), 400

    db = get_db_connection()
    if db is None:
        return jsonify({"message": "Database connection failed"}), 500
    cursor = db.cursor(dictionary=True)
    try:
        row = get_otp_row(cursor, email, "register")
        if not row:
            return jsonify({"message": "OTP not found. Please register again."}), 400
        if row["attempts"] >= 5:
            return jsonify({"message": "Too many attempts. Request a new OTP."}), 429
        if row["expires_at"] <= datetime.utcnow():
            return jsonify({"message": "OTP expired. Please register again."}), 400
        supplied_hash = hashlib.sha256(otp.encode("utf-8")).hexdigest()
        if not secrets.compare_digest(supplied_hash, row["otp_hash"]):
            cursor.execute("UPDATE email_otps SET attempts=attempts+1 WHERE email=%s AND purpose='register'", (email,))
            db.commit()
            return jsonify({"message": "Invalid OTP."}), 400

        payload = json.loads(row["payload"] or "{}")
        cursor.execute("""
            INSERT INTO users (username, email, password)
            VALUES (%s, %s, %s)
        """, (payload["username"], email, payload["password_hash"]))
        cursor.execute("DELETE FROM email_otps WHERE email=%s AND purpose='register'", (email,))
        db.commit()
        return jsonify({"message": "Email verified and registration completed. Please login."}), 201
    except Exception as error:
        db.rollback()
        return jsonify({"message": safe_error_message(error)}), 500
    finally:
        cursor.close()
        db.close()


@app.route("/user/forgot-password", methods=["POST"])
def user_forgot_password():
    data = request.get_json(silent=True) or {}
    email = str(data.get("email", "")).strip().lower()
    if not email:
        return jsonify({"message": "Email is required."}), 400

    db = get_db_connection()
    if db is None:
        return jsonify({"message": "Database connection failed"}), 500
    cursor = db.cursor(dictionary=True)
    try:
        cursor.execute("SELECT user_id FROM users WHERE LOWER(email)=%s", (email,))
        user = cursor.fetchone()
        # Do not reveal whether an account exists.
        if not user:
            return jsonify({"message": "If this email is registered, an OTP has been sent."}), 200
        otp = generate_otp()
        save_email_otp(cursor, email, "forgot_password", otp)
        db.commit()
        send_otp_email(email, otp, "Hotel Booking password reset OTP")
        return jsonify({"message": "If this email is registered, an OTP has been sent.", "email": email}), 200
    except Exception as error:
        db.rollback()
        return jsonify({"message": safe_error_message(error)}), 500
    finally:
        cursor.close()
        db.close()


@app.route("/user/verify-forgot-password-otp", methods=["POST"])
def verify_forgot_password_otp():
    data = request.get_json(silent=True) or {}
    email = str(data.get("email", "")).strip().lower()
    otp = str(data.get("otp", "")).strip()
    if not email or len(otp) != 6 or not otp.isdigit():
        return jsonify({"message": "Enter the six-digit OTP."}), 400

    db = get_db_connection()
    if db is None:
        return jsonify({"message": "Database connection failed"}), 500
    cursor = db.cursor(dictionary=True)
    try:
        row = get_otp_row(cursor, email, "forgot_password")
        if not row:
            return jsonify({"message": "OTP not found. Request a new OTP."}), 400
        if row["attempts"] >= 5:
            return jsonify({"message": "Too many attempts. Request a new OTP."}), 429
        if row["expires_at"] <= datetime.utcnow():
            return jsonify({"message": "OTP expired. Request a new OTP."}), 400
        supplied_hash = hashlib.sha256(otp.encode("utf-8")).hexdigest()
        if not secrets.compare_digest(supplied_hash, row["otp_hash"]):
            cursor.execute("UPDATE email_otps SET attempts=attempts+1 WHERE email=%s AND purpose='forgot_password'", (email,))
            db.commit()
            return jsonify({"message": "Invalid OTP."}), 400
        serializer = URLSafeTimedSerializer(app.config["SECRET_KEY"], salt="hotel-password-reset")
        reset_token = serializer.dumps(email)
        cursor.execute("DELETE FROM email_otps WHERE email=%s AND purpose='forgot_password'", (email,))
        db.commit()
        return jsonify({"message": "OTP verified. You can reset your password.", "reset_token": reset_token}), 200
    except Exception as error:
        db.rollback()
        return jsonify({"message": safe_error_message(error)}), 500
    finally:
        cursor.close()
        db.close()


@app.route("/user/reset-password", methods=["POST"])
def user_reset_password():
    data = request.get_json(silent=True) or {}
    token = data.get("reset_token", "")
    new_password = data.get("new_password", "")
    confirm_password = data.get("confirm_password", "")
    if not token or not new_password or not confirm_password:
        return jsonify({"message": "All fields are required."}), 400
    if new_password != confirm_password:
        return jsonify({"message": "Passwords do not match."}), 400
    if len(new_password) < 8:
        return jsonify({"message": "Password must contain at least 8 characters."}), 400
    try:
        serializer = URLSafeTimedSerializer(app.config["SECRET_KEY"], salt="hotel-password-reset")
        email = serializer.loads(token, max_age=600)
    except (BadSignature, SignatureExpired):
        return jsonify({"message": "Reset token is invalid or expired. Verify OTP again."}), 400

    db = get_db_connection()
    if db is None:
        return jsonify({"message": "Database connection failed"}), 500
    cursor = db.cursor()
    try:
        cursor.execute("UPDATE users SET password=%s WHERE LOWER(email)=%s",
                       (generate_password_hash(new_password), email.lower()))
        if cursor.rowcount == 0:
            db.rollback()
            return jsonify({"message": "User account not found."}), 404
        db.commit()
        return jsonify({"message": "Password updated successfully. Please login."}), 200
    except Exception as error:
        db.rollback()
        return jsonify({"message": safe_error_message(error)}), 500
    finally:
        cursor.close()
        db.close()


def get_razorpay_client():
    key_id = os.getenv("RAZORPAY_KEY_ID")
    key_secret = os.getenv("RAZORPAY_KEY_SECRET")
    if not key_id or not key_secret:
        raise RuntimeError("Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in Backend/.env")
    return razorpay.Client(auth=(key_id, key_secret))


@app.route("/user/payment/create-order", methods=["POST"])
@user_required
def create_hotel_payment_order():
    data = request.get_json(silent=True) or {}

    try:
        room_id = int(data.get("room_id"))
        guests = int(data.get("guests", 1))
        check_in = datetime.strptime(
            data.get("check_in", ""), "%Y-%m-%d"
        ).date()
        check_out = datetime.strptime(
            data.get("check_out", ""), "%Y-%m-%d"
        ).date()

        if (
            room_id < 1
            or guests < 1
            or check_out <= check_in
            or check_in < datetime.utcnow().date()
        ):
            raise ValueError()

    except (ValueError, TypeError):
        return jsonify({
            "message": "Invalid room, guest count, or booking dates."
        }), 400

    db = get_db_connection()

    if db is None:
        return jsonify({
            "message": "Database connection failed"
        }), 500

    cursor = db.cursor(dictionary=True)

    try:
        # Start transaction
        db.start_transaction()

        # Lock the selected room
        cursor.execute("""
            SELECT room_id, price_per_night
            FROM rooms
            WHERE room_id = %s
            FOR UPDATE
        """, (room_id,))

        room = cursor.fetchone()

        if not room:
            db.rollback()
            return jsonify({
                "message": "Room not found."
            }), 404

        # Check overlapping bookings
        cursor.execute("""
            SELECT booking_id
            FROM bookings
            WHERE room_id = %s
            AND COALESCE(LOWER(status), '') != 'cancelled'
            AND check_in < %s
            AND check_out > %s
            LIMIT 1
        """, (room_id, check_out, check_in))

        existing_booking = cursor.fetchone()

        if existing_booking:
            db.rollback()
            return jsonify({
                "message": "This room is already booked for the selected dates. Please choose different dates."
            }), 409

        # Calculate amount
        nights = (check_out - check_in).days

        amount_rupees = round(
            float(room["price_per_night"]) * nights, 2
        )

        amount_paise = int(round(amount_rupees * 100))

        if amount_paise < 100:
            db.rollback()
            return jsonify({
                "message": "Payment amount must be at least ₹1."
            }), 400

        # Create Razorpay order
        order = get_razorpay_client().order.create({
            "amount": amount_paise,
            "currency": "INR",
            "receipt": f"hotel_{session['user_id']}_{secrets.token_hex(5)}",
            "notes": {
                "user_id": str(session["user_id"]),
                "room_id": str(room_id)
            }
        })

        # Create booking
        cursor.execute("""
            INSERT INTO bookings
            (user_id, room_id, check_in, check_out,
             guests, total_price, status)
            VALUES (%s, %s, %s, %s, %s, %s, 'Pending Payment')
        """, (
            session["user_id"],
            room_id,
            check_in,
            check_out,
            guests,
            amount_rupees
        ))

        booking_id = cursor.lastrowid

        # Save payment details
        cursor.execute("""
            INSERT INTO payments
            (booking_id, user_id, razorpay_order_id,
             amount, currency, payment_status)
            VALUES (%s, %s, %s, %s, 'INR', 'Created')
        """, (
            booking_id,
            session["user_id"],
            order["id"],
            amount_rupees
        ))

        db.commit()

        return jsonify({
            "key_id": os.getenv("RAZORPAY_KEY_ID"),
            "order": {
                "id": order["id"],
                "amount": order["amount"],
                "currency": order["currency"]
            },
            "booking_id": booking_id,
            "amount_rupees": amount_rupees
        }), 201

    except Exception as error:
        db.rollback()
        print("Payment Order Error:", str(error))

        return jsonify({
            "message": safe_error_message(error)
        }), 500

    finally:
        cursor.close()
        db.close()


@app.route("/user/payment/verify", methods=["POST"])
@user_required
def verify_hotel_payment():
    data = request.get_json(silent=True) or {}

    payment_id = data.get("razorpay_payment_id")
    order_id = data.get("razorpay_order_id")
    signature = data.get("razorpay_signature")

    if not all([payment_id, order_id, signature]):
        return jsonify({
            "message": "Missing Razorpay payment details."
        }), 400

    db = get_db_connection()

    if db is None:
        return jsonify({
            "message": "Database connection failed"
        }), 500

    cursor = db.cursor(dictionary=True)

    try:
        # 1. Find payment order for logged-in user
        cursor.execute("""
            SELECT payment_id, booking_id, payment_status
            FROM payments
            WHERE razorpay_order_id = %s
            AND user_id = %s
        """, (order_id, session["user_id"]))

        payment = cursor.fetchone()

        if not payment:
            return jsonify({
                "message": "Payment order not found for this user."
            }), 404

        # 2. Verify Razorpay signature
        get_razorpay_client().utility.verify_payment_signature({
            "razorpay_order_id": order_id,
            "razorpay_payment_id": payment_id,
            "razorpay_signature": signature
        })

        # 3. Verify actual Razorpay payment status
        razorpay_payment = get_razorpay_client().payment.fetch(payment_id)

        if razorpay_payment.get("order_id") != order_id:
            return jsonify({
                "message": "Payment does not match this order."
            }), 400

        if razorpay_payment.get("status") != "captured":
            return jsonify({
                "message": "Payment is not captured yet. Please check again."
            }), 409

        # 4. Start database transaction
        db.start_transaction()

        cursor.execute("""
            SELECT
                p.payment_id,
                p.booking_id,
                p.payment_status,
                b.status AS booking_status
            FROM payments p
            JOIN bookings b ON b.booking_id = p.booking_id
            WHERE p.payment_id = %s
            AND p.user_id = %s
            FOR UPDATE
        """, (payment["payment_id"], session["user_id"]))

        booking_payment = cursor.fetchone()

        if not booking_payment:
            db.rollback()
            return jsonify({
                "message": "Booking payment record not found."
            }), 404

        current_payment_status = str(
            booking_payment["payment_status"] or ""
        ).lower()

        current_booking_status = str(
            booking_payment["booking_status"] or ""
        ).lower()

        # 5. Avoid duplicate verification
        if current_payment_status == "paid":
            db.commit()
            return jsonify({
                "message": "Payment is already verified.",
                "booking_id": booking_payment["booking_id"],
                "payment_status": "Paid"
            }), 200

        # 6. Expired or cancelled booking
        # Do not confirm expired/cancelled bookings.
        # No automatic refund is initiated.
        if (
            current_booking_status in ("expired", "cancelled")
            or current_payment_status == "expired"
        ):
            cursor.execute("""
                UPDATE payments
                SET razorpay_payment_id = %s,
                    razorpay_signature = %s,
                    payment_status = 'Paid',
                    updated_at = CURRENT_TIMESTAMP
                WHERE payment_id = %s
                AND user_id = %s
            """, (
                payment_id,
                signature,
                booking_payment["payment_id"],
                session["user_id"]
            ))

            db.commit()

            return jsonify({
                "message": "Payment received, but this booking has expired or been cancelled. Please contact support.",
                "booking_id": booking_payment["booking_id"],
                "payment_status": "Paid",
                "booking_status": booking_payment["booking_status"]
            }), 200

        # 7. Only Pending Payment bookings can be confirmed
        if (
            current_booking_status != "pending payment"
            or current_payment_status != "created"
        ):
            db.rollback()
            return jsonify({
                "message": "This booking cannot be confirmed."
            }), 409

        # 8. Update payment status
        cursor.execute("""
            UPDATE payments
            SET razorpay_payment_id = %s,
                razorpay_signature = %s,
                payment_status = 'Paid',
                updated_at = CURRENT_TIMESTAMP
            WHERE payment_id = %s
            AND user_id = %s
        """, (
            payment_id,
            signature,
            booking_payment["payment_id"],
            session["user_id"]
        ))

        # 9. Confirm booking
        cursor.execute("""
            UPDATE bookings
            SET status = 'Confirmed'
            WHERE booking_id = %s
            AND user_id = %s
            AND status = 'Pending Payment'
        """, (
            booking_payment["booking_id"],
            session["user_id"]
        ))

        if cursor.rowcount != 1:
            db.rollback()
            return jsonify({
                "message": "Booking could not be confirmed."
            }), 409

        db.commit()

        return jsonify({
            "message": "Payment successful! Your hotel booking is confirmed.",
            "booking_id": booking_payment["booking_id"],
            "payment_status": "Paid"
        }), 200

    except razorpay.errors.SignatureVerificationError:
        db.rollback()
        return jsonify({
            "message": "Razorpay signature verification failed."
        }), 400

    except Exception as error:
        db.rollback()
        print("Payment Verification Error:", str(error))

        return jsonify({
            "message": safe_error_message(error)
        }), 500

    finally:
        cursor.close()
        db.close()


@app.route("/user/payment/status/<int:booking_id>", methods=["GET"])
@user_required
def get_hotel_payment_status(booking_id):
    db = get_db_connection()
    if db is None:
        return jsonify({"message": "Database connection failed"}), 500
    cursor = db.cursor(dictionary=True)
    try:
        cursor.execute("""
            SELECT b.booking_id, b.status AS booking_status, p.payment_status,
                   p.razorpay_payment_id, p.amount, p.currency
            FROM bookings b LEFT JOIN payments p ON p.booking_id=b.booking_id
            WHERE b.booking_id=%s AND b.user_id=%s
        """, (booking_id, session["user_id"]))
        result = cursor.fetchone()
        if not result:
            return jsonify({"message": "Booking not found."}), 404
        if result.get("amount") is not None:
            result["amount"] = float(result["amount"])
        return jsonify(result), 200
    finally:
        cursor.close()
        db.close()



if __name__ == "__main__":
    app.run(debug=True, port=5000)
