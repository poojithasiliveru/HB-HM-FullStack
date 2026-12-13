import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

function Signup() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  async function handleSignup(e) {
    e.preventDefault();
    setMessage("");
    const enteredName = name.trim();
    const enteredEmail = email.trim().toLowerCase();
    if (!enteredName || !enteredEmail || !password) {
      setMessage("Please fill all fields.");
      return;
    }
    if (password.length < 8) {
      setMessage("Password must contain at least 8 characters.");
      return;
    }
    try {
      setLoading(true);
      const response = await fetch("/api/user/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: enteredName, email: enteredEmail, password })
      });
      const data = await response.json();
      if (!response.ok) {
        setMessage(data.message || "Registration failed.");
        return;
      }
      navigate("/verify-otp", { state: { email: enteredEmail, purpose: "register" } });
    } catch (error) {
      console.error("Registration error:", error);
      setMessage("Unable to connect to backend.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container my-5">
      <div className="row justify-content-center">
        <div className="col-md-6 col-lg-5">
          <div className="card shadow-sm"><div className="card-body p-4">
            <h2 className="text-center mb-4">User Registration</h2>
            <form onSubmit={handleSignup}>
              <label className="form-label">Full Name</label>
              <input className="form-control mb-3" value={name} onChange={e => setName(e.target.value)} required />
              <label className="form-label">Email</label>
              <input type="email" className="form-control mb-3" value={email} onChange={e => setEmail(e.target.value)} required />
              <label className="form-label">Password</label>
              <input type="password" className="form-control mb-3" minLength={8} value={password} onChange={e => setPassword(e.target.value)} required />
              <button className="btn btn-primary w-100" disabled={loading}>{loading ? "Sending OTP..." : "Register & Send OTP"}</button>
            </form>
            {message && <div className="alert alert-danger mt-3">{message}</div>}
            <p className="text-center mt-3">Already have an account? <Link to="/login">Login</Link></p>
          </div></div>
        </div>
      </div>
    </div>
  );
}
export default Signup;
