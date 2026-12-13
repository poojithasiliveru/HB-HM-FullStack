import { useState } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";

function ResetPassword() {
  const location = useLocation();
  const navigate = useNavigate();
  const resetToken = location.state?.resetToken || "";
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage("");
    if (!resetToken) {
      setMessage("Reset session is missing. Please verify the OTP again.");
      return;
    }
    if (password !== confirmPassword) {
      setMessage("Passwords do not match.");
      return;
    }
    try {
      setLoading(true);
      const response = await fetch("/api/user/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reset_token: resetToken, new_password: password, confirm_password: confirmPassword })
      });
      const data = await response.json();
      if (!response.ok) {
        setMessage(data.message || "Password reset failed.");
        return;
      }
      alert(data.message);
      navigate("/login", { replace: true });
    } catch (error) {
      console.error(error);
      setMessage("Unable to reset password.");
    } finally {
      setLoading(false);
    }
  }

  return <div className="container my-5"><div className="row justify-content-center"><div className="col-md-6 col-lg-5">
    <div className="card shadow-sm"><div className="card-body p-4">
      <h2 className="text-center mb-3">Create New Password</h2>
      {message && <div className="alert alert-danger">{message}</div>}
      {resetToken ? <form onSubmit={handleSubmit}>
        <label className="form-label">New Password</label>
        <input type="password" className="form-control mb-3" minLength={8} value={password} onChange={e => setPassword(e.target.value)} required />
        <label className="form-label">Confirm Password</label>
        <input type="password" className="form-control mb-3" minLength={8} value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required />
        <button className="btn btn-primary w-100" disabled={loading}>{loading ? "Updating..." : "Reset Password"}</button>
      </form> : <div className="alert alert-warning">No valid reset session. <Link to="/forgot-password">Request a new OTP</Link></div>}
      <p className="text-center mt-3"><Link to="/login">Back to Login</Link></p>
    </div></div>
  </div></div></div>;
}
export default ResetPassword;
