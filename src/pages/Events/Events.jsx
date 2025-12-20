import React, { useEffect, useState } from "react";
import "./Events.css";
import axios from "axios";
import PaymentPage from "../../components/Payment/PaymentPage";

function Events({ showTicketForm, expandEvent, user }) {
  const [events, setEvents] = useState([]);

  const [receiptData, setReceiptData] = useState({});
  const [showReservePopup, setShowReservePopup] = useState(false);
  const [selectedEventForReservation, setSelectedEventForReservation] =
    useState(null);
  const [fullName, setFullName] = useState("");
  const [ticketType, setTicketType] = useState("normal");
  const [address, setAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("card");
  const [quantity, setQuantity] = useState(1);

  // Wallet pre-charge option
  const [walletAmount, setWalletAmount] = useState("");

  const [popupMessage, setPopupMessage] = useState("");
  const [showPopup, setShowPopup] = useState(false);
  const [showPaymentPage, setShowPaymentPage] = useState(false);
  const [paymentData, setPaymentData] = useState(null);

  // Local-date-safe string like YYYY-MM-DD for min attribute on date inputs
  const todayStr = (() => {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  })();

  const showAlert = (message) => {
    setPopupMessage(message);
    setShowPopup(true);
  };

  const fetchEvents = async () => {
    try {
      const res = await axios.get("http://localhost:8000/events/list/");
      setEvents(res.data);

      const token = localStorage.getItem("access_token");
      if (token) {
        const reservationRequests = res.data.map((event) =>
          axios
            .get(`http://localhost:8000/events/reservations/${event.id}/`, {
              headers: { Authorization: `Bearer ${token}` },
            })
            .then((response) => ({
              eventId: event.id,
              data: response.data,
            }))
            .catch(() => ({
              eventId: event.id,
              data: null,
            }))
        );

        const reservations = await Promise.all(reservationRequests);
        const newReceiptData = {};
        reservations.forEach((res) => {
          newReceiptData[res.eventId] = res.data?.receipt_number
            ? res.data
            : null;
        });
        setReceiptData(newReceiptData);
      }
    } catch (error) {
      console.error("Failed to fetch events:", error);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

 
  const handleReservationSubmit = () => {
    // Calculate total price (bracelet + optional wallet)
    const braceletPrice =
      ticketType === "vip"
        ? quantity * selectedEventForReservation.vip_ticket_price
        : quantity * selectedEventForReservation.normal_ticket_price;

    const walletCost = walletAmount ? parseFloat(walletAmount) : 0;
    const totalPrice = braceletPrice + walletCost;

    // Set payment data and show payment page
    setPaymentData({
      event: selectedEventForReservation,
      ticketType,
      quantity,
      totalPrice,
      fullName,
      address: ticketType === "vip" ? address : "",
      includeBracelet: true, // Always true since bracelet IS the ticket
      braceletPrice: braceletPrice,
      walletAmount: walletCost,
    });
    setShowPaymentPage(true);
    setShowReservePopup(false);
  };

  const handlePaymentSuccess = async (paymentResult) => {
    const token = localStorage.getItem("access_token");

    try {
      // First, create the reservation
      const res = await axios.post(
        `http://localhost:8000/events/reservations/`,
        {
          event: paymentData.event.id,
          full_name: paymentData.fullName,
          ticket_type: paymentData.ticketType,
          address: paymentData.address,
          quantity: paymentData.quantity,
          payment_method: "card",
          payment_reference: paymentResult.transactionId,
          include_bracelet: paymentData.includeBracelet,
          bracelet_price: paymentData.braceletPrice,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      // If wallet amount was specified, charge the wallet
      if (paymentData.walletAmount > 0) {
        try {
          await axios.post(
            "http://localhost:8000/wallet/recharge/",
            {
              amount: paymentData.walletAmount,
              payment_method: "card",
              payment_reference: paymentResult.transactionId,
            },
            { headers: { Authorization: `Bearer ${token}` } }
          );
        } catch (walletError) {
          console.error("Wallet charging failed:", walletError);
          // Continue with reservation even if wallet charging fails
        }
      }

      let successMessage = `Payment successful!\nReservation confirmed!\nReceipt #: ${res.data.receipt_number}\nTransaction ID: ${paymentResult.transactionId}`;

      successMessage += `\n\n🔗 RFID Bracelet: ${paymentData.braceletPrice} DT`;
      if (paymentData.walletAmount > 0) {
        successMessage += `\n💳 Wallet Pre-charged: ${paymentData.walletAmount} DT`;
      }
      successMessage += `\n\n📱 Bring your receipt number to the event to receive your bracelet!`;

      showAlert(successMessage);
      setReceiptData((prev) => ({
        ...prev,
        [paymentData.event.id]: {
          ...res.data,
          include_bracelet: paymentData.includeBracelet,
          bracelet_price: paymentData.braceletPrice,
          wallet_amount: paymentData.walletAmount,
        },
      }));
      setShowPaymentPage(false);
      setPaymentData(null);
    } catch (err) {
      showAlert(
        err.response?.data?.detail || "Reservation failed after payment."
      );
      setShowPaymentPage(false);
    }
  };

  const handlePaymentCancel = () => {
    setShowPaymentPage(false);
    setPaymentData(null);
    setShowReservePopup(true);
  };

  return (
    <section id="events" className="events-section">
      <h2>Upcoming Events</h2>

      <div className="event-grid">
        {events.map((event, idx) => (
          <div
            key={idx}
            className="event-card"
            onClick={(e) => expandEvent(e.currentTarget, e)}
          >
            <div className="event-content">
              <div className="event-header">
                <img src={event.image || "/default-event.jpg"} alt="Event" />
                <div className="event-info">
                  <h3>{event.name}</h3>
                  <p>{new Date(event.date).toLocaleString()}</p>
                  <p>{event.place}</p>
                </div>
              </div>
              <div className="event-details">
                <h4>Ticket Prices</h4>
                <p>Normal: {event.normal_ticket_price} DT</p>
                <p>VIP: {event.vip_ticket_price} DT</p>
                <p>Description: {event.description}</p>
                <p>Plan: {event.plan}</p>
                <p>Max_attendees: {event.max_attendees}</p>
                {receiptData[event.id] ? (
                  <button
                    className="ticket-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      const res = receiptData[event.id];

                      const normalPrice = event.normal_ticket_price;
                      const vipPrice = event.vip_ticket_price;

                      // If you stored quantity and ticket_type in receiptData:
                      const totalPrice =
                        res.ticket_type === "vip"
                          ? res.quantity * vipPrice
                          : res.quantity * normalPrice;

                      // Calculate total price (bracelet + wallet)
                      const braceletPrice = totalPrice; // The ticket price IS the bracelet price
                      const walletCost = res.wallet_amount || 0;
                      const finalTotalPrice = braceletPrice + walletCost;

                      let receiptMessage =
                        `Receipt Number: ${res.receipt_number}\n` +
                        `Name: ${res.full_name}\n` +
                        `Bracelet Type: ${res.ticket_type}\n` +
                        `Quantity: ${res.quantity}\n` +
                        `Bracelet Price: ${braceletPrice} DT\n`;

                      if (walletCost > 0) {
                        receiptMessage += `\n💳 Wallet Pre-charge: +${walletCost} DT`;
                      }
                      receiptMessage += `\n📱 Bring receipt number to event for bracelet assignment`;

                      receiptMessage +=
                        `\nTotal Price: ${finalTotalPrice} DT\n` +
                        (res.ticket_type === "vip"
                          ? `\nDelivery Address: ${res.address}`
                          : "");

                      showAlert(receiptMessage);
                    }}
                  >
                    Check Your Receipt
                  </button>
                ) : (
                  <button
                    className="ticket-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedEventForReservation(event);
                      setShowReservePopup(true);
                    }}
                  >
                    Get Your RFID Bracelet
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
      {/* Reserve Bracelet Popup */}
      {showReservePopup && (
        <div className="popup-overlay">
          <div className="popup-form">
            <h3>Get RFID Bracelet for {selectedEventForReservation.name}</h3>
            <input
              type="text"
              placeholder="Full Name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />

            <label>
              <input
                type="radio"
                value="normal"
                checked={ticketType === "normal"}
                onChange={() => setTicketType("normal")}
              />{" "}
              Normal Bracelet ({selectedEventForReservation.normal_ticket_price}{" "}
              DT)
            </label>
            <label>
              <input
                type="radio"
                value="vip"
                checked={ticketType === "vip"}
                onChange={() => setTicketType("vip")}
              />{" "}
              VIP Bracelet ({selectedEventForReservation.vip_ticket_price} DT)
            </label>

            {ticketType === "vip" && (
              <input
                type="text"
                placeholder="Delivery Address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            )}

            <input
              type="number"
              min="1"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              placeholder="Quantity"
            />

            {/* Wallet Pre-charge Options */}
            <div
              style={{
                border: "1px solid #ddd",
                borderRadius: "8px",
                padding: "15px",
                margin: "15px 0",
                backgroundColor: "#f8f9fa",
              }}
            >
              <h4 style={{ margin: "0 0 15px 0", color: "#495057" }}>
                💳 Wallet Pre-charge (Optional)
              </h4>
              <p
                style={{
                  fontSize: "14px",
                  color: "#666",
                  marginBottom: "15px",
                }}
              >
                Your bracelet includes RFID functionality. You can pre-charge
                your wallet for event purchases:
              </p>

              <div>
                <label
                  style={{
                    display: "block",
                    marginBottom: "8px",
                    fontWeight: "bold",
                  }}
                >
                  💳 Pre-charge amount (DT):
                </label>
                <input
                  type="number"
                  min="0"
                  step="5"
                  placeholder="Wallet amount (DT)"
                  value={walletAmount}
                  onChange={(e) => setWalletAmount(e.target.value)}
                  style={{
                    padding: "8px 12px",
                    border: "1px solid #ddd",
                    borderRadius: "4px",
                    width: "200px",
                  }}
                />
                <p
                  style={{
                    fontSize: "12px",
                    color: "#666",
                    margin: "5px 0 0 0",
                  }}
                >
                  💡 This money will be available on your bracelet for food,
                  drinks, and merchandise
                </p>
              </div>
            </div>

            <p>
              <strong>Total Price:</strong>{" "}
              {(() => {
                const braceletPrice =
                  ticketType === "vip"
                    ? quantity * selectedEventForReservation.vip_ticket_price
                    : quantity *
                      selectedEventForReservation.normal_ticket_price;

                const walletCost = walletAmount ? parseFloat(walletAmount) : 0;

                return braceletPrice + walletCost;
              })()}{" "}
              DT
              {walletAmount && (
                <span
                  style={{
                    fontSize: "12px",
                    color: "#666",
                    display: "block",
                    marginTop: "5px",
                  }}
                >
                  (Bracelet:{" "}
                  {ticketType === "vip"
                    ? quantity * selectedEventForReservation.vip_ticket_price
                    : quantity *
                      selectedEventForReservation.normal_ticket_price}{" "}
                  DT
                  {walletAmount && ` + Wallet: ${walletAmount} DT`})
                </span>
              )}
            </p>

            <div
              style={{
                marginBottom: "15px",
                padding: "10px",
                backgroundColor: "#f8f9fa",
                borderRadius: "8px",
                border: "1px solid #dee2e6",
              }}
            >
              <strong>Payment Method:</strong> Card Payment
              <p
                style={{
                  margin: "5px 0 0 0",
                  fontSize: "14px",
                  color: "#6c757d",
                }}
              ></p>
            </div>

            <div className="popup-buttons">
              <button onClick={handleReservationSubmit}>Pay</button>
              <button onClick={() => setShowReservePopup(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
      {showPopup && (
        <div className="popup-overlay">
          <div className="popup-form">
            <p>{popupMessage}</p>
            <div className="popup-buttons">
              <button onClick={() => setShowPopup(false)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {showPaymentPage && paymentData && (
        <PaymentPage
          event={paymentData.event}
          ticketType={paymentData.ticketType}
          quantity={paymentData.quantity}
          totalPrice={paymentData.totalPrice}
          fullName={paymentData.fullName}
          onPaymentSuccess={handlePaymentSuccess}
          onPaymentCancel={handlePaymentCancel}
        />
      )}
    </section>
  );
}

export default Events;
