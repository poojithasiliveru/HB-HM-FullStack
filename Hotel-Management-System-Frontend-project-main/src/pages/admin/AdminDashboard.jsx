
import { useState, useEffect } from "react";

function AdminDashboard() {
  const [stats, setStats] = useState({
    total_rooms: 0,
    total_bookings: 0,
    total_users: 0,
    total_revenue: 0
  });

  useEffect(() => {
    async function fetchStats() {
      try {
        const response = await fetch("/api/admin/dashboard-stats", {
          method: "GET",
          credentials: "include"
        });

        if (response.ok) {
          const data = await response.json();
          setStats(data);
        }
      } catch (error) {
        console.error("Dashboard Stats Error:", error);
      }
    }

    fetchStats();
  }, []);

  return (
    <div className="container-fluid p-4">

      <h2 className="mb-4">Admin Dashboard</h2>

      <div className="row g-4">

        <div className="col-md-3">
          <div className="card shadow-sm p-3">
            <h5>Total Rooms</h5>
            <h2>{stats.total_rooms}</h2>
          </div>
        </div>

        <div className="col-md-3">
          <div className="card shadow-sm p-3">
            <h5>Total Bookings</h5>
            <h2>{stats.total_bookings}</h2>
          </div>
        </div>

        <div className="col-md-3">
          <div className="card shadow-sm p-3">
            <h5>Total Users</h5>
            <h2>{stats.total_users}</h2>
          </div>
        </div>

        <div className="col-md-3">
          <div className="card shadow-sm p-3">
            <h5>Total Revenue</h5>
            <h2>
              ₹{Number(stats.total_revenue).toLocaleString("en-IN")}
            </h2>
          </div>
        </div>

      </div>

    </div>
  );
}

export default AdminDashboard;
