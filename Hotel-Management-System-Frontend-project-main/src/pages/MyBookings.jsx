
import { useState, useEffect } from "react";
import axios from "axios";

const API = "/api";

function MyBookings() {
  const [email, setEmail] = useState("");
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState({
    check_in: "",
    check_out: "",
    guests: 1
  });

  // FETCH LOGGED-IN USER FROM FLASK SESSION
  useEffect(() => {
    async function fetchUser() {
      try {
        const response = await axios.get(`${API}/auth/me`, {
          withCredentials: true
        });

        if (response.data.role !== "user") {
          setMessage("Please login as a user to view bookings.");
          setLoading(false);
          return;
        }

        setEmail(response.data.email);
        fetchBookings(response.data.email);

      } catch (error) {
        console.error("Session Error:", error);
        setMessage("Please login to view your bookings.");
        setLoading(false);
      }
    }

    fetchUser();
  }, []);

  // FETCH USER BOOKINGS
  async function fetchBookings(userEmail) {
    try {
      setLoading(true);
      setMessage("");

      const response = await axios.get(`${API}/user/bookings`, {
        params: { email: userEmail },
        withCredentials: true
      });

      setBookings(response.data);

    } catch (error) {
      console.error("Fetch Bookings Error:", error);
      setMessage(
        error.response?.data?.message || "Unable to load bookings."
      );
    } finally {
      setLoading(false);
    }
  }

  // EDIT BOOKING
  function handleEdit(booking) {
    setEditingId(booking.booking_id);

    setForm({
      check_in: booking.check_in,
      check_out: booking.check_out,
      guests: booking.guests
    });
  }

  // UPDATE FORM
  function handleChange(e) {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value
    }));
  }

  // SAVE UPDATED BOOKING
  async function handleUpdate(bookingId) {
    if (!form.check_in || !form.check_out) {
      alert("Please select both dates.");
      return;
    }

    if (form.check_out <= form.check_in) {
      alert("Check-out must be after check-in.");
      return;
    }

    try {
      const response = await axios.put(
        `${API}/user/bookings/${bookingId}`,
        {
          email,
          check_in: form.check_in,
          check_out: form.check_out,
          guests: Number(form.guests)
        },
        {
          withCredentials: true
        }
      );

      alert(response.data.message);

      setEditingId(null);
      fetchBookings(email);

    } catch (error) {
      console.error("Update Booking Error:", error);
      alert(
        error.response?.data?.message || "Unable to update booking."
      );
    }
  }

  // DELETE BOOKING
  async function handleDelete(bookingId) {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this booking?"
    );

    if (!confirmDelete) return;

    try {
      const response = await axios.delete(
        `${API}/user/bookings/${bookingId}`,
        {
          data: { email },
          withCredentials: true
        }
      );

      alert(response.data.message);
      fetchBookings(email);

    } catch (error) {
      console.error("Delete Booking Error:", error);
      alert(
        error.response?.data?.message || "Unable to delete booking."
      );
    }
  }

  if (loading) {
    return (
      <div className="container my-5 text-center">
        <div className="spinner-border text-primary"></div>
        <p className="mt-2">Loading your bookings...</p>
      </div>
    );
  }

  return (
    <div className="container my-5">
      <h2 className="mb-4">My Bookings</h2>

      {message && (
        <div className="alert alert-info">{message}</div>
      )}

      {!message && bookings.length === 0 && (
        <div className="alert alert-info">
          You have no bookings yet.
        </div>
      )}

      <div className="row g-4">
        {bookings.map((booking) => (
          <div className="col-12" key={booking.booking_id}>
            <div className="card shadow-sm">
              <div className="row g-0">

                <div className="col-md-4">
                  <img
                    src={booking.image_url}
                    alt={booking.property_name}
                    className="img-fluid rounded-start w-100"
                    style={{
                      height: "100%",
                      minHeight: "250px",
                      objectFit: "cover"
                    }}
                  />
                </div>

                <div className="col-md-8">
                  <div className="card-body">

                    <h4>{booking.property_name}</h4>

                    <p className="text-secondary">
                      {booking.location}
                    </p>

                    <p>
                      <strong>Customer:</strong> {booking.username}
                    </p>

                    <p>
                      <strong>Email:</strong> {booking.email}
                    </p>

                    <p>
                      <strong>Price per night:</strong>{" "}
                      ₹{booking.price_per_night}
                    </p>

                    <p>
                      <strong>Total Amount:</strong>{" "}
                      ₹{booking.total_price}
                    </p>

                    <p>
                      <strong>Payment Status:</strong>{" "}
                      <span className={`badge ${
                        booking.payment_status === "Paid" ? "bg-success" : "bg-warning text-dark"
                      }`}>
                        {booking.payment_status || "Not Paid"}
                      </span>
                    </p>

                    {booking.razorpay_payment_id && (
                      <p><strong>Razorpay Payment ID:</strong> {booking.razorpay_payment_id}</p>
                    )}

                    <p>
                      <strong>Status:</strong>{" "}
                      <span className={`badge ${
                        booking.status === "Confirmed"
                          ? "bg-success"
                          : booking.status === "Cancelled"
                          ? "bg-danger"
                          : "bg-warning text-dark"
                      }`}>
                        {booking.status}
                      </span>
                    </p>

                    {editingId === booking.booking_id ? (
                      <div className="mt-3">

                        <label className="form-label">
                          Check-in
                        </label>

                        <input
                          type="date"
                          name="check_in"
                          className="form-control mb-2"
                          value={form.check_in}
                          onChange={handleChange}
                        />

                        <label className="form-label">
                          Check-out
                        </label>

                        <input
                          type="date"
                          name="check_out"
                          className="form-control mb-2"
                          value={form.check_out}
                          min={form.check_in}
                          onChange={handleChange}
                        />

                        <label className="form-label">
                          Guests
                        </label>

                        <input
                          type="number"
                          name="guests"
                          min="1"
                          className="form-control mb-3"
                          value={form.guests}
                          onChange={handleChange}
                        />

                        <button
                          className="btn btn-success me-2"
                          onClick={() => handleUpdate(booking.booking_id)}
                        >
                          Save Changes
                        </button>

                        <button
                          className="btn btn-secondary"
                          onClick={() => setEditingId(null)}
                        >
                          Cancel
                        </button>

                      </div>
                    ) : (
                      <>
                        <p>
                          <strong>Check-in:</strong> {booking.check_in}
                        </p>

                        <p>
                          <strong>Check-out:</strong> {booking.check_out}
                        </p>

                        <p>
                          <strong>Guests:</strong> {booking.guests}
                        </p>

                        {booking.status !== "Cancelled" && booking.payment_status !== "Paid" && (
                          <button
                            className="btn btn-primary me-2"
                            onClick={() => handleEdit(booking)}
                          >
                            Edit
                          </button>
                        )}

                        {booking.payment_status !== "Paid" && (
                          <button
                            className="btn btn-danger"
                            onClick={() => handleDelete(booking.booking_id)}
                          >
                            Delete
                          </button>
                        )}
                      </>
                    )}

                  </div>
                </div>

              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default MyBookings;
