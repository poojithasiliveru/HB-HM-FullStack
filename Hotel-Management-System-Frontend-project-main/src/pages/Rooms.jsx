
import { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import axios from "axios";
import RoomCard from "../components/RoomCard";

const API = "/api/user/rooms";

const types = ["Hotel", "Villa", "Cottage", "Apartment", "Resort"];

function Rooms() {
  const location = useLocation();

  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // SEARCH
  const [search, setSearch] = useState(
    new URLSearchParams(location.search).get("location") || ""
  );

  // FILTER
  const [type, setType] = useState("All");

  // GET ROOMS FROM MYSQL
  useEffect(() => {
    async function fetchRooms() {
      try {
        setLoading(true);
        setError("");

        const response = await axios.get(API);

        // Convert MySQL fields to existing frontend fields
        const formattedRooms = response.data.map((item) => ({
          id: item.room_id,
          name: item.property_name,
          image: item.image_url,
          location: item.location,
          type: item.property_type,
          description: item.description,
          price: Number(item.price_per_night)
        }));

        setRooms(formattedRooms);

      } catch (err) {
        console.error("Fetch Rooms Error:", err);
        setError("Unable to load rooms. Please try again.");
      } finally {
        setLoading(false);
      }
    }

    fetchRooms();
  }, []);

  // SEARCH AND FILTER
  const filteredRooms = rooms.filter((room) => {
    const text = search.toLowerCase();

    return (
      (
        (room.name || "").toLowerCase().includes(text) ||
        (room.location || "").toLowerCase().includes(text)
      ) &&
      (type === "All" || room.type === type)
    );
  });

  return (
    <div className="container my-5">

      <div className="mb-3">
        <h2>Explore Rooms</h2>

        <p className="text-secondary">
          Find your perfect stay with StayEase.
        </p>
      </div>

      {/* SEARCH AND FILTER */}

      <div className="row g-3 mb-4">

        <div className="col-md-6">
          <input
            type="text"
            className="form-control"
            placeholder="Search room or location"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="col-md-6">
          <select
            className="form-select"
            value={type}
            onChange={(e) => setType(e.target.value)}
          >
            <option value="All">All Properties</option>

            {types.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

      </div>

      {/* LOADING */}

      {loading && (
        <div className="text-center my-5">
          <div className="spinner-border text-primary"></div>
          <p className="mt-2">Loading rooms...</p>
        </div>
      )}

      {/* ERROR */}

      {!loading && error && (
        <div className="alert alert-danger">
          {error}
        </div>
      )}

      {/* ROOM CARDS */}

      {!loading && !error && (
        <>
          <p>{filteredRooms.length} properties found</p>

          <div className="row g-4">

            {filteredRooms.map((room) => (
              <div
                className="col-12 col-md-6 col-lg-4"
                key={room.id}
              >
                <RoomCard room={room} />
              </div>
            ))}

          </div>

          {/* NO ROOMS FOUND */}

          {filteredRooms.length === 0 && (
            <div className="alert alert-info mt-4">
              No rooms found. Try another search.
            </div>
          )}
        </>
      )}

    </div>
  );
}

export default Rooms;
