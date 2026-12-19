
import { Link, useParams } from "react-router-dom";
import { useState, useEffect } from "react";
import axios from "axios";

const API = "https://hotelpoojitha.duckdns.org/admin/rooms";

function RoomDetails() {
  const { id } = useParams();

  const [room, setRoom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // FETCH ROOM DETAILS FROM MYSQL
  useEffect(() => {
    async function fetchRoom() {
      try {
        setLoading(true);
        setError("");

        const response = await axios.get(API);

        const selectedRoom = response.data.find(
          (item) => String(item.room_id) === String(id)
        );

        if (selectedRoom) {
          setRoom({
            id: selectedRoom.room_id,
            name: selectedRoom.property_name,
            image: selectedRoom.image_url,
            location: selectedRoom.location,
            type: selectedRoom.property_type,
            description: selectedRoom.description,
            price: Number(selectedRoom.price_per_night)
          });
        } else {
          setRoom(null);
        }

      } catch (err) {
        console.error("Room Details Error:", err);
        setError("Unable to load room details.");
      } finally {
        setLoading(false);
      }
    }

    fetchRoom();
  }, [id]);

  // LOADING
  if (loading) {
    return (
      <div className="container my-5 text-center">
        <div className="spinner-border text-primary"></div>
        <p className="mt-2">Loading room details...</p>
      </div>
    );
  }

  // ERROR
  if (error) {
    return (
      <div className="container my-5">
        <div className="alert alert-danger">{error}</div>

        <Link to="/rooms" className="btn btn-primary">
          Back to Rooms
        </Link>
      </div>
    );
  }

  // ROOM NOT FOUND
  if (!room) {
    return (
      <div className="container my-5">
        <h2>Room not found</h2>

        <Link to="/rooms" className="btn btn-primary">
          Back to Rooms
        </Link>
      </div>
    );
  }

  return (
    <div className="container my-5">
      <div className="row g-4">

        <div className="col-md-7">
          <img
            src={room.image}
            alt={room.name}
            className="img-fluid rounded shadow-sm w-100"
          />
        </div>

        <div className="col-md-5">
          <h2>{room.name}</h2>

          <p className="text-secondary">
            Location: {room.location}
          </p>

          <p>
            <strong>Property Type:</strong> {room.type}
          </p>

          <p>{room.description}</p>

          <h4 className="text-primary">
            ₹{room.price}{" "}
            <small className="text-secondary">/ night</small>
          </h4>

          <Link
            to={`/booking/${room.id}`}
            className="btn btn-primary mt-3"
          >
            Book This Room
          </Link>

          <Link
            to="/rooms"
            className="btn btn-outline-secondary mt-3 ms-2"
          >
            Back
          </Link>
        </div>

      </div>
    </div>
  );
}

export default RoomDetails;
