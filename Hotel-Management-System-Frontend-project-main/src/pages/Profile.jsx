
import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";

function Profile() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  // FETCH USER DETAILS FROM FLASK SESSION
  useEffect(() => {
    async function fetchProfile() {
      try {
        const response = await axios.get("/api/auth/me", {
          withCredentials: true
        });

        if (response.data.role !== "user") {
          navigate("/login");
          return;
        }

        setUser(response.data);

      } catch (error) {
        console.error("Profile Error:", error);
        setMessage("Please login to view your profile.");

      } finally {
        setLoading(false);
      }
    }

    fetchProfile();
  }, [navigate]);

  if (loading) {
    return (
      <div className="container my-5 text-center">
        <div className="spinner-border text-primary"></div>
        <p>Loading profile...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container my-5 text-center">
        <h3>Please Login</h3>
        <p>{message}</p>

        <button
          className="btn btn-primary"
          onClick={() => navigate("/login")}
        >
          Login
        </button>
      </div>
    );
  }

  return (
    <div className="container my-5">
      <div
        className="card p-4 shadow mx-auto"
        style={{ maxWidth: "500px" }}
      >
        <h3>My Profile</h3>
        <hr />

        <p>
          <b>User ID:</b> {user.user_id}
        </p>

        <p>
          <b>Name:</b> {user.username}
        </p>

        <p>
          <b>Email:</b> {user.email}
        </p>

        <p>
          <b>Role:</b> {user.role}
        </p>

        <Link to="/dashboard" className="btn btn-primary">
          Back to Dashboard
        </Link>
      </div>
    </div>
  );
}

export default Profile;
