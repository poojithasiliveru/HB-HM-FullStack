
import { useState, useEffect } from "react";
import axios from "axios";

const API = "/api/admin/users";

function ManageUsers() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [editingUser, setEditingUser] = useState(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");

  // Load users from Flask backend
  const loadUsers = async () => {
    try {
      const response = await axios.get(API, {
        withCredentials: true
      });
      setUsers(response.data);
    } catch (error) {
      alert(error.response?.data?.message || "Failed to load users");
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  // Edit user
  const handleEdit = (user) => {
    setEditingUser(user.user_id);
    setName(user.username);
    setEmail(user.email);
  };

  // Update user
  const handleUpdate = async (e) => {
    e.preventDefault();

    try {
      await axios.put(
        `${API}/${editingUser}`,
        {
          username: name.trim(),
          email: email.trim()
        },
        { withCredentials: true }
      );

      alert("User updated successfully!");
      setEditingUser(null);
      setName("");
      setEmail("");
      loadUsers();

    } catch (error) {
      alert(error.response?.data?.message || "Update failed");
    }
  };

  // Delete user
  const handleDelete = async (userId) => {
    if (!window.confirm("Are you sure you want to delete this user?")) {
      return;
    }

    try {
      const response = await axios.delete(`${API}/${userId}`, {
        withCredentials: true
      });

      alert(response.data.message);
      loadUsers();

    } catch (error) {
      alert(error.response?.data?.message || "Delete failed");
    }
  };

  // Search users
  const filteredUsers = users.filter((user) =>
    user.username.toLowerCase().includes(search.toLowerCase()) ||
    user.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="container mt-4">
      <h2 className="mb-4">Manage Users</h2>

      <input
        type="text"
        className="form-control mb-3"
        placeholder="Search by name or email"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {editingUser !== null && (
        <form onSubmit={handleUpdate} className="card card-body mb-4">
          <h5>Edit User</h5>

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

          <div>
            <button type="submit" className="btn btn-success me-2">
              Update
            </button>

            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setEditingUser(null)}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="table-responsive">
        <table className="table table-bordered table-striped">
          <thead className="table-dark">
            <tr>
              <th>S.No</th>
              <th>User Name</th>
              <th>Email Address</th>
              <th>Role</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {filteredUsers.length > 0 ? (
              filteredUsers.map((user, index) => (
                <tr key={user.user_id}>
                  <td>{index + 1}</td>
                  <td>{user.username}</td>
                  <td>{user.email}</td>
                  <td>User</td>
                  <td>
                    <button
                      className="btn btn-primary btn-sm me-2"
                      onClick={() => handleEdit(user)}
                    >
                      Edit
                    </button>

                    <button
                      className="btn btn-danger btn-sm"
                      onClick={() => handleDelete(user.user_id)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="5" className="text-center">
                  No users found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default ManageUsers;
