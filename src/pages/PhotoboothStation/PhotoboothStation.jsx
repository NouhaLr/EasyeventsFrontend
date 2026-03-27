import React, { useState, useRef } from "react";
import Webcam from "react-webcam";
import axios from "axios";
import QRCodeStyling from "qr-code-styling";
import "./PhotoboothStation.css";

function PhotoboothStation() {
  const [tagUid, setTagUid] = useState("");
  const [attendeeInfo, setAttendeeInfo] = useState(null);
  const [capturedImage, setCapturedImage] = useState(null);
  const [status, setStatus] = useState("scan");
  const [galleryUrl, setGalleryUrl] = useState("");
  const webcamRef = useRef(null);
  const qrRef = useRef(null);

  const handleScan = async () => {
    if (!tagUid.trim()) {
      alert("Please enter or scan a bracelet tag");
      return;
    }
    try {
      const res = await axios.post("http://localhost:8000/photobooth/scan/", {
        tag_uid: tagUid,
      });
      if (res.data.success) {
        setAttendeeInfo(res.data);
        setStatus("ready");
      } else {
        alert(res.data.detail);
      }
    } catch (e) {
      alert("Bracelet not recognized or inactive");
    }
  };

  const capture = () => {
    const imageSrc = webcamRef.current.getScreenshot();
    if (imageSrc) {
      setCapturedImage(imageSrc);
      setStatus("preview");
    }
  };

  const uploadPhoto = async () => {
    if (!capturedImage) return;

    try {
      const res = await axios.post(
        "http://localhost:8000/photobooth/capture/",
        {
          tag_uid: tagUid,
          image: capturedImage,
          event_id: attendeeInfo.event_id,
        }
      );

      setGalleryUrl(res.data.gallery_url);
      setStatus("done");

      // Small delay to ensure the div is rendered
      setTimeout(() => {
        if (qrRef.current) {
          const qrCode = new QRCodeStyling({
            width: 300,
            height: 300,
            data: res.data.gallery_url,
            dotsOptions: { color: "#4267b2", type: "rounded" },
            backgroundOptions: { color: "#ffffff" },
            imageOptions: { margin: 10 },
            qrOptions: { errorCorrectionLevel: "H" },
          });
          qrRef.current.innerHTML = ""; // Clear previous
          qrCode.append(qrRef.current);
        }
      }, 100); // 100ms delay is enough
    } catch (e) {
      console.error(e);
      alert("Failed to save photo");
    }
  };

  return (
    <div className="photobooth-fullscreen">
      <h1>📸 EasyEvents Photobooth</h1>

      {status === "scan" && (
        <div className="scan-section">
          <h2>Scan Your Bracelet to Start</h2>
          <input
            type="text"
            placeholder="scan bracelet"
            value={tagUid}
            onChange={(e) => setTagUid(e.target.value)}
            onKeyPress={(e) => e.key === "Enter" && handleScan()}
            autoFocus
          />
          <button onClick={handleScan}>START PHOTO SESSION</button>
        </div>
      )}

      {status === "ready" && (
        <div className="camera-section">
          <h2>Welcome {attendeeInfo?.customer_name || "Guest"}!</h2>
          <p>Event: {attendeeInfo?.event_name}</p>
          <Webcam
            audio={false}
            ref={webcamRef}
            screenshotFormat="image/jpeg"
            width={800}
            height={600}
            videoConstraints={{ facingMode: "user" }}
          />
          <br></br>
          <button className="big-btn" onClick={capture}>
            📸 TAKE PHOTO
          </button>
        </div>
      )}

      {status === "preview" && (
        <div className="preview-section">
          <h2>Perfect! 😊</h2>
          <img src={capturedImage} alt="Your photo" className="preview-img" />
          <div className="buttons">
            <button onClick={() => setStatus("ready")}>Retake</button>
            <button className="confirm" onClick={uploadPhoto}>
              ✓ Save & Share
            </button>
          </div>
        </div>
      )}

      {status === "done" && (
        <div className="success-section">
          <h2>Photo Saved! 🎉</h2>
          <p>Scan this QR code to see your photo!</p>
          <div ref={qrRef} className="qr-code"></div>
          <p>
            Or visit directly our website to see the full gallery
          </p>
          <button
            onClick={() => {
              setTagUid("");
              setStatus("scan");
              setCapturedImage(null);
            }}
          >
            Take Another Photo
          </button>
        </div>
      )}
    </div>
  );
}

export default PhotoboothStation;
