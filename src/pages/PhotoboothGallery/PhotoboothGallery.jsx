import React, { useEffect, useState } from "react";
import axios from "axios";

function PhotoboothGallery() {
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios.get("http://localhost:8000/photobooth/gallery/")
      .then(res => {
        setPhotos(res.data.photos);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) return <h1>Loading gallery...</h1>;

  return (
    <div style={{ padding: "40px", background: "#f0f0f0", minHeight: "100vh" }}>
      <h1 style={{ textAlign: "center", fontSize: "48px", marginBottom: "40px" }}>
        📸 EasyEvents Photobooth Gallery
      </h1>
      {photos.length === 0 ? (
        <h2 style={{ textAlign: "center" }}>No photos yet! Be the first to take one!</h2>
      ) : (
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
          gap: "30px",
          maxWidth: "1200px",
          margin: "0 auto"
        }}>
          {photos.map(photo => (
            <div key={photo.id} style={{
              background: "white",
              borderRadius: "15px",
              overflow: "hidden",
              boxShadow: "0 10px 20px rgba(0,0,0,0.1)",
              textAlign: "center"
            }}>
              <img 
                src={photo.image_url} 
                alt="Photobooth" 
                style={{ width: "100%", height: "auto" }} 
              />
              <div style={{ padding: "15px" }}>
                <p><strong>{photo.customer}</strong></p>
                <p>{photo.event}</p>
                <p style={{ fontSize: "14px", color: "#666" }}>
                  {new Date(photo.taken_at).toLocaleString()}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default PhotoboothGallery;