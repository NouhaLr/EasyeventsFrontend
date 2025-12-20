import React, { useState, useRef } from "react";
import Webcam from "react-webcam";
import axios from "axios";
import QRCodeStyling from "qr-code-styling";
import "./PhotoboothStation.css"; // Create this for styling

function PhotoboothStation() {
  const [tagUid, setTagUid] = useState("");
  const [attendeeInfo, setAttendeeInfo] = useState(null);
  const [capturedImage, setCapturedImage] = useState(null);
  const [status, setStatus] = useState("scan");
  const [galleryUrl, setGalleryUrl] = useState("");
  const webcamRef = useRef(null);
  const qrRef = useRef(null);

  const handleScan = async () => {
    if (!tagUid) return;
    try {
      const res = await axios.post("http://localhost:8000/photobooth/scan/", {
        tag_uid: tagUid
      });
      if (res.data.success) {
        setAttendeeInfo(res.data);
        setStatus("ready");
      } else {
        alert(res.data.detail);
      }
    } catch (e) {
      alert("Bracelet not recognized");
    }
  };

  const capture = () => {
    const imageSrc = webcamRef.current.getScreenshot();
    setCapturedImage(imageSrc);
    setStatus("preview");
  };

  const uploadPhoto = async () => {
    try {
      const res = await axios.post("http://localhost:8000/photobooth/capture/", {
        tag_uid: tagUid,
        image: capturedImage,
        event_id: attendeeInfo.event_id || 1  // You can get from attendeeInfo
      });
      setGalleryUrl(res.data.gallery_url);
      setStatus("done");

      // Generate QR code
      const qrCode = new QRCodeStyling({
        width: 300,
        height: 300,
        data: res.data.gallery_url,
        image: "/logo.png", // Optional logo
        dotsOptions: { color: "#4267b2", type: "rounded" },
        backgroundOptions: { color: "#ffffff" },
      });
      qrCode.append(qrRef.current);
    } catch (e) {
      alert("Failed to save photo");
    }
  };

  return (
    <div className="photobooth-fullscreen">
      <h1>📸 EasyEvents Photobooth</h1>

      {status === "scan" && (
        <div className="scan-section">
          <input
            type="text"
            placeholder="Scan your bracelet..."
            value={tagUid}
            onChange={(e) => setTagUid(e.target.value)}
            autoFocus
          />
          <button onClick={handleScan}>START</button>
        </div>
      )}

      {status === "ready" && (
        <div className="camera-section">
          <h2>Welcome {attendeeInfo.customer_name}!</h2>
          <p>at {attendeeInfo.event_name}</p>
          <Webcam
            audio={false}
            ref={webcamRef}
            screenshotFormat="image/jpeg"
            width={800}
            height={600}
          />
          <button className="big-btn" onClick={capture}>📸 TAKE PHOTO</button>
        </div>
      )}

      {status === "preview" && (
        <div className="preview-section">
          <img src={capturedImage} alt="Your photo" />
          <div className="buttons">
            <button onClick={() => setStatus("ready")}>Retake</button>
            <button className="confirm" onClick={uploadPhoto}>✓ Save & Share</button>
          </div>
        </div>
      )}

      {status === "done" && (
        <div className="success-section">
          <h2>Photo Saved! 🎉</h2>
          <p>Scan this QR code with your phone to see all photos!</p>
          <div ref={qrRef} className="qr-code"></div>
          <p>Or visit: <a href={galleryUrl}>{galleryUrl}</a></p>
        </div>
      )}
    </div>
  );
}

export default PhotoboothStation;