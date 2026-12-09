
import { useEffect, useState } from "react";
import "./App.css";

const API = import.meta.env.VITE_API_URL || "https://bus-ticket-booking-zg5t.onrender.com/api";

export default function App() {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [page, setPage] = useState("home");
  const [authMode, setAuthMode] = useState("login");
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: ""
  });
  const [search, setSearch] = useState({
    source: "",
    destination: ""
  });
  const [buses, setBuses] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`
  };

  async function loadBuses() {
    try {
      const response = await fetch(`${API}/buses`);
      const data = await response.json();
      if (response.ok) setBuses(data.buses || []);
    } catch {
      setMessage("Cannot connect to backend. Is your server running?");
    }
  }

  async function loadBookings() {
    if (!token) return;
    try {
      const response = await fetch(`${API}/bookings/my-bookings`, {
        headers
      });
      const data = await response.json();
      if (response.ok) setBookings(data.bookings || []);
      else setMessage(data.message || "Could not load bookings");
    } catch {
      setMessage("Could not connect to booking service");
    }
  }

  useEffect(() => {
    loadBuses();
  }, []);

  async function handleAuth(event) {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    const endpoint = authMode === "login" ? "login" : "register";

    try {
      const response = await fetch(`${API}/auth/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form)
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Authentication failed");
        return;
      }

      if (authMode === "login") {
        localStorage.setItem("token", data.token);
        setToken(data.token);
        setUser(data.user || { name: form.email });
        setPage("home");
        setMessage("Welcome! Login successful.");
      } else {
        setMessage("Registration successful. Please login.");
        setAuthMode("login");
      }
    } catch {
      setMessage("Cannot connect to backend.");
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    localStorage.removeItem("token");
    setToken("");
    setUser(null);
    setBookings([]);
    setPage("home");
    setMessage("You have logged out.");
  }

  async function searchBuses(event) {
    event.preventDefault();
    await loadBuses();
    setPage("buses");
  }

  const filteredBuses = buses.filter((bus) => {
    const from = search.source.trim().toLowerCase();
    const to = search.destination.trim().toLowerCase();
    return (
      (!from || bus.source?.toLowerCase().includes(from)) &&
      (!to || bus.destination?.toLowerCase().includes(to))
    );
  });

  async function bookBus(bus) {
    if (!token) {
      setMessage("Please login before booking a ticket.");
      setPage("auth");
      return;
    }

    const passengerName = window.prompt("Enter passenger name:");
    if (!passengerName?.trim()) return;

    const seatInput = window.prompt("How many seats do you want to book?", "1");
    const seats = Number(seatInput);

    if (!Number.isInteger(seats) || seats < 1) {
      setMessage("Please enter a valid number of seats.");
      return;
    }

    try {
      const response = await fetch(`${API}/bookings`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          busId: bus._id,
          passengerName: passengerName.trim(),
          seats
        })
      });

      const data = await response.json();
      if (!response.ok) {
        setMessage(data.message || "Booking failed");
        return;
      }

      setMessage("Ticket booked successfully!");
      await loadBuses();
      await loadBookings();
      setPage("bookings");
    } catch {
      setMessage("Booking failed. Please try again.");
    }
  }

  async function cancelBooking(id) {
    if (!window.confirm("Are you sure you want to cancel this booking?")) return;

    try {
      const response = await fetch(`${API}/bookings/${id}/cancel`, {
        method: "PATCH",
        headers
      });
      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Cancellation failed");
        return;
      }

      setMessage("Booking cancelled. Seats have been restored.");
      await loadBookings();
      await loadBuses();
    } catch {
      setMessage("Could not cancel booking.");
    }
  }

  function openBookings() {
    if (!token) {
      setMessage("Please login to view your bookings.");
      setPage("auth");
      return;
    }
    loadBookings();
    setPage("bookings");
  }

  return (
    <div className="app">
      <header className="navbar">
        <div className="brand" onClick={() => setPage("home")}>
          <span className="brand-icon">🚌</span>
          <span>Bus<span className="brand-accent">Go</span></span>
        </div>

        <nav>
          <button onClick={() => setPage("home")}>Home</button>
          <button onClick={() => { loadBuses(); setPage("buses"); }}>Buses</button>
          <button onClick={openBookings}>My Bookings</button>
          {token ? (
            <button className="nav-cta" onClick={logout}>Logout</button>
          ) : (
            <button className="nav-cta" onClick={() => setPage("auth")}>Login / Register</button>
          )}
        </nav>
      </header>

      {message && (
        <div className="notice">
          {message}
          <button onClick={() => setMessage("")}>×</button>
        </div>
      )}

      {page === "home" && (
        <main>
          <section className="hero">
            <div className="hero-content">
              <p className="eyebrow">YOUR JOURNEY STARTS HERE</p>
              <h1>Travel easy.<br /><span>Travel with BusGo.</span></h1>
              <p className="hero-copy">
                Find your route, choose your bus and book your next journey
                with just a few clicks.
              </p>
            </div>

            <form className="search-panel" onSubmit={searchBuses}>
              <div className="field">
                <label>FROM</label>
                <input
                  placeholder="e.g. Bangalore"
                  value={search.source}
                  onChange={(e) => setSearch({ ...search, source: e.target.value })}
                />
              </div>
              <div className="field">
                <label>TO</label>
                <input
                  placeholder="e.g. Hyderabad"
                  value={search.destination}
                  onChange={(e) => setSearch({ ...search, destination: e.target.value })}
                />
              </div>
              <button className="primary-btn" type="submit">Search Buses →</button>
            </form>
          </section>

          <section className="features">
            <div><span>🔎</span><h3>Easy Search</h3><p>Find buses by your route.</p></div>
            <div><span>🎫</span><h3>Simple Booking</h3><p>Reserve your seats online.</p></div>
            <div><span>🔒</span><h3>Secure Login</h3><p>Your account and bookings.</p></div>
          </section>

          <section className="section">
            <div className="section-heading">
              <div><p className="eyebrow">TRAVEL YOUR WAY</p><h2>Available buses</h2></div>
              <button className="text-btn" onClick={() => setPage("buses")}>View all →</button>
            </div>
            <BusList buses={buses.slice(0, 3)} onBook={bookBus} />
          </section>
        </main>
      )}

      {page === "buses" && (
        <main className="section page-section">
          <p className="eyebrow">FIND YOUR RIDE</p>
          <h2>Available buses</h2>
          <form className="inline-search" onSubmit={searchBuses}>
            <input placeholder="From" value={search.source}
              onChange={(e) => setSearch({ ...search, source: e.target.value })} />
            <input placeholder="To" value={search.destination}
              onChange={(e) => setSearch({ ...search, destination: e.target.value })} />
            <button className="primary-btn">Search</button>
            <button type="button" className="secondary-btn"
              onClick={() => setSearch({ source: "", destination: "" })}>Clear</button>
          </form>
          <BusList buses={filteredBuses} onBook={bookBus} />
        </main>
      )}

      {page === "auth" && (
        <main className="auth-wrap">
          <form className="auth-card" onSubmit={handleAuth}>
            <p className="eyebrow">WELCOME TO BUSGO</p>
            <h2>{authMode === "login" ? "Login to your account" : "Create an account"}</h2>
            {authMode === "register" && (
              <div className="field">
                <label>FULL NAME</label>
                <input required placeholder="Your name" value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
            )}
            <div className="field">
              <label>EMAIL</label>
              <input required type="email" placeholder="you@example.com" value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="field">
              <label>PASSWORD</label>
              <input required type="password" placeholder="Enter password" value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })} />
            </div>
            <button className="primary-btn full-btn" disabled={loading}>
              {loading ? "Please wait..." : authMode === "login" ? "Login" : "Register"}
            </button>
            <p className="switch-auth">
              {authMode === "login" ? "New here?" : "Already have an account?"}
              <button type="button" onClick={() => setAuthMode(authMode === "login" ? "register" : "login")}>
                {authMode === "login" ? " Create account" : " Login"}
              </button>
            </p>
          </form>
        </main>
      )}

      {page === "bookings" && (
        <main className="section page-section">
          <p className="eyebrow">YOUR TRIPS</p>
          <h2>My bookings</h2>
          {bookings.length === 0 ? (
            <div className="empty-state">No bookings found. Search for a bus to get started.</div>
          ) : (
            <div className="bus-list">
              {bookings.map((booking) => (
                <article className="bus-card booking-card" key={booking._id}>
                  <div className="bus-main">
                    <h3>{booking.passengerName}</h3>
                    <p>{booking.busId?.busName || "Bus"} · {booking.busId?.source || ""} → {booking.busId?.destination || ""}</p>
                    <p>{booking.seats} seat(s) · ₹{booking.totalAmount}</p>
                    <span className={`status ${booking.status === "Confirmed" ? "confirmed" : "cancelled"}`}>
                      {booking.status}
                    </span>
                  </div>
                  {booking.status === "Confirmed" && (
                    <button className="cancel-btn" onClick={() => cancelBooking(booking._id)}>
                      Cancel booking
                    </button>
                  )}
                </article>
              ))}
            </div>
          )}
        </main>
      )}

      <footer>
        <div className="brand"><span>🚌</span> Bus<span className="brand-accent">Go</span></div>
        <p>BusGo — Your journey, made simple.</p>
        <small>© 2026 BusGo. Student project.</small>
      </footer>
    </div>
  );
}

function BusList({ buses, onBook }) {
  if (!buses.length) {
    return <div className="empty-state">No buses found. Add a bus using your backend API.</div>;
  }

  return (
    <div className="bus-list">
      {buses.map((bus) => (
        <article className="bus-card" key={bus._id}>
          <div className="bus-main">
            <span className="bus-tag">BUS SERVICE</span>
            <h3>{bus.busName}</h3>
            <p className="bus-number">{bus.busNumber}</p>
            <div className="route">
              <div><strong>{bus.source}</strong><small>Departure: {bus.departureTime}</small></div>
              <span className="route-line">⟶</span>
              <div><strong>{bus.destination}</strong><small>Arrival: {bus.arrivalTime}</small></div>
            </div>
          </div>
          <div className="bus-price">
            <strong>₹{bus.price}</strong>
            <small>{bus.availableSeats} seats left</small>
            <button className="primary-btn" disabled={bus.availableSeats < 1}
              onClick={() => onBook(bus)}>
              Book now
            </button>
          </div>
        </article>
      ))}
    </div>
  );
}
