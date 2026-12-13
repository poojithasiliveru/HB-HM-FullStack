
import { useState, useEffect } from "react";
import axios from "axios";

const API = "/api/admin/bookings";

function ManageBookings() {
  const [bookings, setBookings] = useState([]);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("All");

  // Load bookings from MySQL
  async function loadBookings() {
    try {
      const response = await axios.get(API, {
        withCredentials: true
      });

      setBookings(response.data);
    } catch (error) {
      console.error("Unable to load bookings:", error);
    }
  }

  useEffect(() => {
    loadBookings();
  }, []);

  // Update Booking Status
  async function updateStatus(bookingId, newStatus) {
    try {
      await axios.put(
        `${API}/${bookingId}`,
        { status: newStatus },
        { withCredentials: true }
      );

      loadBookings();
      alert("Booking status updated successfully!");
    } catch (error) {
      console.error(error);
      alert("Unable to update booking status");
    }
  }

  // Delete Booking
  async function deleteBooking(bookingId) {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this booking?"
    );

    if (!confirmDelete) return;

    try {
      await axios.delete(`${API}/${bookingId}`, {
        withCredentials: true
      });

      loadBookings();
      alert("Booking deleted successfully!");
    } catch (error) {
      console.error(error);
      alert("Unable to delete booking");
    }
  }

  // Search and Filter
  const filteredBookings = bookings.filter((booking) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      (booking.username || "").toLowerCase().includes(searchText) ||
      (booking.email || "").toLowerCase().includes(searchText) ||
      (booking.property_name || "").toLowerCase().includes(searchText) ||
      (booking.location || "").toLowerCase().includes(searchText);

    const matchesStatus =
      filterStatus === "All" ||
      booking.status === filterStatus;

    return matchesSearch && matchesStatus;
  });

  function getStatusClass(status) {
    if (status === "Confirmed") return "bg-success";
    if (status === "Cancelled") return "bg-danger";
    return "bg-warning text-dark";
  }

  return (
    <div className="container my-5">

      <h2 className="text-center mb-4">
        Manage Bookings
      </h2>

      {/* Booking Statistics */}
      <div className="row mb-4">

        <div className="col-md-4 mb-3">
          <div className="card shadow p-3 text-center">
            <h5>Total Bookings</h5>
            <h3 className="text-primary">{bookings.length}</h3>
          </div>
        </div>

        <div className="col-md-4 mb-3">
          <div className="card shadow p-3 text-center">
            <h5>Confirmed Bookings</h5>
            <h3 className="text-success">
              {bookings.filter((b) => b.status === "Confirmed").length}
            </h3>
          </div>
        </div>

        <div className="col-md-4 mb-3">
          <div className="card shadow p-3 text-center">
            <h5>Pending Bookings</h5>
            <h3 className="text-warning">
              {bookings.filter((b) => b.status === "Pending").length}
            </h3>
          </div>
        </div>

      </div>

      {/* Search and Filter */}
      <div className="card shadow p-3 mb-4">
        <div className="row">

          <div className="col-md-8 mb-2">
            <input
              type="text"
              className="form-control"
              placeholder="Search by customer, email or location"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="col-md-4 mb-2">
            <select
              className="form-select"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
            >
              <option value="All">All Bookings</option>
              <option value="Pending">Pending</option>
              <option value="Confirmed">Confirmed</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>

        </div>
      </div>

      {/* Bookings Table */}
      <div className="card shadow p-4">

        <h4 className="mb-4">All Customer Bookings</h4>

        {filteredBookings.length === 0 ? (
          <p className="text-center text-muted">
            No bookings found.
          </p>
        ) : (

          <div className="table-responsive">

            <table className="table table-bordered table-hover align-middle">

              <thead className="table-dark">
                <tr>
                  <th>Customer</th>
                  <th>Property</th>
                  <th>Location</th>
                  <th>Check-In</th>
                  <th>Check-Out</th>
                  <th>Guests</th>
                  <th>Price</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredBookings.map((booking) => (

                  <tr key={booking.booking_id}>

                    <td>
                      <strong>{booking.username || "N/A"}</strong>
                      <br />
                      <small>{booking.email || "N/A"}</small>
                    </td>

                    <td>{booking.property_name || "N/A"}</td>

                    <td>{booking.location || "N/A"}</td>

                    <td>
                      {booking.check_in
                        ? String(booking.check_in).slice(0, 10)
                        : "N/A"}
                    </td>

                    <td>
                      {booking.check_out
                        ? String(booking.check_out).slice(0, 10)
                        : "N/A"}
                    </td>

                    <td>{booking.guests || "N/A"}</td>

                    <td>₹{booking.total_price || 0}</td>

                    <td>
                      <span className={`badge ${getStatusClass(booking.status)}`}>
                        {booking.status}
                      </span>
                    </td>

                    <td>
                      <select
                        className="form-select form-select-sm mb-2"
                        value={booking.status}
                        onChange={(e) =>
                          updateStatus(booking.booking_id, e.target.value)
                        }
                      >
                        <option value="Pending">Pending</option>
                        <option value="Confirmed">Confirmed</option>
                        <option value="Cancelled">Cancelled</option>
                      </select>

                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => deleteBooking(booking.booking_id)}
                      >
                        Delete
                      </button>
                    </td>

                  </tr>

                ))}
              </tbody>

            </table>

          </div>

        )}

      </div>

    </div>
  );
}

export default ManageBookings;
