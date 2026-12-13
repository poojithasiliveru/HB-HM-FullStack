
import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";

const API = "/api";

function Dashboard() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  // FETCH USER AND BOOKINGS FROM FLASK
  useEffect(() => {
    async function loadDashboard() {
      try {
        // Get logged-in user from session
        const userResponse = await axios.get(`${API}/auth/me`, {
          withCredentials: true
        });

        if (userResponse.data.role !== "user") {
          navigate("/login");
          return;
        }

        setUser(userResponse.data);

        // Get logged-in user's bookings
        const bookingResponse = await axios.get(
          `${API}/user/bookings`,
          {
            params: { email: userResponse.data.email },
            withCredentials: true
          }
        );

        setBookings(bookingResponse.data);

      } catch (error) {
        console.error("Dashboard Error:", error);

        if (error.response?.status === 401) {
          setMessage("Please login to view your dashboard.");
        } else {
          setMessage(
            error.response?.data?.message ||
            "Unable to load dashboard details."
          );
        }

      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, [navigate]);

  if (loading) {
    return (
      <div className="container my-5 text-center">
        <div className="spinner-border text-primary"></div>
        <p className="mt-2">Loading dashboard...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container my-5 text-center">
        <h3>Please Login</h3>

        {message && (
          <p className="text-danger">{message}</p>
        )}

        <button
          className="btn btn-primary mt-3"
          onClick={() => navigate("/login")}
        >
          Login
        </button>
      </div>
    );
  }

  return (
    <div className="container my-5">

      <h2>My Dashboard</h2>

      <p className="text-secondary">
        Welcome {user.username || "User"} to your StayEase account.
      </p>

      <p>
        <b>Email:</b> {user.email}
      </p>

      {message && (
        <div className="alert alert-warning">{message}</div>
      )}

      <div className="row g-4 mt-2">

        {/* My Bookings */}
        <div className="col-md-4">
          <div className="card shadow-sm h-100">
            <div className="card-body">

              <h5>My Bookings</h5>

              <h3 className="text-primary">
                {bookings.length}
              </h3>

              <p>
                {bookings.length > 0
                  ? `You have ${bookings.length} booking(s).`
                  : "You have no bookings yet."}
              </p>

              <Link
                to={bookings.length > 0 ? "/my-bookings" : "/rooms"}
                className="btn btn-primary"
              >
                {bookings.length > 0
                  ? "View My Bookings"
                  : "Explore Rooms"}
              </Link>

            </div>
          </div>
        </div>

        {/* My Profile */}
        <div className="col-md-4">
          <div className="card shadow-sm h-100">
            <div className="card-body">

              <h5>My Profile</h5>

              <p>{user.username || "User"}</p>

              <p className="text-secondary">
                Manage your account information.
              </p>

              <Link
                to="/profile"
                className="btn btn-outline-primary"
              >
                View Profile
              </Link>

            </div>
          </div>
        </div>

      </div>
    </div>
  );
}

export default Dashboard;
