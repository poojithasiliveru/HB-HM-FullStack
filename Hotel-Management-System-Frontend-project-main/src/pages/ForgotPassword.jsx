import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage("");
    try {
      setLoading(true);
      const response = await fetch("/api/user/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase() })
      });
      const data = await response.json();
      if (!response.ok) {
        setMessage(data.message || "Unable to send OTP.");
        return;
      }
      navigate("/verify-otp", { state: { email: email.trim().toLowerCase(), purpose: "forgot_password" } });
    } catch (error) {
      console.error(error);
      setMessage("Unable to connect to backend.");
    } finally {
      setLoading(false);
    }
  }

  return <div className="container my-5"><div className="row justify-content-center"><div className="col-md-6 col-lg-5">
    <div className="card shadow-sm"><div className="card-body p-4">
      <h2 className="text-center mb-3">Forgot Password?</h2>
      <p className="text-muted text-center">Enter your registered email. We will send you an OTP.</p>
      {message && <div className="alert alert-danger">{message}</div>}
      <form onSubmit={handleSubmit}>
        <label className="form-label">Email Address</label>
        <input type="email" className="form-control mb-3" value={email} onChange={e => setEmail(e.target.value)} required />
        <button className="btn btn-primary w-100" disabled={loading}>{loading ? "Sending OTP..." : "Send OTP"}</button>
      </form>
      <p className="text-center mt-3"><Link to="/login">Back to Login</Link></p>
    </div></div>
  </div></div></div>;
}
export default ForgotPassword;
