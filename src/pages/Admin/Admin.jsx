import React, { useEffect, useState } from "react";
import axios from "axios";
import { jwtDecode } from "jwt-decode";
import PhotoboothStation from "../PhotoboothStation/PhotoboothStation"; //

function Admin() {
  const [message, setMessage] = useState("");
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(false);

  // Statistics states
  const [showStatistics, setShowStatistics] = useState(false);
  const [statistics, setStatistics] = useState(null);
  const [selectedEventStats, setSelectedEventStats] = useState(null);
  const [loadingStats, setLoadingStats] = useState(false);

  // Event management states
  const [showEventManagement, setShowEventManagement] = useState(false);
  const [events, setEvents] = useState([]);
  const [loadingEvents, setLoadingEvents] = useState(false);
  const [showAddPopup, setShowAddPopup] = useState(false);
  // Local-date-safe string like YYYY-MM-DD for min attribute on date inputs
  const todayStr = (() => {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  })();

  // ← NEW STATE FOR PHOTOBOOTH
  const [showPhotoboothStation, setShowPhotoboothStation] = useState(false);

  const showAlert = (message) => {
    setPopupMessage(message);
    setShowPopup(true);
  };
  const [popupMessage, setPopupMessage] = useState("");
  const [showPopup, setShowPopup] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [showEventDetails, setShowEventDetails] = useState(false);
  const [showEditPopup, setShowEditPopup] = useState(false);
  const [showDeletePopup, setShowDeletePopup] = useState(false);
  const [confirmDeleteName, setConfirmDeleteName] = useState("");
  const [newEvent, setNewEvent] = useState({
      name: "",
      event_date: "",
      event_time: "",
      place: "",
      description: "",
      plan: "",
      normal_ticket_price: "",
      vip_ticket_price: "",
      image: null,
    });
  const [editEventData, setEditEventData] = useState({
    name: "",
    date: "",
    place: "",
    description: "",
    plan: "",
    normal_ticket_price: "",
    vip_ticket_price: "",
    max_attendees: "",
    image: null,
  });

  const token = localStorage.getItem("access_token");

  // Decode token to extract role
  useEffect(() => {
    if (token) {
      try {
        const decoded = jwtDecode(token);
        setRole(decoded.role || null);
      } catch (err) {
        console.error("Failed to decode token", err);
      }
    }
  }, [token]);

  // Statistics functions
  const fetchStatistics = async () => {
    setLoadingStats(true);
    try {
      const res = await axios.get(
        "http://localhost:8000/events/admin/statistics/",
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      setStatistics(res.data);
    } catch (error) {
      console.error("Error fetching statistics:", error);
      setMessage("Failed to load statistics.");
    } finally {
      setLoadingStats(false);
    }
  };

  const fetchEventStatistics = async (eventId) => {
    setLoadingStats(true);
    try {
      const res = await axios.get(
        `http://localhost:8000/events/admin/statistics/${eventId}/`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      setSelectedEventStats(res.data);
    } catch (error) {
      console.error("Error fetching event statistics:", error);
      setMessage("Failed to load event statistics.");
    } finally {
      setLoadingStats(false);
    }
  };

  // Event management functions
  const fetchEvents = async () => {
    setLoadingEvents(true);
    try {
      const res = await axios.get("http://localhost:8000/events/list/", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setEvents(res.data);
    } catch (error) {
      console.error("Error fetching events:", error);
      setMessage("Failed to load events.");
    } finally {
      setLoadingEvents(false);
    }
  };

const handleAddEvent = async () => {
    try {
      const token = localStorage.getItem("access_token");
      const formData = new FormData();
      formData.append("name", newEvent.name);
      formData.append("event_date", newEvent.event_date);
      formData.append("event_time", newEvent.event_time);
      formData.append("place", newEvent.place);
      formData.append("max_attendees", newEvent.max_attendees);
      formData.append("description", newEvent.description);
      formData.append("plan", newEvent.plan);
      formData.append("normal_ticket_price", newEvent.normal_ticket_price);
      formData.append("vip_ticket_price", newEvent.vip_ticket_price);
      if (newEvent.image) {
        formData.append("image", newEvent.image);
      }

      const res = await axios.post(
        "http://localhost:8000/events/create/",
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "multipart/form-data",
          },
        }
      );

      if (res.status === 201 || res.status === 200) {
        showAlert("Event added successfully!");
        setShowAddPopup(false);
        setNewEvent({
          name: "",
          event_date: "",
          event_time: "",
          place: "",
          description: "",
          plan: "",
          normal_ticket_price: "",
          vip_ticket_price: "",
          max_attendees: "",
          image: null,
        });
        fetchEvents();
      }
    } catch (error) {
      console.error("Error adding event:", error);
      showAlert("Unauthorized or invalid data.");
    }
  };

  const deleteEvent = async (eventId) => {
    setLoadingEvents(true);
    try {
      await axios.delete(`http://localhost:8000/events/delete/${eventId}/`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setMessage("Event deleted successfully!");
      setShowDeletePopup(false);
      setConfirmDeleteName("");
      fetchEvents(); // Refresh the list
    } catch (error) {
      console.error("Error deleting event:", error);
      setMessage("Failed to delete event.");
    } finally {
      setLoadingEvents(false);
    }
  };

  const handleDeleteConfirm = () => {
    if (confirmDeleteName === selectedEvent.name) {
      deleteEvent(selectedEvent.id);
    } else {
      setMessage("Event name does not match!");
    }
  };

  const viewEventDetails = (event) => {
    setSelectedEvent(event);
    setShowEventDetails(true);
  };

  const editEvent = (event) => {
    setSelectedEvent(event);
    setEditEventData({
      name: event.name,
      date: event.date,
      place: event.place,
      description: event.description || "",
      plan: event.plan || "",
      normal_ticket_price: event.normal_ticket_price,
      vip_ticket_price: event.vip_ticket_price,
      max_attendees: event.max_attendees,
      image: null,
    });
    setShowEditPopup(true);
  };

  const handleUpdateEvent = async () => {
    setLoadingEvents(true);
    try {
      const formData = new FormData();
      formData.append("name", editEventData.name);
      formData.append("date", editEventData.date);
      formData.append("place", editEventData.place);
      formData.append("description", editEventData.description);
      formData.append("plan", editEventData.plan);
      formData.append("normal_ticket_price", editEventData.normal_ticket_price);
      formData.append("vip_ticket_price", editEventData.vip_ticket_price);
      formData.append("max_attendees", editEventData.max_attendees);

      if (editEventData.image) {
        formData.append("image", editEventData.image);
      }

      await axios.put(
        `http://localhost:8000/events/update/${selectedEvent.id}/`,
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "multipart/form-data",
          },
        }
      );

      setMessage("Event updated successfully!");
      setShowEditPopup(false);
      fetchEvents(); // Refresh the list
    } catch (error) {
      console.error("Error updating event:", error);
      setMessage("Failed to update event.");
    } finally {
      setLoadingEvents(false);
    }
  };

  const showDeleteConfirmation = (event) => {
    setSelectedEvent(event);
    setConfirmDeleteName("");
    setShowDeletePopup(true);
  };

  return (
    <div style={{ maxWidth: 800, margin: "80px auto", padding: 20 }}>
      {/* Admin Controls */}
      <div
        style={{
          marginBottom: 30,
          display: "flex",
          gap: "12px",
          flexWrap: "wrap",
        }}
      >

        
        {role === "admin" && (
          <button
            onClick={() => {
              setShowEventManagement(!showEventManagement);
              if (!showEventManagement) {
                fetchEvents();
              }
            }}
            style={{
              padding: "12px 24px",
              fontSize: "16px",
              backgroundColor: showEventManagement ? "#dc3545" : "#17a2b8",
              color: "white",
              border: "none",
              borderRadius: "8px",
              cursor: "pointer",
              fontWeight: "bold",
            }}
          >
            {showEventManagement ? "Hide Event Management" : "Manage Events"}
          </button>
        )}

        {role === "admin" && (
          <button
            onClick={() => {
              setShowStatistics(!showStatistics);
              if (!showStatistics) {
                fetchStatistics();
              }
            }}
            style={{
              padding: "12px 24px",
              fontSize: "16px",
              backgroundColor: showStatistics ? "#dc3545" : "#28a745",
              color: "white",
              border: "none",
              borderRadius: "8px",
              cursor: "pointer",
              fontWeight: "bold",
            }}
          >
            {showStatistics ? "Hide Statistics" : "View Statistics"}
          </button>
        )}

        {role === "admin" && (
          <button
            onClick={() => (window.location.href = "/BraceletAssignment")}
            style={{
              padding: "12px 24px",
              fontSize: "16px",
              backgroundColor: "#007bff",
              color: "white",
              border: "none",
              borderRadius: "8px",
              cursor: "pointer",
              fontWeight: "bold",
            }}
          >
            RFID Simulator
          </button>
        )}
      </div>

      {/* Message Display */}
      {message && (
        <div
          style={{
            marginTop: 16,
            padding: 12,
            background: "#f5f7ff",
            border: "1px solid #dfe3ff",
            borderRadius: 8,
            marginBottom: 20,
          }}
        >
          {message}
        </div>
      )}

      {/* Event Management Section */}
      {showEventManagement && role === "admin" && (
        <div>
          
        <div style={{ textAlign: 'right', marginBottom: '10px' }}>
          <button className="add-event-btn" onClick={() => setShowAddPopup(true)}>
            + Add Event
          </button>
        </div>
      
          <h2>Event Management</h2>
          <p style={{ opacity: 0.8, marginTop: -8 }}>
            Manage all events - view, edit, and delete events.
          </p>

          {loadingEvents ? (
            <div style={{ textAlign: "center", padding: "40px" }}>
              <div style={{ fontSize: "18px", color: "#666" }}>
                Loading events...
              </div>
            </div>
          ) : (
            <div
              style={{
                border: "1px solid #ddd",
                borderRadius: 12,
                padding: 16,
                marginTop: 16,
              }}
            >
              <h3>All Events</h3>
              <div style={{ maxHeight: "500px", overflowY: "auto" }}>
                {events.length === 0 ? (
                  <div
                    style={{
                      textAlign: "center",
                      padding: "40px",
                      color: "#666",
                    }}
                  >
                    No events found
                  </div>
                ) : (
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "12px",
                    }}
                  >
                    {events.map((event) => (
                      
                      <div                    
                        key={event.id}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          padding: "16px",
                          backgroundColor: "#f8f9fa",
                          borderRadius: "8px",
                          border: "1px solid #e9ecef",
                        }}
                      >
                        
                        <div style={{ flex: 1 }}>
                          <h4 style={{ margin: "0 0 4px 0", color: "#333" }}>
                            {event.name}
                          </h4>
                          <p
                            style={{
                              margin: "0 0 4px 0",
                              color: "#666",
                              fontSize: "14px",
                            }}
                          >
                            📅 {new Date(event.date).toLocaleDateString()} at{" "}
                            {new Date(event.date).toLocaleTimeString()}
                          </p>
                          <p
                            style={{
                              margin: "0",
                              color: "#666",
                              fontSize: "14px",
                            }}
                          >
                            📍 {event.place}
                          </p>
                        </div>
                        <div
                          style={{
                            display: "flex",
                            gap: "8px",
                            alignItems: "center",
                          }}
                        >
                          <button
                            onClick={() => viewEventDetails(event)}
                            style={{
                              padding: "8px 12px",
                              backgroundColor: "#007bff",
                              color: "white",
                              border: "none",
                              borderRadius: "6px",
                              cursor: "pointer",
                              fontSize: "14px",
                              display: "flex",
                              alignItems: "center",
                              gap: "4px",
                            }}
                          >
                            👁️
                          </button>
                          <button
                            onClick={() => editEvent(event)}
                            style={{
                              padding: "8px 12px",
                              backgroundColor: "#ffc107",
                              color: "white",
                              border: "none",
                              borderRadius: "6px",
                              cursor: "pointer",
                              fontSize: "14px",
                              display: "flex",
                              alignItems: "center",
                              gap: "4px",
                            }}
                          >
                            ✏️
                          </button>
                          <button
                            onClick={() => showDeleteConfirmation(event)}
                            style={{
                              padding: "8px 12px",
                              backgroundColor: "#dc3545",
                              color: "white",
                              border: "none",
                              borderRadius: "6px",
                              cursor: "pointer",
                              fontSize: "14px",
                              display: "flex",
                              alignItems: "center",
                              gap: "4px",
                            }}
                          >
                            🗑️
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Statistics Dashboard Section */}
      {showStatistics && role === "admin" && (
        <div>
          <h2>Statistics Dashboard</h2>
          <p style={{ opacity: 0.8, marginTop: -8 }}>
            View comprehensive statistics about events, attendees, and revenue.
          </p>

          {loadingStats ? (
            <div style={{ textAlign: "center", padding: "40px" }}>
              <div style={{ fontSize: "18px", color: "#666" }}>
                Loading statistics...
              </div>
            </div>
          ) : statistics ? (
            <div>
              {/* Overview Cards */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(20px, 1fr))",
                  gap: "16px",
                  marginBottom: "24px",
                }}
              >
                <div
                  style={{
                    background:
                      "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                    color: "white",
                    padding: "20px",
                    borderRadius: "12px",
                    textAlign: "center",
                  }}
                >
                  <h3 style={{ margin: "0 0 8px 0", fontSize: "24px" }}>
                    {statistics.overview.total_events}
                  </h3>
                  <p style={{ margin: 0, opacity: 0.9 }}>Total Events</p>
                </div>

                <div
                  style={{
                    background:
                      "linear-gradient(135deg, #f093fb 0%, #f5576c 100%)",
                    color: "white",
                    padding: "20px",
                    borderRadius: "12px",
                    textAlign: "center",
                  }}
                >
                  <h3 style={{ margin: "0 0 8px 0", fontSize: "24px" }}>
                    {statistics.overview.total_users}
                  </h3>
                  <p style={{ margin: 0, opacity: 0.9 }}>Total Users</p>
                </div>

                <div
                  style={{
                    background:
                      "linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)",
                    color: "white",
                    padding: "20px",
                    borderRadius: "12px",
                    textAlign: "center",
                  }}
                >
                  <h3 style={{ margin: "0 0 8px 0", fontSize: "24px" }}>
                    {statistics.overview.total_reservations}
                  </h3>
                  <p style={{ margin: 0, opacity: 0.9 }}>Total Reservations</p>
                </div>

                <div
                  style={{
                    background:
                      "linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)",
                    color: "white",
                    padding: "20px",
                    borderRadius: "12px",
                    textAlign: "center",
                  }}
                >
                  <h3 style={{ margin: "0 0 8px 0", fontSize: "24px" }}>
                    {statistics.overview.total_revenue.toFixed(2)} DT
                  </h3>
                  <p style={{ margin: 0, opacity: 0.9 }}>Total Revenue</p>
                </div>
              </div>

              {/* Events Statistics Table */}
              <div
                style={{
                  border: "1px solid #ddd",
                  borderRadius: 12,
                  padding: 16,
                  marginBottom: 16,
                }}
              >
                <h3>Events Statistics</h3>
                <div style={{ maxHeight: "400px", overflowY: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse" }}>
                    <thead>
                      <tr style={{ backgroundColor: "#f8f9fa" }}>
                        <th
                          style={{
                            padding: "8px",
                            border: "1px solid #ddd",
                            textAlign: "left",
                          }}
                        >
                          Event Name
                        </th>
                        <th
                          style={{
                            padding: "8px",
                            border: "1px solid #ddd",
                            textAlign: "left",
                          }}
                        >
                          Date
                        </th>
                        <th
                          style={{
                            padding: "8px",
                            border: "1px solid #ddd",
                            textAlign: "left",
                          }}
                        >
                          Attendees
                        </th>
                        <th
                          style={{
                            padding: "8px",
                            border: "1px solid #ddd",
                            textAlign: "left",
                          }}
                        >
                          Max Capacity
                        </th>
                        <th
                          style={{
                            padding: "8px",
                            border: "1px solid #ddd",
                            textAlign: "left",
                          }}
                        >
                          Attendance Rate
                        </th>
                        <th
                          style={{
                            padding: "8px",
                            border: "1px solid #ddd",
                            textAlign: "left",
                          }}
                        >
                          Revenue
                        </th>
                        <th
                          style={{
                            padding: "8px",
                            border: "1px solid #ddd",
                            textAlign: "left",
                          }}
                        >
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {statistics.events.map((event) => (
                        <tr key={event.id}>
                          <td
                            style={{ padding: "8px", border: "1px solid #ddd" }}
                          >
                            {event.name}
                          </td>
                          <td
                            style={{ padding: "8px", border: "1px solid #ddd" }}
                          >
                            {new Date(event.date).toLocaleDateString()}
                          </td>
                          <td
                            style={{ padding: "8px", border: "1px solid #ddd" }}
                          >
                            {event.current_attendees}
                          </td>
                          <td
                            style={{ padding: "8px", border: "1px solid #ddd" }}
                          >
                            {event.max_attendees}
                          </td>
                          <td
                            style={{ padding: "8px", border: "1px solid #ddd" }}
                          >
                            <span
                              style={{
                                color:
                                  event.attendance_rate >= 80
                                    ? "#28a745"
                                    : event.attendance_rate >= 50
                                    ? "#ffc107"
                                    : "#dc3545",
                                fontWeight: "bold",
                              }}
                            >
                              {event.attendance_rate}%
                            </span>
                          </td>
                          <td
                            style={{
                              padding: "8px",
                              border: "1px solid #ddd",
                              fontWeight: "bold",
                            }}
                          >
                            {event.revenue.toFixed(2)} DT
                          </td>
                          <td
                            style={{ padding: "8px", border: "1px solid #ddd" }}
                          >
                            <button
                              onClick={() => fetchEventStatistics(event.id)}
                              style={{
                                padding: "4px 8px",
                                backgroundColor: "#007bff",
                                color: "white",
                                border: "none",
                                borderRadius: "4px",
                                cursor: "pointer",
                                fontSize: "12px",
                              }}
                            >
                              Details
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Top Events */}
              <div
                style={{
                  border: "1px solid #ddd",
                  borderRadius: 12,
                  padding: 16,
                  marginBottom: 16,
                }}
              >
                <h3>Top Events by Attendance</h3>
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "8px",
                  }}
                >
                  {statistics.top_events.map((event, index) => (
                    <div
                      key={index}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        padding: "8px 12px",
                        backgroundColor: "#f8f9fa",
                        borderRadius: "6px",
                      }}
                    >
                      <span style={{ fontWeight: "bold" }}>
                        #{index + 1} {event.name}
                      </span>
                      <div style={{ display: "flex", gap: "16px" }}>
                        <span>{event.total_attendees} attendees</span>
                        <span style={{ fontWeight: "bold" }}>
                          {event.revenue.toFixed(2)} DT
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Ticket Breakdown */}
              <div
                style={{
                  border: "1px solid #ddd",
                  borderRadius: 12,
                  padding: 16,
                  marginBottom: 16,
                }}
              >
                <h3>Bracelet Type Breakdown</h3>
                <div
                  style={{ display: "flex", gap: "20px", marginTop: "12px" }}
                >
                  <div style={{ textAlign: "center" }}>
                    <div
                      style={{
                        fontSize: "24px",
                        fontWeight: "bold",
                        color: "#007bff",
                      }}
                    >
                      {statistics.ticket_breakdown.normal_tickets}
                    </div>
                    <div>Normal Bracelets</div>
                  </div>
                  <div style={{ textAlign: "center" }}>
                    <div
                      style={{
                        fontSize: "24px",
                        fontWeight: "bold",
                        color: "#28a745",
                      }}
                    >
                      {statistics.ticket_breakdown.vip_tickets}
                    </div>
                    <div>VIP Bracelets</div>
                  </div>
                  <div style={{ textAlign: "center" }}>
                    <div
                      style={{
                        fontSize: "24px",
                        fontWeight: "bold",
                        color: "#6f42c1",
                      }}
                    >
                      {statistics.ticket_breakdown.total_tickets}
                    </div>
                    <div>Total Bracelets</div>
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          {/* Event Details Modal */}
          {selectedEventStats && (
            <div
              style={{
                position: "fixed",
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: "rgba(0,0,0,0.5)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                zIndex: 1000,
              }}
              onClick={() => setSelectedEventStats(null)}
            >
              <div
                style={{
                  backgroundColor: "white",
                  padding: "24px",
                  borderRadius: "12px",
                  maxWidth: "600px",
                  width: "90%",
                  maxHeight: "80vh",
                  overflowY: "auto",
                }}
                onClick={(e) => e.stopPropagation()}
              >
                <h3>Event Details: {selectedEventStats.event_info.name}</h3>

                <div style={{ marginBottom: "16px" }}>
                  <h4>Event Information</h4>
                  <p>
                    <strong>Date:</strong>{" "}
                    {new Date(
                      selectedEventStats.event_info.date
                    ).toLocaleString()}
                  </p>
                  <p>
                    <strong>Place:</strong>{" "}
                    {selectedEventStats.event_info.place}
                  </p>
                  <p>
                    <strong>Max Attendees:</strong>{" "}
                    {selectedEventStats.event_info.max_attendees}
                  </p>
                </div>

                <div style={{ marginBottom: "16px" }}>
                  <h4>Attendance Statistics</h4>
                  <p>
                    <strong>Total Attendees:</strong>{" "}
                    {selectedEventStats.attendance.total_attendees}
                  </p>
                  <p>
                    <strong>Normal Attendees:</strong>{" "}
                    {selectedEventStats.attendance.normal_attendees}
                  </p>
                  <p>
                    <strong>VIP Attendees:</strong>{" "}
                    {selectedEventStats.attendance.vip_attendees}
                  </p>
                  <p>
                    <strong>Attendance Rate:</strong>{" "}
                    {selectedEventStats.attendance.attendance_rate}%
                  </p>
                  <p>
                    <strong>Total Reservations:</strong>{" "}
                    {selectedEventStats.attendance.total_reservations}
                  </p>
                </div>

                <div style={{ marginBottom: "16px" }}>
                  <h4>Revenue Statistics</h4>
                  <p>
                    <strong>Total Revenue:</strong>{" "}
                    {selectedEventStats.revenue.total_revenue.toFixed(2)} DT
                  </p>
                  <p>
                    <strong>Normal Revenue:</strong>{" "}
                    {selectedEventStats.revenue.normal_revenue.toFixed(2)} DT
                  </p>
                  <p>
                    <strong>VIP Revenue:</strong>{" "}
                    {selectedEventStats.revenue.vip_revenue.toFixed(2)} DT
                  </p>
                  <p>
                    <strong>Average per Reservation:</strong>{" "}
                    {selectedEventStats.revenue.avg_revenue_per_reservation.toFixed(
                      2
                    )}{" "}
                    DT
                  </p>
                </div>

                <div style={{ marginBottom: "16px" }}>
                  <h4>Payment Methods</h4>
                  <p>
                    <strong>Card Payments:</strong>{" "}
                    {selectedEventStats.payment_methods.card_payments}
                  </p>
                  {/* <p>
                    <strong>Reception Payments:</strong>{" "}
                    {selectedEventStats.payment_methods.reception_payments}
                  </p> */}
                </div>

                <div style={{ marginBottom: "16px" }}>
                  <h4>Recent Activity</h4>
                  <p>
                    <strong>Reservations (24h):</strong>{" "}
                    {selectedEventStats.activity.recent_reservations_24h}
                  </p>
                </div>

                <button
                  onClick={() => setSelectedEventStats(null)}
                  style={{
                    padding: "8px 16px",
                    backgroundColor: "#dc3545",
                    color: "white",
                    border: "none",
                    borderRadius: "6px",
                    cursor: "pointer",
                  }}
                >
                  Close
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Event Details Modal */}
      {showEventDetails && selectedEvent && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(0,0,0,0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
          }}
          onClick={() => setShowEventDetails(false)}
        >
          <div
            style={{
              backgroundColor: "white",
              padding: "24px",
              borderRadius: "12px",
              maxWidth: "600px",
              width: "90%",
              maxHeight: "80vh",
              overflowY: "auto",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3>Event Details: {selectedEvent.name}</h3>

            <div style={{ marginBottom: "16px" }}>
              <h4>Event Information</h4>
              <p>
                <strong>Name:</strong> {selectedEvent.name}
              </p>
              <p>
                <strong>Date:</strong>{" "}
                {new Date(selectedEvent.date).toLocaleString()}
              </p>
              <p>
                <strong>Place:</strong> {selectedEvent.place}
              </p>
              <p>
                <strong>Max Attendees:</strong> {selectedEvent.max_attendees}
              </p>
              <p>
                <strong>Normal Ticket Price:</strong>{" "}
                {selectedEvent.normal_ticket_price} DT
              </p>
              <p>
                <strong>VIP Ticket Price:</strong>{" "}
                {selectedEvent.vip_ticket_price} DT
              </p>
            </div>

            {selectedEvent.description && (
              <div style={{ marginBottom: "16px" }}>
                <h4>Description</h4>
                <p style={{ whiteSpace: "pre-wrap" }}>
                  {selectedEvent.description}
                </p>
              </div>
            )}

            {selectedEvent.plan && (
              <div style={{ marginBottom: "16px" }}>
                <h4>Event Plan</h4>
                <p style={{ whiteSpace: "pre-wrap" }}>{selectedEvent.plan}</p>
              </div>
            )}

            {selectedEvent.image && (
              <div style={{ marginBottom: "16px" }}>
                <h4>Event Image</h4>
                <img
                  src={selectedEvent.image}
                  alt={selectedEvent.name}
                  style={{
                    maxWidth: "100%",
                    height: "auto",
                    borderRadius: "8px",
                    border: "1px solid #ddd",
                  }}
                />
              </div>
            )}

            <div style={{ display: "flex", gap: "12px", marginTop: "20px" }}>
              <button
                onClick={() => editEvent(selectedEvent)}
                style={{
                  padding: "10px 20px",
                  backgroundColor: "#ffc107",
                  color: "white",
                  border: "none",
                  borderRadius: "6px",
                  cursor: "pointer",
                  fontWeight: "bold",
                }}
              >
                ✏️ Edit Event
              </button>
              <button
                onClick={() => setShowEventDetails(false)}
                style={{
                  padding: "10px 20px",
                  backgroundColor: "#6c757d",
                  color: "white",
                  border: "none",
                  borderRadius: "6px",
                  cursor: "pointer",
                  fontWeight: "bold",
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

            {/* Add Event Popup - Removed for admin management */}
      {showAddPopup && (
        <div className="popup-overlay">
          <div className="popup-form">
            <h3>Add New Event</h3>
            <input
              type="text"
              placeholder="Name"
              value={newEvent.name}
              onChange={(e) =>
                setNewEvent({ ...newEvent, name: e.target.value })
              }
            />
            <input
              type="date"
              placeholder="Date"
              value={newEvent.event_date}
              min={todayStr}
              onChange={(e) =>
                setNewEvent({ ...newEvent, event_date: e.target.value })
              }
            />
            <input
              type="time"
              placeholder="Time"
              value={newEvent.event_time}
              onChange={(e) =>
                setNewEvent({ ...newEvent, event_time: e.target.value })
              }
            />
            <input
              type="text"
              placeholder="Place"
              value={newEvent.place}
              onChange={(e) =>
                setNewEvent({ ...newEvent, place: e.target.value })
              }
            />
            <input
              type="number"
              placeholder="Maximum Attendees"
              value={newEvent.max_attendees}
              onChange={(e) =>
                setNewEvent({ ...newEvent, max_attendees: e.target.value })
              }
            />
            <textarea
              placeholder="Description"
              value={newEvent.description}
              onChange={(e) =>
                setNewEvent({ ...newEvent, description: e.target.value })
              }
            ></textarea>
            <textarea
              placeholder="Plan"
              value={newEvent.plan}
              onChange={(e) =>
                setNewEvent({ ...newEvent, plan: e.target.value })
              }
            ></textarea>
            <input
              type="number"
              placeholder="Normal Ticket Price"
              value={newEvent.normal_ticket_price}
              onChange={(e) =>
                setNewEvent({
                  ...newEvent,
                  normal_ticket_price: e.target.value,
                })
              }
            />
            <input
              type="number"
              placeholder="VIP Ticket Price"
              value={newEvent.vip_ticket_price}
              onChange={(e) =>
                setNewEvent({ ...newEvent, vip_ticket_price: e.target.value })
              }
            />
            <input
              type="file"
              accept="image/*"
              onChange={(e) =>
                setNewEvent({ ...newEvent, image: e.target.files[0] })
              }
            />

            <div className="popup-buttons">
              <button onClick={handleAddEvent}>Save</button>
              <button onClick={() => setShowAddPopup(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Event Popup */}
      {showEditPopup && selectedEvent && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(0,0,0,0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
          }}
          onClick={() => setShowEditPopup(false)}
        >
          <div
            style={{
              backgroundColor: "white",
              padding: "24px",
              borderRadius: "12px",
              maxWidth: "600px",
              width: "90%",
              maxHeight: "80vh",
              overflowY: "auto",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3>Edit Event: {selectedEvent.name}</h3>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "16px",
                marginTop: "20px",
              }}
            >
              <div>
                <label
                  style={{
                    display: "block",
                    marginBottom: "5px",
                    fontWeight: "bold",
                  }}
                >
                  Event Name
                </label>
                <input
                  type="text"
                  value={editEventData.name}
                  onChange={(e) =>
                    setEditEventData({ ...editEventData, name: e.target.value })
                  }
                  style={{
                    width: "100%",
                    padding: "8px",
                    border: "1px solid #ddd",
                    borderRadius: "4px",
                  }}
                />
              </div>

              <div>
                <label
                  style={{
                    display: "block",
                    marginBottom: "5px",
                    fontWeight: "bold",
                  }}
                >
                  Date & Time
                </label>
                <input
                  type="datetime-local"
                  value={editEventData.date}
                  onChange={(e) =>
                    setEditEventData({ ...editEventData, date: e.target.value })
                  }
                  style={{
                    width: "100%",
                    padding: "8px",
                    border: "1px solid #ddd",
                    borderRadius: "4px",
                  }}
                />
              </div>

              <div>
                <label
                  style={{
                    display: "block",
                    marginBottom: "5px",
                    fontWeight: "bold",
                  }}
                >
                  Place
                </label>
                <input
                  type="text"
                  value={editEventData.place}
                  onChange={(e) =>
                    setEditEventData({
                      ...editEventData,
                      place: e.target.value,
                    })
                  }
                  style={{
                    width: "100%",
                    padding: "8px",
                    border: "1px solid #ddd",
                    borderRadius: "4px",
                  }}
                />
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "16px",
                }}
              >
                <div>
                  <label
                    style={{
                      display: "block",
                      marginBottom: "5px",
                      fontWeight: "bold",
                    }}
                  >
                    Normal Ticket Price (DT)
                  </label>
                  <input
                    type="number"
                    value={editEventData.normal_ticket_price}
                    onChange={(e) =>
                      setEditEventData({
                        ...editEventData,
                        normal_ticket_price: e.target.value,
                      })
                    }
                    style={{
                      width: "100%",
                      padding: "8px",
                      border: "1px solid #ddd",
                      borderRadius: "4px",
                    }}
                  />
                </div>

                <div>
                  <label
                    style={{
                      display: "block",
                      marginBottom: "5px",
                      fontWeight: "bold",
                    }}
                  >
                    VIP Ticket Price (DT)
                  </label>
                  <input
                    type="number"
                    value={editEventData.vip_ticket_price}
                    onChange={(e) =>
                      setEditEventData({
                        ...editEventData,
                        vip_ticket_price: e.target.value,
                      })
                    }
                    style={{
                      width: "100%",
                      padding: "8px",
                      border: "1px solid #ddd",
                      borderRadius: "4px",
                    }}
                  />
                </div>
              </div>

              <div>
                <label
                  style={{
                    display: "block",
                    marginBottom: "5px",
                    fontWeight: "bold",
                  }}
                >
                  Max Attendees
                </label>
                <input
                  type="number"
                  value={editEventData.max_attendees}
                  onChange={(e) =>
                    setEditEventData({
                      ...editEventData,
                      max_attendees: e.target.value,
                    })
                  }
                  style={{
                    width: "100%",
                    padding: "8px",
                    border: "1px solid #ddd",
                    borderRadius: "4px",
                  }}
                />
              </div>

              <div>
                <label
                  style={{
                    display: "block",
                    marginBottom: "5px",
                    fontWeight: "bold",
                  }}
                >
                  Description
                </label>
                <textarea
                  value={editEventData.description}
                  onChange={(e) =>
                    setEditEventData({
                      ...editEventData,
                      description: e.target.value,
                    })
                  }
                  rows="3"
                  style={{
                    width: "100%",
                    padding: "8px",
                    border: "1px solid #ddd",
                    borderRadius: "4px",
                    resize: "vertical",
                  }}
                />
              </div>

              <div>
                <label
                  style={{
                    display: "block",
                    marginBottom: "5px",
                    fontWeight: "bold",
                  }}
                >
                  Event Plan
                </label>
                <textarea
                  value={editEventData.plan}
                  onChange={(e) =>
                    setEditEventData({ ...editEventData, plan: e.target.value })
                  }
                  rows="3"
                  style={{
                    width: "100%",
                    padding: "8px",
                    border: "1px solid #ddd",
                    borderRadius: "4px",
                    resize: "vertical",
                  }}
                />
              </div>

              <div>
                <label
                  style={{
                    display: "block",
                    marginBottom: "5px",
                    fontWeight: "bold",
                  }}
                >
                  Event Image
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) =>
                    setEditEventData({
                      ...editEventData,
                      image: e.target.files[0],
                    })
                  }
                  style={{
                    width: "100%",
                    padding: "8px",
                    border: "1px solid #ddd",
                    borderRadius: "4px",
                  }}
                />
              </div>
            </div>

            <div style={{ display: "flex", gap: "12px", marginTop: "20px" }}>
              <button
                onClick={handleUpdateEvent}
                disabled={loadingEvents}
                style={{
                  padding: "10px 20px",
                  backgroundColor: "#28a745",
                  color: "white",
                  border: "none",
                  borderRadius: "6px",
                  cursor: loadingEvents ? "not-allowed" : "pointer",
                  fontWeight: "bold",
                }}
              >
                {loadingEvents ? "Updating..." : "Update Event"}
              </button>
              <button
                onClick={() => setShowEditPopup(false)}
                style={{
                  padding: "10px 20px",
                  backgroundColor: "#6c757d",
                  color: "white",
                  border: "none",
                  borderRadius: "6px",
                  cursor: "pointer",
                  fontWeight: "bold",
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Popup */}
      {showDeletePopup && selectedEvent && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(0,0,0,0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
          }}
          onClick={() => setShowDeletePopup(false)}
        >
          <div
            style={{
              backgroundColor: "white",
              padding: "24px",
              borderRadius: "12px",
              maxWidth: "500px",
              width: "90%",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ color: "#dc3545", marginBottom: "16px" }}>
              ⚠️ Delete Event
            </h3>

            <p style={{ marginBottom: "16px" }}>
              Are you sure you want to delete{" "}
              <strong>"{selectedEvent.name}"</strong>?
            </p>

            <p style={{ marginBottom: "16px", color: "#666" }}>
              This action cannot be undone. All reservations for this event will
              also be deleted.
            </p>

            <div style={{ marginBottom: "20px" }}>
              <label
                style={{
                  display: "block",
                  marginBottom: "5px",
                  fontWeight: "bold",
                }}
              >
                Type the event name to confirm deletion:
              </label>
              <input
                type="text"
                placeholder="Enter event name"
                value={confirmDeleteName}
                onChange={(e) => setConfirmDeleteName(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px",
                  border: "1px solid #ddd",
                  borderRadius: "4px",
                }}
              />
            </div>

            <div style={{ display: "flex", gap: "12px" }}>
              <button
                onClick={handleDeleteConfirm}
                disabled={
                  loadingEvents || confirmDeleteName !== selectedEvent.name
                }
                style={{
                  padding: "10px 20px",
                  backgroundColor: "#dc3545",
                  color: "white",
                  border: "none",
                  borderRadius: "6px",
                  cursor:
                    loadingEvents || confirmDeleteName !== selectedEvent.name
                      ? "not-allowed"
                      : "pointer",
                  fontWeight: "bold",
                  opacity:
                    loadingEvents || confirmDeleteName !== selectedEvent.name
                      ? 0.6
                      : 1,
                }}
              >
                {loadingEvents ? "Deleting..." : "Delete Event"}
              </button>
              <button
                onClick={() => setShowDeletePopup(false)}
                style={{
                  padding: "10px 20px",
                  backgroundColor: "#6c757d",
                  color: "white",
                  border: "none",
                  borderRadius: "6px",
                  cursor: "pointer",
                  fontWeight: "bold",
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Admin;
