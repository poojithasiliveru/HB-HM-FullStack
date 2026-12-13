
import { useState, useEffect } from "react";
import RoomCard from "./RoomCard";

function FeaturedProperties() {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchRooms() {
      try {
        const response = await fetch("/api/user/rooms");

        if (response.ok) {
          const data = await response.json();
          setRooms(data);
        }
      } catch (error) {
        console.error("Rooms Fetch Error:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchRooms();
  }, []);

  return (
    <div className="container my-5">
      <h2 className="text-center mb-4">Featured Properties</h2>

      {loading ? (
        <p className="text-center">Loading properties...</p>
      ) : rooms.length === 0 ? (
        <p className="text-center">No properties available.</p>
      ) : (
        <div className="row g-4">
          {rooms.slice(0, 3).map((room) => (
            <div className="col-md-4" key={room.room_id}>
              <RoomCard
                room={{
                  id: room.room_id,
                  name: room.property_name,
                  location: room.location,
                  price: room.price_per_night,
                  description: room.description,
                  image: room.image_url,
                  type: room.property_type
                }}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default FeaturedProperties;
