import { useState } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";

function VerifyOTP() {
  const location = useLocation();
  const navigate = useNavigate();
  const email = location.state?.email || "";
  const purpose = location.state?.purpose || "register";
  const [otp, setOtp] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  if (!email) {
    return <div className="container my-5"><div className="alert alert-warning">Please start the process again. <Link to="/signup">Go to registration</Link></div></div>;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage("");
    try {
      setLoading(true);
      const endpoint = purpose === "register"
        ? "/api/user/verify-registration-otp"
        : "/api/user/verify-forgot-password-otp";
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp })
      });
      const data = await response.json();
      if (!response.ok) {
        setMessage(data.message || "OTP verification failed.");
        return;
      }
      if (purpose === "register") {
        alert(data.message);
        navigate("/login", { replace: true });
      } else {
        navigate("/reset-password", { state: { resetToken: data.reset_token } });
      }
    } catch (error) {
      console.error(error);
      setMessage("Unable to verify OTP. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container my-5"><div className="row justify-content-center"><div className="col-md-6 col-lg-5">
      <div className="card shadow-sm"><div className="card-body p-4">
        <h2 className="text-center mb-3">Verify Email OTP</h2>
        <p className="text-muted text-center">A six-digit OTP was sent to <strong>{email}</strong>.</p>
        {message && <div className="alert alert-danger">{message}</div>}
        <form onSubmit={handleSubmit}>
          <label className="form-label">Enter OTP</label>
          <input className="form-control mb-3 text-center" inputMode="numeric" maxLength={6} pattern="[0-9]{6}" value={otp} onChange={e => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))} required />
          <button className="btn btn-primary w-100" disabled={loading || otp.length !== 6}>{loading ? "Verifying..." : "Verify OTP"}</button>
        </form>
        <p className="text-center mt-3 mb-0"><Link to="/login">Back to Login</Link></p>
      </div></div>
    </div></div></div>
  );
}
export default VerifyOTP;
