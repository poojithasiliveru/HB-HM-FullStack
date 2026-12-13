
import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("user");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();

  async function handleLogin(e) {
    e.preventDefault();
    setMessage("");

    const enteredEmail = email.trim().toLowerCase();

    const endpoint =
  role === "admin"
    ? "/api/admin/login"
    : "/api/user/login";

    try {
      setLoading(true);

      console.log("LOGIN REQUEST:", endpoint);

      const response = await fetch(endpoint, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json"
        },
        body: JSON.stringify({
          email: enteredEmail,
          password: password
        })
      });

      console.log("LOGIN STATUS:", response.status);
      console.log("LOGIN HEADERS:", [...response.headers.entries()]);

      const data = await response.json();

      console.log("LOGIN RESPONSE:", data);

      if (!response.ok) {
        setMessage(data.message || "Invalid email or password");
        return;
      }

      if (data.role !== role) {
        setMessage("Login role mismatch");
        return;
      }

      if (role === "admin") {
        navigate("/admin/dashboard", { replace: true });
      } else {
        const nextPage =
          location.state?.from?.pathname || "/dashboard";

        const destination = nextPage.startsWith("/admin")
          ? "/dashboard"
          : nextPage;

        navigate(destination, { replace: true });
      }

    } catch (error) {
      console.error("LOGIN NETWORK ERROR:", error);
      console.error("ERROR NAME:", error.name);
      console.error("ERROR MESSAGE:", error.message);

      setMessage(
        "Unable to connect to Flask backend. Please check Flask server and CORS settings."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container my-5">
      <div className="row justify-content-center">
        <div className="col-md-6 col-lg-5">
          <div className="card shadow-sm">
            <div className="card-body p-4">

              <h2 className="text-center mb-4">Login</h2>

              <div className="d-flex gap-2 mb-4">

                <button
                  type="button"
                  className={`btn w-50 ${
                    role === "user"
                      ? "btn-primary"
                      : "btn-outline-primary"
                  }`}
                  onClick={() => {
                    setRole("user");
                    setMessage("");
                  }}
                >
                  User Login
                </button>

                <button
                  type="button"
                  className={`btn w-50 ${
                    role === "admin"
                      ? "btn-primary"
                      : "btn-outline-primary"
                  }`}
                  onClick={() => {
                    setRole("admin");
                    setMessage("");
                  }}
                >
                  Admin Login
                </button>

              </div>

              <form onSubmit={handleLogin}>

                <label className="form-label">Email</label>

                <input
                  type="email"
                  className="form-control mb-3"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />

                <label className="form-label">Password</label>

                <input
                  type="password"
                  className="form-control mb-3"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />

                {role === "user" && (
                  <div className="text-end mb-3">
                    <Link to="/forgot-password">Forgot Password?</Link>
                  </div>
                )}

                <button
                  type="submit"
                  className="btn btn-primary w-100"
                  disabled={loading}
                >
                  {loading
                    ? "Logging in..."
                    : role === "user"
                    ? "User Login"
                    : "Admin Login"}
                </button>

              </form>

              {message && (
                <div className="alert alert-danger mt-3">
                  {message}
                </div>
              )}

              {role === "user" && (
                <p className="text-center mt-3">
                  Don't have an account?{" "}
                  <Link to="/signup">Sign Up</Link>
                </p>
              )}

              {role === "admin" && (
                <p className="text-center mt-3">
                  Don't have an admin account?{" "}
                  <Link to="/signup">Register</Link>
                </p>
              )}

            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;
