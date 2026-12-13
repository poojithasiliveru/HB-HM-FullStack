
import { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";

function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();

  const [userRole, setUserRole] = useState(null);
  const [adminRole, setAdminRole] = useState(null);
  const [loading, setLoading] = useState(true);

  const isAdmin = userRole === "admin";
  const isUser = userRole === "user";
  const isMainAdmin = adminRole === "main_admin";

  // CHECK FLASK SESSION
  useEffect(() => {
    async function checkSession() {
      try {
        const response = await fetch("/api/auth/me", {
          method: "GET",
          credentials: "include"
        });

        if (response.ok) {
          const data = await response.json();

          setUserRole(data.role);
          setAdminRole(data.admin_role || null);
        } else {
          setUserRole(null);
          setAdminRole(null);
        }
      } catch (error) {
        console.error("Navbar Session Error:", error);
        setUserRole(null);
        setAdminRole(null);
      } finally {
        setLoading(false);
      }
    }

    checkSession();
  }, [location.pathname]);

  // LOGOUT
  async function handleLogout() {
    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include"
      });

      if (response.ok) {
        setUserRole(null);
        setAdminRole(null);
        navigate("/login");
      } else {
        alert("Unable to logout.");
      }
    } catch (error) {
      console.error("Logout Error:", error);
      alert("Unable to connect to backend.");
    }
  }

  if (loading) {
    return null;
  }

  return (
    <nav className="navbar navbar-expand-lg navbar-light bg-white shadow">
      <div className="container">

        <Link
          to={isAdmin ? "/admin/dashboard" : "/"}
          className="navbar-brand text-primary fw-bold"
        >
          {isAdmin ? "HOTEL ADMIN" : "StayEase"}
        </Link>

        <button
          className="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#menu"
          aria-controls="menu"
          aria-expanded="false"
          aria-label="Toggle navigation"
        >
          <span className="navbar-toggler-icon"></span>
        </button>

        <div className="collapse navbar-collapse" id="menu">
          <ul className="navbar-nav ms-auto align-items-lg-center">

            {isAdmin ? (
              <>
                <li className="nav-item">
                  <Link className="nav-link" to="/admin/dashboard">
                    Dashboard
                  </Link>
                </li>

                {/* MAIN ADMIN ONLY */}
                {isMainAdmin && (
                  <li className="nav-item">
                    <Link className="nav-link" to="/manage-admins">
                      Manage Admins
                    </Link>
                  </li>
                )}

                <li className="nav-item">
                  <Link className="nav-link" to="/admin/rooms">
                    Manage Rooms
                  </Link>
                </li>

                <li className="nav-item">
                  <Link className="nav-link" to="/admin/bookings">
                    Manage Bookings
                  </Link>
                </li>

                <li className="nav-item">
                  <Link className="nav-link" to="/admin/users">
                    Manage Users
                  </Link>
                </li>

                <li className="nav-item ms-lg-2">
                  <button
                    className="btn btn-danger"
                    onClick={handleLogout}
                  >
                    Logout
                  </button>
                </li>
              </>
            ) : (
              <>
                <li className="nav-item">
                  <Link className="nav-link" to="/">
                    Home
                  </Link>
                </li>

                <li className="nav-item">
                  <Link className="nav-link" to="/rooms">
                    Rooms
                  </Link>
                </li>

                <li className="nav-item">
                  <Link className="nav-link" to="/about">
                    About Us
                  </Link>
                </li>

                <li className="nav-item">
                  <Link className="nav-link" to="/contact">
                    Contact
                  </Link>
                </li>

                {isUser ? (
                  <>
                    <li className="nav-item">
                      <Link className="nav-link" to="/dashboard">
                        My Dashboard
                      </Link>
                    </li>

                    <li className="nav-item ms-lg-2">
                      <button
                        className="btn btn-danger"
                        onClick={handleLogout}
                      >
                        Logout
                      </button>
                    </li>
                  </>
                ) : (
                  <>
                    <li className="nav-item">
                      <Link className="nav-link" to="/login">
                        Login
                      </Link>
                    </li>

                    <li className="nav-item ms-lg-2">
                      <Link className="btn btn-primary" to="/signup">
                        Sign Up
                      </Link>
                    </li>
                  </>
                )}
              </>
            )}

          </ul>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;
