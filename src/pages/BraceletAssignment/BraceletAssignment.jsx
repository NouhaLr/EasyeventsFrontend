import React, { useEffect, useState } from "react";
import axios from "axios";
import { jwtDecode } from "jwt-decode";
import "./BraceletAssignment.css";

function BraceletAssignment() {
  const [receiptNumber, setReceiptNumber] = useState("");
  const [tagUid, setTagUid] = useState("");
  const [reservationData, setReservationData] = useState(null);
  const [showReservationDetails, setShowReservationDetails] = useState(false);
  const [assignedBracelets, setAssignedBracelets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [role, setRole] = useState(null);

  // NEW: Recharge functionality states
  const [showRechargeInterface, setShowRechargeInterface] = useState(false);
  const [rechargeAmount, setRechargeAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [paymentReference, setPaymentReference] = useState("");
  const [staffNotes, setStaffNotes] = useState("");
  const [walletInfo, setWalletInfo] = useState(null);

  // NEW: Purchase Simulation states
  const [events, setEvents] = useState([]);
  const [eventId, setEventId] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");

  const token = localStorage.getItem("access_token");

  useEffect(() => {
    if (token) {
      try {
        const decoded = jwtDecode(token);
        setRole(decoded.role || null);
        console.log("Token decoded successfully:", {
          role: decoded.role,
          email: decoded.email,
        });
      } catch (err) {
        console.error("Failed to decode token", err);
        console.log("Token value:", token);
        localStorage.removeItem("access_token");
        setRole(null);
      }
    } else {
      console.log("No token found in localStorage");
    }
  }, [token]);

  useEffect(() => {
    if (role === "admin") {
      loadAssignedBracelets();
    }
  }, [role]);

  // NEW: Load events for purchase simulation
  useEffect(() => {
    (async () => {
      try {
        const res = await axios.get("http://localhost:8000/events/list/");
        setEvents(res.data || []);
      } catch (e) {
        console.error("Failed to fetch events", e);
      }
    })();
  }, []);

  const loadAssignedBracelets = async () => {
    try {
      const res = await axios.get("http://localhost:8000/rfid/list/", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setAssignedBracelets(res.data || []);
    } catch (e) {
      console.error("Failed to load assigned bracelets", e);
      setAssignedBracelets([]);
    }
  };

  const lookupReservation = async () => {
    setLoading(true);
    setMessage("");
    setReservationData(null);
    setShowReservationDetails(false);

    if (!receiptNumber) {
      setMessage("Enter receipt number to lookup reservation.");
      setLoading(false);
      return;
    }

    if (!validateToken()) {
      setLoading(false);
      return;
    }

    try {
      const res = await axios.get(
        `http://localhost:8000/events/reservations/receipt/${receiptNumber}/`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );
      setReservationData(res.data);
      setShowReservationDetails(true);
      setMessage("Reservation found successfully!");
    } catch (e) {
      console.error("Full error:", e);
      if (e.response?.status === 401) {
        setMessage("❌ Authentication failed. Please log in again.");
        localStorage.removeItem("access_token");
        window.location.reload();
      } else if (e.response?.status === 403) {
        setMessage("❌ Access denied. Admin privileges required.");
      } else if (e.response?.status === 404) {
        setMessage("❌ Reservation not found for this receipt number.");
      } else {
        setMessage(
          `❌ Error: ${
            e.response?.data?.detail || e.message || "Unknown error"
          }`
        );
      }
      setReservationData(null);
      setShowReservationDetails(false);
    } finally {
      setLoading(false);
    }
  };

  const assignBracelet = async () => {
    setLoading(true);
    setMessage("");
    if (!receiptNumber || !tagUid) {
      setMessage("Enter receipt number and tag UID.");
      setLoading(false);
      return;
    }
    try {
      const res = await axios.post(
        "http://localhost:8000/rfid/assign/",
        { receipt_number: receiptNumber, tag_uid: tagUid },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setMessage(
        `✅ Bracelet assigned successfully! Tag: ${res.data.tag_uid} -> Receipt: ${receiptNumber}`
      );

      // Refresh reservation details and list
      if (reservationData) {
        lookupReservation(); // Will now show updated count
      }
      loadAssignedBracelets();
      setTagUid(""); // Clear tag field for next scan
    } catch (e) {
      console.error(e);
      setMessage(
        `❌ Assignment failed: ${e.response?.data?.detail || "Unknown error"}`
      );
    } finally {
      setLoading(false);
    }
  };

  // NEW: Recharge functionality (unchanged)
  const scanBraceletForRecharge = async () => {
    if (!tagUid) {
      setMessage("Please scan or enter bracelet tag UID.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const res = await axios.get(
        `http://localhost:8000/wallet/bracelet-info/${tagUid}/`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setWalletInfo(res.data);
      setShowRechargeInterface(true);
      setMessage("✅ Bracelet found! Ready for recharge.");
    } catch (e) {
      console.error("Error fetching bracelet info:", e);
      setMessage(
        `❌ Error: ${
          e.response?.data?.detail || "Bracelet not found or inactive"
        }`
      );
    } finally {
      setLoading(false);
    }
  };

  const processRecharge = async () => {
    if (
      !tagUid ||
      !rechargeAmount ||
      isNaN(rechargeAmount) ||
      rechargeAmount <= 0
    ) {
      setMessage("Please enter a valid recharge amount.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const res = await axios.post(
        "http://localhost:8000/wallet/on-site-recharge/",
        {
          bracelet_tag: tagUid,
          amount: rechargeAmount,
          payment_method: paymentMethod,
          payment_reference: paymentReference,
          staff_notes: staffNotes,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setMessage(
        `✅ Wallet recharged successfully! New balance: ${res.data.new_balance} DT`
      );

      setRechargeAmount("");
      setPaymentReference("");
      setStaffNotes("");
      setShowRechargeInterface(false);
      setWalletInfo(null);

      scanBraceletForRecharge();
    } catch (e) {
      console.error("Recharge error:", e);
      setMessage(
        `❌ Recharge failed: ${e.response?.data?.detail || "Unknown error"}`
      );
    } finally {
      setLoading(false);
    }
  };

  // NEW: Purchase simulation function
  const simulateScan = async () => {
    setLoading(true);
    setMessage("");
    if (!tagUid || !eventId || !amount) {
      setMessage("Enter tag UID, choose event and amount.");
      setLoading(false);
      return;
    }
    try {
      const res = await axios.post(
        "http://localhost:8000/rfid/simulate-scan/",
        { tag_uid: tagUid, event_id: eventId, amount, description },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setMessage(
        `✅ Purchase successful! ${res.data.detail}\n💰 New balance: ${res.data.new_balance} DT\n🎫 Event: ${res.data.event}\n💳 Amount: ${res.data.amount} DT`
      );
      setAmount("");
      setDescription("");
    } catch (e) {
      console.error(e);
      setMessage(
        `❌ Purchase failed: ${e.response?.data?.detail || "Unknown error"}`
      );
    } finally {
      setLoading(false);
    }
  };

  const validateToken = () => {
    const token = localStorage.getItem("access_token");
    if (!token) {
      setMessage("❌ No token found. Please log in again.");
      return false;
    }

    try {
      const decoded = jwtDecode(token);
      const now = Date.now() / 1000;
      if (decoded.exp < now) {
        setMessage("❌ Token expired. Please log in again.");
        localStorage.removeItem("access_token");
        return false;
      }
      return true;
    } catch (error) {
      setMessage("❌ Invalid token. Please log in again.");
      localStorage.removeItem("access_token");
      return false;
    }
  };

  if (role !== "admin") {
    return (
      <div className="bracelet-assignment">
        <div className="access-denied">
          <h2>🚫 Access Denied</h2>
          <p>You need admin privileges to access bracelet assignment.</p>
        </div>
      </div>
    );
  }

  // Calculate how many bracelets are assigned for current reservation
  const assignedCountForCurrent =
    reservationData && showReservationDetails
      ? assignedBracelets.filter(
          (b) => b.receipt_number === reservationData.receipt_number
        ).length
      : 0;

  const totalQuantity = reservationData?.quantity || 0;

  return (
    <div className="bracelet-assignment">
      <h2>🎫 RFID Bracelet Assignment & Wallet Management</h2>
      <p className="subtitle">
        Assign bracelets and manage attendee wallets during events
      </p>

      <div className="assignment-grid">
        {/* Bracelet Assignment Card */}
        <div className="assignment-card">
          <h3>
            <span className="icon">🔗</span>
            Assign Bracelet
          </h3>

          <div className="form-group">
            <label>Receipt Number</label>
            <div className="form-row">
              <input
                type="text"
                placeholder="RECEIPT-5-0001"
                value={receiptNumber}
                onChange={(e) => setReceiptNumber(e.target.value)}
              />
              <button
                className="btn btn-warning"
                onClick={lookupReservation}
                disabled={loading}
              >
                {loading ? "..." : "🔍 Lookup"}
              </button>
            </div>
          </div>

          {showReservationDetails && reservationData && (
            <div className="reservation-details">
              <h4>
                <span className="icon">📋</span>
                Reservation Details
              </h4>
              <div className="reservation-info">
                <div className="info-item">
                  <strong>Customer</strong>
                  <span>{reservationData.full_name}</span>
                </div>
                <div className="info-item">
                  <strong>Email</strong>
                  <span>{reservationData.user_email}</span>
                </div>
                <div className="info-item">
                  <strong>Event</strong>
                  <span>{reservationData.event_name}</span>
                </div>
                <div className="info-item">
                  <strong>Ticket Type</strong>
                  <span>{reservationData.ticket_type.toUpperCase()}</span>
                </div>
                <div className="info-item">
                  <strong>Quantity</strong>
                  <span>{reservationData.quantity}</span>
                </div>
                <div className="info-item">
                  <strong>Total Price</strong>
                  <span>{reservationData.total_price} DT</span>
                </div>
                <div className="info-item">
                  <strong>Wallet Balance</strong>
                  <span>{reservationData.wallet_balance} DT</span>
                </div>
              </div>

              {/* UPDATED: Show assigned count instead of "Not Assigned" */}
              <div className="bracelet-status not-assigned">
                <div
                  className={`status-indicator ${
                    assignedCountForCurrent === totalQuantity
                      ? "assigned"
                      : assignedCountForCurrent > 0
                      ? "partial"
                      : "not-assigned"
                  }`}
                ></div>
                <span>
                  Bracelets: {assignedCountForCurrent} / {totalQuantity} Assigned
                </span>
              </div>
            </div>
          )}

          <div className="form-group">
            <label>RFID Tag UID</label>
            <input
              type="text"
              placeholder="Enter or scan RFID tag"
              value={tagUid}
              onChange={(e) => setTagUid(e.target.value)}
              style={{
                backgroundColor: "#f8f9fa",
                cursor: "text",
              }}
            />
          </div>

          <button
            className="btn btn-success"
            onClick={assignBracelet}
            disabled={loading || !receiptNumber || !tagUid}
          >
            {loading ? "..." : "🔗 Assign Bracelet"}
          </button>
        </div>

        {/* Wallet Recharge Card - unchanged */}
        <div className="assignment-card">
          <h3>
            <span className="icon">💰</span>
            Wallet Recharge Station
          </h3>
          <p style={{ fontSize: "14px", color: "#666", marginBottom: "16px" }}>
            Scan bracelet to recharge attendee wallet
          </p>

          <div className="form-group">
            <label>Scan Bracelet for Recharge</label>
            <div className="form-row">
              <input
                type="text"
                placeholder="Enter or scan bracelet tag"
                value={tagUid}
                onChange={(e) => setTagUid(e.target.value)}
                style={{
                  backgroundColor: "#f8f9fa",
                  cursor: "text",
                }}
              />
              <button
                className="btn btn-info"
                onClick={scanBraceletForRecharge}
                disabled={loading || !tagUid}
              >
                {loading ? "..." : "🔍 Scan"}
              </button>
            </div>
          </div>

          {showRechargeInterface && walletInfo && (
            <div className="recharge-interface">
              <div className="wallet-info">
                <h4>👤 {walletInfo.user_info.name}</h4>
                <p>
                  <strong>Event:</strong> {walletInfo.user_info.event}
                </p>
                <p>
                  <strong>Current Balance:</strong>{" "}
                  {walletInfo.wallet_info.current_balance} DT
                </p>

                <div className="recharge-form">
                  <div className="form-group">
                    <label>Recharge Amount (DT)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      placeholder="Enter amount"
                      value={rechargeAmount}
                      onChange={(e) => setRechargeAmount(e.target.value)}
                    />
                  </div>

                  <div className="form-group">
                    <label>Payment Method</label>
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                    >
                      <option value="cash">💵 Cash</option>
                      <option value="card">💳 Credit Card</option>
                      <option value="mobile">📱 Mobile Payment</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Payment Reference (Optional)</label>
                    <input
                      type="text"
                      placeholder="Transaction ID, receipt number, etc."
                      value={paymentReference}
                      onChange={(e) => setPaymentReference(e.target.value)}
                    />
                  </div>

                  <div className="form-group">
                    <label>Staff Notes (Optional)</label>
                    <textarea
                      placeholder="Any notes about this transaction..."
                      value={staffNotes}
                      onChange={(e) => setStaffNotes(e.target.value)}
                      rows="2"
                    />
                  </div>

                  <button
                    className="btn btn-success"
                    onClick={processRecharge}
                    disabled={loading || !rechargeAmount || rechargeAmount <= 0}
                    style={{ width: "100%", marginTop: "10px" }}
                  >
                    {loading ? "Processing..." : "💰 Process Recharge"}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Purchase Simulation Card - unchanged */}
        <div className="assignment-card">
          <h3>
            <span className="icon">💳</span>
            Purchase Simulation
          </h3>
          <p style={{ fontSize: "14px", color: "#666", marginBottom: "16px" }}>
            Simulate purchases using assigned bracelets
          </p>

          <div className="form-group">
            <label>RFID Tag UID</label>
            <input
              type="text"
              placeholder="Enter assigned tag UID"
              value={tagUid}
              onChange={(e) => setTagUid(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label>Event</label>
            <select
              value={eventId}
              onChange={(e) => setEventId(e.target.value)}
            >
              <option value="">Select event</option>
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Amount (DT)</label>
              <input
                type="number"
                step="0.01"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label>Description</label>
              <input
                type="text"
                placeholder="Item description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
          </div>

          <button
            className="btn btn-primary"
            onClick={simulateScan}
            disabled={loading || !tagUid || !eventId || !amount}
            style={{ width: "100%" }}
          >
            {loading ? "..." : "💳 Process Purchase"}
          </button>
        </div>

        {/* Assigned Bracelets List - now shows correct total */}
        <div className="assignment-card">
          <h3>
            <span className="icon">📊</span>
            Assigned Bracelets ({assignedBracelets.length})
          </h3>

          <div className="bracelet-list">
            {assignedBracelets.length === 0 ? (
              <div className="empty-state">
                <p>No bracelets assigned yet.</p>
              </div>
            ) : (
              assignedBracelets.map((bracelet) => (
                <div key={bracelet.id} className="bracelet-item">
                  <div className="bracelet-info">
                    <strong>Tag: {bracelet.tag_uid}</strong>
                    <span>Receipt: {bracelet.receipt_number}</span>
                    <span>Customer: {bracelet.customer_name}</span>
                    <span>Event: {bracelet.event_name}</span>
                    <span>Type: {bracelet.ticket_type.toUpperCase()}</span>
                  </div>
                  <div className="bracelet-actions">
                    <span
                      className={`status-indicator ${
                        bracelet.active ? "assigned" : "not-assigned"
                      }`}
                    ></span>
                    <span>{bracelet.active ? "Active" : "Inactive"}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {message && (
        <div
          className={`message ${
            message.includes("✅")
              ? "success"
              : message.includes("❌")
              ? "error"
              : "info"
          }`}
        >
          {message.split("\n").map((line, index) => (
            <div key={index}>{line}</div>
          ))}
        </div>
      )}

      {loading && <div className="loading">Processing request...</div>}
    </div>
  );
}

export default BraceletAssignment;