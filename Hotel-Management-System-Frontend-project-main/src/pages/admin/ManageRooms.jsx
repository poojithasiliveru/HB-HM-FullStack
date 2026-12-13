
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

// Flask API through Vite proxy
const API = "/api/admin/rooms";

function ManageRooms() {
  const navigate = useNavigate();

  const initialRoom = {
    name: "",
    location: "",
    price: "",
    type: "Hotel",
    description: "",
    image: ""
  };

  const [room, setRoom] = useState(initialRoom);
  const [rooms, setRooms] = useState([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [editingRoomId, setEditingRoomId] = useState(null);

  // GET ALL ROOMS
  async function fetchRooms() {
    try {
      const response = await axios.get(API, {
        withCredentials: true
      });

      setRooms(response.data);
      setError("");
    } catch (err) {
      console.error("Fetch Rooms Error:", err);

      setError(
        err.response?.data?.message ||
        "Unable to fetch rooms."
      );
    }
  }

  useEffect(() => {
    fetchRooms();
  }, []);

  // HANDLE INPUT
  function handleChange(e) {
    setRoom({
      ...room,
      [e.target.name]: e.target.value
    });
  }

  // ADD OR UPDATE ROOM
  async function handleSubmit(e) {
    e.preventDefault();

    setMessage("");
    setError("");
    setLoading(true);

    const roomData = {
      property_name: room.name,
      image_url: room.image,
      location: room.location,
      property_type: room.type,
      description: room.description,
      price_per_night: Number(room.price)
    };

    try {
      let response;

      if (editingRoomId) {
        // UPDATE ROOM
        response = await axios.put(
          `${API}/${editingRoomId}`,
          roomData,
          {
            withCredentials: true
          }
        );
      } else {
        // ADD ROOM
        response = await axios.post(
          API,
          roomData,
          {
            withCredentials: true
          }
        );
      }

      setMessage(
        response.data.message ||
        (editingRoomId
          ? "Room updated successfully!"
          : "Room added successfully!")
      );

      setRoom(initialRoom);
      setEditingRoomId(null);

      await fetchRooms();

    } catch (err) {
      console.error("Save Room Error:", err);

      setError(
        err.response?.data?.message ||
        "Unable to save room."
      );
    } finally {
      setLoading(false);
    }
  }

  // EDIT ROOM
  function handleEdit(item) {
    setEditingRoomId(item.room_id);

    setRoom({
      name: item.property_name,
      location: item.location,
      price: item.price_per_night,
      type: item.property_type,
      description: item.description || "",
      image: item.image_url || ""
    });

    setMessage("");
    setError("");

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  }

  // CANCEL EDIT
  function handleCancelEdit() {
    setEditingRoomId(null);
    setRoom(initialRoom);
    setMessage("");
    setError("");
  }

  // DELETE ROOM
  async function handleDelete(roomId) {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this room?"
    );

    if (!confirmDelete) return;

    setMessage("");
    setError("");

    try {
      const response = await axios.delete(
        `${API}/${roomId}`,
        {
          withCredentials: true
        }
      );

      setMessage(
        response.data.message ||
        "Room deleted successfully!"
      );

      await fetchRooms();

    } catch (err) {
      console.error("Delete Room Error:", err);

      setError(
        err.response?.data?.message ||
        "Unable to delete room."
      );
    }
  }

  return (
    <div className="container my-5">

      {/* ADD / UPDATE ROOM FORM */}

      <div className="row justify-content-center">
        <div className="col-md-8 col-lg-7">

          <div className="card shadow-sm">
            <div className="card-body p-4">

              <h2>
                {editingRoomId ? "Update Room" : "Manage Rooms"}
              </h2>

              <p className="text-secondary">
                {editingRoomId
                  ? "Update existing room details."
                  : "Add a new room to StayEase."}
              </p>

              {message && (
                <div className="alert alert-success">
                  {message}
                </div>
              )}

              {error && (
                <div className="alert alert-danger">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit}>

                <div className="mb-3">
                  <label className="form-label">Room Name</label>
                  <input
                    className="form-control"
                    name="name"
                    value={room.name}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label">Location</label>
                  <input
                    className="form-control"
                    name="location"
                    value={room.location}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label">
                    Price per Night (₹)
                  </label>
                  <input
                    type="number"
                    min="1"
                    className="form-control"
                    name="price"
                    value={room.price}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label">Room Type</label>
                  <select
                    className="form-select"
                    name="type"
                    value={room.type}
                    onChange={handleChange}
                  >
                    <option value="Hotel">Hotel</option>
                    <option value="Villa">Villa</option>
                    <option value="Cottage">Cottage</option>
                    <option value="Apartment">Apartment</option>
                    <option value="Resort">Resort</option>
                  </select>
                </div>

                <div className="mb-3">
                  <label className="form-label">Image URL</label>
                  <input
                    type="url"
                    className="form-control"
                    name="image"
                    value={room.image}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-control"
                    rows="3"
                    name="description"
                    value={room.description}
                    onChange={handleChange}
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="btn btn-success me-2"
                  disabled={loading}
                >
                  {loading
                    ? "Please wait..."
                    : editingRoomId
                    ? "Update Room"
                    : "Add Room"}
                </button>

                {editingRoomId && (
                  <button
                    type="button"
                    className="btn btn-secondary me-2"
                    onClick={handleCancelEdit}
                  >
                    Cancel
                  </button>
                )}

                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => navigate("/rooms")}
                >
                  Back to Rooms
                </button>

              </form>
            </div>
          </div>
        </div>
      </div>

      {/* DISPLAY ROOMS */}

      <div className="mt-5">

        <h2 className="mb-4">All Rooms</h2>

        {rooms.length === 0 ? (
          <div className="alert alert-info">
            No rooms available.
          </div>
        ) : (

          <div className="row">

            {rooms.map((item) => (

              <div
                className="col-md-6 col-lg-4 mb-4"
                key={item.room_id}
              >

                <div className="card h-100 shadow-sm">

                  <img
                    src={item.image_url}
                    className="card-img-top"
                    alt={item.property_name}
                    style={{
                      height: "200px",
                      objectFit: "cover"
                    }}
                  />

                  <div className="card-body">

                    <h5 className="card-title">
                      {item.property_name}
                    </h5>

                    <p className="text-secondary mb-2">
                      Location: {item.location}
                    </p>

                    <p>
                      <strong>Type:</strong> {item.property_type}
                    </p>

                    <p>{item.description}</p>

                    <h5 className="text-success">
                      ₹{item.price_per_night} / night
                    </h5>

                    <button
                      className="btn btn-primary me-2 mt-2"
                      onClick={() => handleEdit(item)}
                    >
                      Edit
                    </button>

                    <button
                      className="btn btn-danger mt-2"
                      onClick={() => handleDelete(item.room_id)}
                    >
                      Delete
                    </button>

                  </div>
                </div>

              </div>

            ))}

          </div>
        )}

      </div>

    </div>
  );
}

export default ManageRooms;
