import React, { useEffect, useState } from "react";
import axios from "axios";
import "./Wallet.css";

function Wallet() {
  const [balance, setBalance] = useState(0);
  const [transactions, setTransactions] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  // Enhanced states for better UX
  const [filterType, setFilterType] = useState("all");
  const [sortBy, setSortBy] = useState("date");
  const [walletStats, setWalletStats] = useState({
    totalSpent: 0,
    totalRecharged: 0,
    transactionCount: 0,
  });

  const token = localStorage.getItem("access_token");

  // Charger wallet et transactions
  const fetchWallet = async () => {
    try {
      const res = await axios.get("http://localhost:8000/wallet/", {
        headers: { Authorization: `Bearer ${token}` },
      });

      const rawBalance = res.data.balance;
      const numericBalance = parseFloat(rawBalance);

      console.log("Fetched balance:", rawBalance, "| Parsed:", numericBalance);

      setBalance(numericBalance);
      setTransactions(res.data.transactions);

      // Calculate wallet statistics (now based on sign of amount)
      calculateWalletStats(res.data.transactions);
    } catch (error) {
      console.error("Error fetching wallet:", error);
      setMessage("Failed to load wallet data.");
    }
  };

  // Updated: Calculate stats using sign of amount (more reliable)
  const calculateWalletStats = (transactions) => {
    let totalSpent = 0;
    let totalRecharged = 0;

    transactions.forEach((tx) => {
      const amount = parseFloat(tx.amount) || 0;

      if (amount > 0) {
        totalRecharged += amount;
      } else if (amount < 0) {
        totalSpent += Math.abs(amount);
      }
    });

    setWalletStats({
      totalSpent: parseFloat(totalSpent.toFixed(2)),
      totalRecharged: parseFloat(totalRecharged.toFixed(2)),
      transactionCount: transactions.length,
    });
  };

  useEffect(() => {
    fetchWallet();
  }, []);

  // Filter and sort transactions
  const getFilteredAndSortedTransactions = () => {
    let filtered = transactions.filter((tx) => {
      const matchesSearch =
        tx.event_name?.toLowerCase().includes(search.toLowerCase()) ||
        tx.description?.toLowerCase().includes(search.toLowerCase());

      if (!matchesSearch) return false;

      const amount = parseFloat(tx.amount);

      switch (filterType) {
        case "recharge":
        case "credit":
          return amount > 0;
        case "purchase":
        case "debit":
          return amount < 0;
        default:
          return true;
      }
    });

    // Sort transactions
    filtered.sort((a, b) => {
      switch (sortBy) {
        case "amount":
          return (
            Math.abs(parseFloat(b.amount)) - Math.abs(parseFloat(a.amount))
          );
        case "event":
          return (a.event_name || "").localeCompare(b.event_name || "");
        case "date":
        default:
          return new Date(b.timestamp) - new Date(a.timestamp);
      }
    });

    return filtered;
  };

  // Export transactions to CSV (updated to show + / -)
  const exportTransactions = () => {
    const csvContent = [
      ["Date", "Event", "Amount", "Description"].join(","),
      ...getFilteredAndSortedTransactions().map((tx) => {
        const amount = parseFloat(tx.amount);
        const signedAmount =
          amount >= 0 ? `+${amount.toFixed(2)}` : amount.toFixed(2);
        return [
          new Date(tx.timestamp).toLocaleDateString(),
          `"${tx.event_name || "N/A"}"`,
          signedAmount,
          `"${tx.description || "N/A"}"`,
        ].join(",");
      }),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `wallet-transactions-${
      new Date().toISOString().split("T")[0]
    }.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const filteredTransactions = getFilteredAndSortedTransactions();

  return (
    <div
      className="wallet-container"
      style={{ maxWidth: 1000, margin: "auto", padding: 20 }}
    >
      {/* Header Section */}
      <div style={{ textAlign: "center", marginBottom: 30 }}>
        <h1 style={{ color: "#2c3e50", marginBottom: 10 }}>💰 My Wallet</h1>
        <p style={{ color: "#6c757d", fontSize: "16px" }}>
          Manage your digital wallet and view transaction history
        </p>
      </div>

      {/* Wallet Overview Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: 20,
          marginBottom: 30,
        }}
      >
        <div
          style={{
            background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
            color: "white",
            padding: 20,
            borderRadius: 12,
            textAlign: "center",
          }}
        >
          <h3 style={{ margin: "0 0 10px 0", fontSize: "14px", opacity: 0.9 }}>
            Current Balance
          </h3>
          <p style={{ margin: 0, fontSize: "28px", fontWeight: "bold" }}>
            {!isNaN(balance) ? balance.toFixed(2) : "0.00"} DT
          </p>
        </div>

        <div
          style={{
            background: "linear-gradient(135deg, #f093fb 0%, #f5576c 100%)",
            color: "white",
            padding: 20,
            borderRadius: 12,
            textAlign: "center",
          }}
        >
          <h3 style={{ margin: "0 0 10px 0", fontSize: "14px", opacity: 0.9 }}>
            Total Spent
          </h3>
          <p style={{ margin: 0, fontSize: "28px", fontWeight: "bold" }}>
            {walletStats.totalSpent.toFixed(2)} DT
          </p>
        </div>

        <div
          style={{
            background: "linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)",
            color: "white",
            padding: 20,
            borderRadius: 12,
            textAlign: "center",
          }}
        >
          <h3 style={{ margin: "0 0 10px 0", fontSize: "14px", opacity: 0.9 }}>
            Total Recharged
          </h3>
          <p style={{ margin: 0, fontSize: "28px", fontWeight: "bold" }}>
            {walletStats.totalRecharged.toFixed(2)} DT
          </p>
        </div>

        <div
          style={{
            background: "linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)",
            color: "white",
            padding: 20,
            borderRadius: 12,
            textAlign: "center",
          }}
        >
          <h3 style={{ margin: "0 0 10px 0", fontSize: "14px", opacity: 0.9 }}>
            Transactions
          </h3>
          <p style={{ margin: 0, fontSize: "28px", fontWeight: "bold" }}>
            {walletStats.transactionCount}
          </p>
        </div>
      </div>

      {/* Wallet Information Section */}
      <div
        style={{
          background: "#f8f9fa",
          padding: 20,
          borderRadius: 12,
          marginBottom: 30,
          border: "1px solid #e9ecef",
        }}
      >
        <h3 style={{ margin: "0 0 15px 0", color: "#2c3e50" }}>
          ℹ️ Wallet Information
        </h3>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
            gap: 15,
          }}
        >
          <div
            style={{
              padding: "15px",
              background: "white",
              borderRadius: "8px",
              border: "1px solid #e9ecef",
            }}
          >
            <h4
              style={{
                margin: "0 0 10px 0",
                color: "#2c3e50",
                fontSize: "16px",
              }}
            >
              💳 How to Add Money
            </h4>
            <p
              style={{
                margin: 0,
                color: "#6c757d",
                fontSize: "14px",
                lineHeight: "1.5",
              }}
            >
              Contact an administrator to add money to your wallet. They can
              credit your account directly.
            </p>
          </div>
          <div
            style={{
              padding: "15px",
              background: "white",
              borderRadius: "8px",
              border: "1px solid #e9ecef",
            }}
          >
            <h4
              style={{
                margin: "0 0 10px 0",
                color: "#2c3e50",
                fontSize: "16px",
              }}
            >
              🛒 Using Your Wallet
            </h4>
            <p
              style={{
                margin: 0,
                color: "#6c757d",
                fontSize: "14px",
                lineHeight: "1.5",
              }}
            >
              Your wallet balance is automatically used when purchasing event
              tickets. No manual payment needed!
            </p>
          </div>
        </div>
      </div>

      {/* Message Display */}
      {message && (
        <div
          style={{ 
            padding: "12px 16px",
            backgroundColor: message.includes("successful")
              ? "#d4edda"
              : "#f8d7da",
            color: message.includes("successful") ? "#155724" : "#721c24",
            border: `1px solid ${
              message.includes("successful") ? "#c3e6cb" : "#f5c6cb"
            }`,
            borderRadius: "6px",
            marginBottom: 20,
          }}
        >
          {message}
        </div>
      )}

      {/* Transaction Filters and Controls */}
      <div
        style={{
          display: "flex",
          gap: 15,
          marginBottom: 20,
          flexWrap: "wrap",
          alignItems: "center",
        }}
      >
        <div style={{ flex: 1, minWidth: "200px" }}>
          <input
            type="text"
            placeholder="🔍 Search transactions..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              width: "100%",
              padding: "10px",
              border: "1px solid #ddd",
              borderRadius: "6px",
            }}
          />
        </div>

        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          style={{
            padding: "10px",
            border: "1px solid #ddd",
            borderRadius: "6px",
          }}
        >
          <option value="all">All Transactions</option>
          <option value="recharge">Recharges</option>
          <option value="purchase">Purchases</option>
          <option value="credit">Credits (+)</option>
          <option value="debit">Debits (-)</option>
        </select>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          style={{
            padding: "10px",
            border: "1px solid #ddd",
            borderRadius: "6px",
          }}
        >
          <option value="date">Sort by Date</option>
          <option value="amount">Sort by Amount</option>
          <option value="event">Sort by Event</option>
        </select>

        <button
          onClick={exportTransactions}
          style={{
            padding: "10px 16px",
            backgroundColor: "#6f42c1",
            color: "white",
            border: "none",
            borderRadius: "6px",
            cursor: "pointer",
            fontWeight: "bold",
          }}
        >
          📊 Export CSV
        </button>
      </div>

      {/* Transactions List */}
      <div
        style={{
          background: "white",
          borderRadius: 12,
          border: "1px solid #e9ecef",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            background: "#f8f9fa",
            padding: "15px 20px",
            borderBottom: "1px solid #e9ecef",
          }}
        >
          <h3 style={{ margin: 0, color: "#2c3e50" }}>
            📋 Transaction History
          </h3>
          <p
            style={{ margin: "5px 0 0 0", color: "#6c757d", fontSize: "14px" }}
          >
            {filteredTransactions.length} transaction
            {filteredTransactions.length !== 1 ? "s" : ""} found
          </p>
        </div>

        {filteredTransactions.length === 0 ? (
          <div
            style={{ padding: "40px", textAlign: "center", color: "#6c757d" }}
          >
            <p style={{ fontSize: "18px", margin: 0 }}>
              📭 No transactions found
            </p>
            <p style={{ margin: "5px 0 0 0" }}>
              Try adjusting your search or filter criteria
            </p>
          </div>
        ) : (
          <div style={{ maxHeight: "500px", overflowY: "auto" }}>
            {filteredTransactions.map((tx, index) => {
              const amount = parseFloat(tx.amount);
              const isPositive = amount > 0;
              const displayAmount = isPositive
                ? `+${Math.abs(amount).toFixed(2)}`
                : `-${Math.abs(amount).toFixed(2)}`;

              return (
                <div
                  key={tx.id}
                  style={{
                    padding: "15px 20px",
                    borderBottom:
                      index < filteredTransactions.length - 1
                        ? "1px solid #f0f0f0"
                        : "none",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    backgroundColor: index % 2 === 0 ? "#fafafa" : "white",
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 10,
                        marginBottom: 5,
                      }}
                    >
                      <span
                        style={{
                          padding: "4px 8px",
                          borderRadius: "12px",
                          fontSize: "12px",
                          fontWeight: "bold",
                          backgroundColor: isPositive ? "#d4edda" : "#f8d7da",
                          color: isPositive ? "#155724" : "#721c24",
                        }}
                      >
                        {isPositive ? "💰 Credit" : "💸 Debit"}
                      </span>
                      <span style={{ fontWeight: "bold", color: "#2c3e50" }}>
                        {tx.event_name || "Wallet Operation"}
                      </span>
                    </div>
                    <p
                      style={{
                        margin: "5px 0",
                        color: "#6c757d",
                        fontSize: "14px",
                      }}
                    >
                      {tx.description || "No description"}
                    </p>
                    <p
                      style={{ margin: 0, color: "#6c757d", fontSize: "12px" }}
                    >
                      {new Date(tx.timestamp).toLocaleString()}
                    </p>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <p
                      style={{
                        margin: 0,
                        fontSize: "18px",
                        fontWeight: "bold",
                        color: isPositive ? "#28a745" : "#dc3545",
                      }}
                    >
                      {displayAmount} DT
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default Wallet;
