
import { useState, useEffect } from "react";
import axios from "axios";

const API = "/api/admin/admins";

function ManageAdmins() {
  const [admins, setAdmins] = useState([]);
  const [search, setSearch] = useState("");

  const [editingAdmin, setEditingAdmin] = useState(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Load admins
  const loadAdmins = async () => {
    try {
      const response = await axios.get(API, {
        withCredentials: true
      });

      setAdmins(response.data);

    } catch (error) {
      alert(error.response?.data?.message || "Failed to load admins");
    }
  };

  useEffect(() => {
    loadAdmins();
  }, []);

  // Add new admin
  const handleAdd = async (e) => {
    e.preventDefault();

    try {
      const response = await axios.post(
        "/api/admin/create-admin",
        {
          username: name.trim(),
          email: email.trim().toLowerCase(),
          password
        },
        { withCredentials: true }
      );

      alert(response.data.message);

      setName("");
      setEmail("");
      setPassword("");

      loadAdmins();

    } catch (error) {
      alert(error.response?.data?.message || "Admin creation failed");
    }
  };

  // Edit admin
  const handleEdit = (admin) => {
    setEditingAdmin(admin.admin_id);
    setName(admin.username);
    setEmail(admin.email);
  };

  // Update admin
  const handleUpdate = async (e) => {
    e.preventDefault();

    try {
      const response = await axios.put(
        `${API}/${editingAdmin}`,
        {
          username: name.trim(),
          email: email.trim().toLowerCase()
        },
        { withCredentials: true }
      );

      alert(response.data.message);

      setEditingAdmin(null);
      setName("");
      setEmail("");

      loadAdmins();

    } catch (error) {
      alert(error.response?.data?.message || "Update failed");
    }
  };

  // Delete admin
  const handleDelete = async (adminId) => {
    if (!window.confirm("Are you sure you want to delete this Sub Admin?")) {
      return;
    }

    try {
      const response = await axios.delete(`${API}/${adminId}`, {
        withCredentials: true
      });

      alert(response.data.message);
      loadAdmins();

    } catch (error) {
      alert(error.response?.data?.message || "Delete failed");
    }
  };

  // Search admins
  const filteredAdmins = admins.filter((admin) =>
    admin.username.toLowerCase().includes(search.toLowerCase()) ||
    admin.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="container mt-4">

      <h2 className="mb-4">Manage Admins</h2>

      {/* Add Admin Form */}
      {editingAdmin === null && (
        <form onSubmit={handleAdd} className="card card-body mb-4">

          <h5>Add New Admin</h5>

          <input
            type="text"
            className="form-control mb-2"
            placeholder="Username"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />

          <input
            type="email"
            className="form-control mb-2"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <input
            type="password"
            className="form-control mb-3"
            placeholder="Password (minimum 8 characters)"
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <button type="submit" className="btn btn-success">
            Add Admin
          </button>

        </form>
      )}

      {/* Search */}
      <input
        type="text"
        className="form-control mb-3"
        placeholder="Search by name or email"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {/* Edit Admin Form */}
      {editingAdmin !== null && (
        <form onSubmit={handleUpdate} className="card card-body mb-4">

          <h5>Edit Admin</h5>

          <input
            type="text"
            className="form-control mb-2"
            placeholder="Username"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />

          <input
            type="email"
            className="form-control mb-3"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <div>
            <button type="submit" className="btn btn-success me-2">
              Update
            </button>

            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setEditingAdmin(null);
                setName("");
                setEmail("");
              }}
            >
              Cancel
            </button>
          </div>

        </form>
      )}

      {/* Admins Table */}
      <div className="table-responsive">

        <table className="table table-bordered table-striped">

          <thead className="table-dark">
            <tr>
              <th>S.No</th>
              <th>Admin Name</th>
              <th>Email Address</th>
              <th>Role</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {filteredAdmins.length > 0 ? (
              filteredAdmins.map((admin, index) => (
                <tr key={admin.admin_id}>

                  <td>{index + 1}</td>

                  <td>{admin.username}</td>

                  <td>{admin.email}</td>

                  <td>
                    {admin.admin_role === "main_admin"
                      ? "Main Admin"
                      : "Sub Admin"}
                  </td>

                  <td>
                    <button
                      className="btn btn-primary btn-sm me-2"
                      onClick={() => handleEdit(admin)}
                    >
                      Edit
                    </button>

                    {/* Hide Delete button for Main Admin */}
                    {admin.admin_role !== "main_admin" && (
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDelete(admin.admin_id)}
                      >
                        Delete
                      </button>
                    )}
                  </td>

                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="5" className="text-center">
                  No admins found
                </td>
              </tr>
            )}
          </tbody>

        </table>

      </div>

    </div>
  );
}

export default ManageAdmins;
