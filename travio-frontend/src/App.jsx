import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, Bus, CalendarDays,
  Check, Clock3, CreditCard, Download, MapPin, Menu, Moon, Search,
  ShieldCheck, SlidersHorizontal, Sun, Ticket, Users, WalletCards,
  X, Route
} from "lucide-react";

import { MapContainer, TileLayer, CircleMarker, Popup, Polyline } from "react-leaflet";
import "leaflet/dist/leaflet.css";

const API_BASE = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const money = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

const toLocalDateInput = (date = new Date()) => {
  const localDate = new Date(
    date.getTime() - date.getTimezoneOffset() * 60000
  );
  return localDate.toISOString().slice(0, 10);
};

const formatTime = (value) =>
  new Date(value).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Kolkata"
  });

const formatDate = (value) => {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
};

const formatDuration = (departure, arrival) => {
  const minutes = Math.round(
    (new Date(arrival) - new Date(departure)) / 60000
  );
  const adjusted = minutes < 0 ? minutes + 1440 : minutes;
  return `${Math.floor(adjusted / 60)}h ${adjusted % 60}m`;
};

async function apiRequest(path, options = {}, token = null) {
  const headers = {
    ...(options.body ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers
  };

  let response;

  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers
    });
  } catch {
    throw new Error(
      "Cannot connect to the Travio API. Make sure your FastAPI backend is running."
    );
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message = Array.isArray(data.detail)
      ? data.detail.map((item) => item.msg).join(", ")
      : data.detail || data.message || `Request failed (${response.status})`;

    throw new Error(message);
  }

  return data;
}

const mapTrip = (trip) => ({
  id: trip.trip_id,
  tripId: trip.trip_id,
  operator: trip.operator_name,
  type: trip.bus_name,
  from: trip.origin,
  to: trip.destination,
  depart: formatTime(trip.departure_time),
  arrive: formatTime(trip.arrival_time),
  duration: formatDuration(trip.departure_time, trip.arrival_time),
  price: Number(trip.base_fare),
  seats: null,
  rating: "—",
  tag: ""
});

/* ------------------------------ BRAND ------------------------------ */

function Brand({ onClick }) {
  return (
    <button className="brand" onClick={onClick} aria-label="Travio home">
      travio<span>.</span><i className="brand-mark">↗</i>
    </button>
  );
}

/* ------------------------------ HEADER ----------------------------- */

function Header({
  page, setPage, onRoutes, theme, setTheme, bookings, isLoggedIn
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  const navigate = (destination) => {
    setPage(destination);
    setMenuOpen(false);
  };

  return (
    <header className="site-header">
      <div className="header-inner">
        <Brand onClick={() => navigate("home")} />

        <nav className={menuOpen ? "nav nav-open" : "nav"}>
          <button
            className={page === "home" ? "nav-link active" : "nav-link"}
            onClick={() => navigate("home")}
          >
            Explore
          </button>

          <button
            className="nav-link"
            onClick={() => {
              onRoutes();
              setMenuOpen(false);
            }}
          >
            Routes
          </button>

          <button
            className={page === "bookings" ? "nav-link active" : "nav-link"}
            onClick={() => navigate("bookings")}
          >
            My bookings <span className="nav-count">{bookings.length}</span>
          </button>

          <button
            className={page === "about" ? "nav-link active" : "nav-link"}
            onClick={() => navigate("about")}
          >
            About
          </button>
        </nav>

        <div className="header-actions">
          <button
            className="icon-button theme-toggle"
            onClick={() => setTheme(theme === "light" ? "dark" : "light")}
            aria-label="Toggle theme"
          >
            {theme === "light" ? <Moon size={17} /> : <Sun size={17} />}
          </button>

          <button
            className="login-link"
            onClick={() => navigate(isLoggedIn ? "bookings" : "auth")}
          >
            {isLoggedIn ? "My trips" : "Sign in"}
          </button>

          <button
            className="menu-button icon-button"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle menu"
          >
            {menuOpen ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
}

/* --------------------------- HERO ILLUSTRATIONS -------------------- */

function RouteDoodle() {
  return (
    <div className="route-doodle" aria-hidden="true">
      <svg viewBox="0 0 620 350" className="route-svg" fill="none">
        <path
          d="M18 258 C120 252 95 90 238 104 S342 302 452 210 S535 78 602 72"
          stroke="currentColor"
          strokeWidth="2"
          strokeDasharray="5 8"
        />
        <circle cx="18" cy="258" r="7" fill="#FF6538" />
        <circle cx="602" cy="72" r="7" fill="#3457E5" />
        <path d="M72 68l9-15 9 15M78 61h7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M512 292l8-14 8 14M518 285h6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>

      <div className="doodle-label label-one">
        <span className="label-dot orange-dot" /> DEPARTURE / 21:15
      </div>
      <div className="doodle-label label-two">
        <span className="label-dot blue-dot" /> ARRIVAL / 05:40
      </div>
      <div className="sunburst">✳</div>
      <div className="tiny-stamp">TAKE<br />THE<br />LONG<br />WAY</div>
    </div>
  );
}

function BusIllustration() {
  return (
    <div className="bus-art" aria-label="Illustration of a Travio bus">
      <div className="bus-art-top">
        <span>TRAVIO / INTERCITY</span>
        <span>NO. 024</span>
      </div>

      <svg viewBox="0 0 580 285" role="img" aria-label="Illustrated orange and blue coach bus">
        <ellipse cx="290" cy="251" rx="224" ry="18" fill="currentColor" opacity=".12" />
        <path d="M73 70 Q73 45 104 45 H446 Q489 45 507 88 L532 190 Q538 211 514 218 H83 Q61 218 61 195 V91 Q61 70 73 70Z" fill="#FF6538" stroke="#171717" strokeWidth="5" />
        <path d="M93 78 Q93 68 107 68 H431 Q455 68 467 92 L478 120 H93Z" fill="#3457E5" stroke="#171717" strokeWidth="4" />
        <path d="M493 128 L514 188 H93 V128Z" fill="#F7F5EF" stroke="#171717" strokeWidth="4" />
        <path d="M93 143 H482" stroke="#171717" strokeWidth="4" strokeDasharray="4 7" />
        <path d="M105 154 H453" stroke="#171717" strokeWidth="2" opacity=".3" />
        <rect x="115" y="83" width="76" height="29" rx="5" fill="#F7F5EF" opacity=".9" />
        <rect x="202" y="83" width="76" height="29" rx="5" fill="#F7F5EF" opacity=".9" />
        <rect x="289" y="83" width="76" height="29" rx="5" fill="#F7F5EF" opacity=".9" />
        <rect x="376" y="83" width="76" height="29" rx="5" fill="#F7F5EF" opacity=".9" />
        <path d="M93 128V218M477 128V218" stroke="#171717" strokeWidth="4" />
        <path d="M492 145h22v25h-22z" fill="#FFCB52" stroke="#171717" strokeWidth="3" />
        <path d="M69 165H88V188H69Z" fill="#FFCB52" stroke="#171717" strokeWidth="3" />
        <circle cx="158" cy="218" r="31" fill="#171717" />
        <circle cx="158" cy="218" r="14" fill="#F7F5EF" />
        <circle cx="439" cy="218" r="31" fill="#171717" />
        <circle cx="439" cy="218" r="14" fill="#F7F5EF" />
        <path d="M203 174h156" stroke="#171717" strokeWidth="7" strokeLinecap="round" />
        <text x="281" y="196" textAnchor="middle" fontSize="15" fontWeight="700" fill="#171717" letterSpacing="4">TRAVIO</text>
        <path d="M500 198h22" stroke="#171717" strokeWidth="5" strokeLinecap="round" />
      </svg>

      <div className="bus-art-caption">
        <span>BUILT FOR THE IN-BETWEEN.</span>
        <span>EST. FOR EVERYWHERE →</span>
      </div>
    </div>
  );
}

/* ------------------------------ SEARCH ----------------------------- */

function SearchPanel({ onSearch, initialFrom, initialTo, initialDate }) {
  const [from, setFrom] = useState(initialFrom || "Bhubaneswar");
  const [to, setTo] = useState(initialTo || "Kolkata");
  const [date, setDate] = useState(
    initialDate || toLocalDateInput(new Date(Date.now() + 86400000))
  );
  const [passengers, setPassengers] = useState("1 passenger");
  const [error, setError] = useState("");

  const swap = () => {
    setFrom(to);
    setTo(from);
  };

  return (
    <form
      className="search-panel"
      onSubmit={(e) => {
        e.preventDefault();

        if (
          !from.trim() ||
          !to.trim() ||
          from.trim().toLowerCase() === to.trim().toLowerCase()
        ) {
          setError("Choose two different cities to find your ride.");
          return;
        }

        if (!date) {
          setError("Please select your journey date.");
          return;
        }

        setError("");
        onSearch({ from: from.trim(), to: to.trim(), date, passengers });
      }}
    >
      <div className="search-field">
        <label><MapPin size={14} /> FROM</label>
        <input value={from} onChange={(e) => setFrom(e.target.value)} placeholder="Leaving from" list="cities" />
        <span className="field-hint">Your starting point</span>
      </div>

      <button type="button" className="swap-button" onClick={swap} aria-label="Swap cities">
        <ArrowLeft size={15} /><ArrowRight size={15} />
      </button>

      <div className="search-field">
        <label><MapPin size={14} /> TO</label>
        <input value={to} onChange={(e) => setTo(e.target.value)} placeholder="Going to" list="cities" />
        <span className="field-hint">Where to next?</span>
      </div>

      <datalist id="cities">
        {["Bhubaneswar", "Kolkata", "Berhampur", "Visakhapatnam", "Ranchi", "Raipur", "Puri", "Cuttack", "Delhi", "Jaipur", "Mumbai"].map((city) => (
          <option key={city}>{city}</option>
        ))}
      </datalist>

      <div className="search-field date-field">
        <label><CalendarDays size={14} /> JOURNEY DATE</label>
        <input
          type="date"
          value={date}
          min={toLocalDateInput()}
          onChange={(e) => setDate(e.target.value)}
        />
        <span className="field-hint">Pick your day</span>
      </div>

      <div className="search-field passenger-field">
        <label><Users size={14} /> TRAVELLERS</label>
        <select value={passengers} onChange={(e) => setPassengers(e.target.value)}>
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <option key={n}>{n} {n === 1 ? "passenger" : "passengers"}</option>
          ))}
        </select>
        <span className="field-hint">Who's coming along?</span>
      </div>

      <button className="search-submit" type="submit">
        <Search size={17} /> Find a bus <ArrowUpRight size={17} />
      </button>

      {error && <p className="search-error">{error}</p>}
    </form>
  );
}

/* -------------------------------- HOME ----------------------------- */

function Home({ onSearch, setSearch }) {
  const tomorrow = toLocalDateInput(new Date(Date.now() + 86400000));

  const quickSearch = (from, to) => {
    const data = { from, to, date: tomorrow, passengers: "1 passenger" };
    setSearch(data);
    onSearch(data);
  };

  return (
    <main>
      <section className="hero section-wrap">
        <div className="hero-copy">
          <div className="eyebrow">
            <span className="eyebrow-line" /> THE ROAD IS YOURS
            <span className="eyebrow-index">01 / 04</span>
          </div>

          <h1>GOOD TRIPS.<br /><em>NO BAD</em><br />SURPRISES<span className="orange-period">.</span></h1>
          <p className="hero-subtitle">Find your route. Pick your seat.<br />Get going.</p>

          <div className="hero-bottomline">
            <span>BUS TRAVEL, WITH A BETTER POINT OF VIEW.</span>
            <span className="scroll-note"><ArrowDown size={14} /> SCROLL TO EXPLORE</span>
          </div>
        </div>

        <div className="hero-visual">
          <div className="hero-visual-note note-top">A LITTLE LESS PLANNING.<br />A LOT MORE GOING.</div>
          <RouteDoodle />
          <BusIllustration />
          <div className="hero-coordinate">20° 17' 12.0" N<br />85° 49' 35.0" E</div>
          <div className="hero-sideword">GO<br />YOUR<br />WAY</div>
        </div>
      </section>

      <section className="booking-section section-wrap" id="book">
        <div className="section-kicker"><span>01</span> / FIND YOUR NEXT RIDE</div>
        <div className="booking-heading">
          <h2>Where to<br /><em>this time?</em></h2>
          <p>Good journeys start with a plan.<br />The fun part is everything after.</p>
        </div>

        <SearchPanel onSearch={onSearch} />

        <div className="booking-foot">
          <span>✳ NO HIDDEN FEES. JUST THE WAY THERE.</span>
          <span>READY WHEN YOU ARE ↗</span>
        </div>
      </section>

      <section className="routes-section" id="routes">
        <div className="section-wrap">
          <div className="section-topline">
            <div className="section-kicker"><span>02</span> / WELL-TRAVELLED, WELL-LOVED</div>
            <span className="topline-note">A FEW PLACES TO BEGIN ↘</span>
          </div>

          <div className="routes-heading">
            <h2>Good roads.<br /><em>Great stories.</em></h2>
            <p>Some routes just have a way of<br />calling you back.</p>
          </div>

          <div className="route-grid">
            <button className="route-tile route-large" onClick={() => quickSearch("Bhubaneswar", "Kolkata")}>
              <div className="tile-art kolkata-art">
                <span className="art-sun" /><span className="art-building">K</span><span className="art-road" />
              </div>
              <div className="route-tile-meta"><span>ODISHA → WEST BENGAL</span><span>01 / 03</span></div>
              <div className="route-tile-title"><span>Bhubaneswar</span><ArrowRight /><span>Kolkata</span></div>
              <div className="route-tile-bottom"><span>FROM ₹599 · APPROX. 8H 25M</span><ArrowUpRight /></div>
            </button>

            <button className="route-tile route-small" onClick={() => quickSearch("Bhubaneswar", "Puri")}>
              <div className="tile-art puri-art">
                <div className="puri-sun" /><div className="puri-wave">〰 〰 〰</div><div className="puri-palms">♣</div>
              </div>
              <div className="route-tile-meta"><span>THE COAST IS CALLING</span><span>02 / 03</span></div>
              <div className="route-tile-title"><span>Bhubaneswar</span><ArrowRight /><span>Puri</span></div>
              <div className="route-tile-bottom"><span>FROM ₹199 · APPROX. 1H 30M</span><ArrowUpRight /></div>
            </button>

            <button className="route-tile route-small route-third" onClick={() => quickSearch("Bhubaneswar", "Visakhapatnam")}>
              <div className="tile-art vizag-art">
                <div className="vizag-hill" /><div className="vizag-moon" /><div className="vizag-line" />
              </div>
              <div className="route-tile-meta"><span>FOLLOW THE HORIZON</span><span>03 / 03</span></div>
              <div className="route-tile-title"><span>Bhubaneswar</span><ArrowRight /><span>Visakhapatnam</span></div>
              <div className="route-tile-bottom"><span>FROM ₹749 · APPROX. 7H</span><ArrowUpRight /></div>
            </button>
          </div>
        </div>
      </section>

      <section className="manifesto-section section-wrap">
        <div className="manifesto-top">
          <span className="section-kicker"><span>03</span> / THE TRAVIO WAY</span>
          <span className="manifesto-star">✳</span>
        </div>
        <h2>THE JOURNEY<br />SHOULD FEEL<br /><em>LIKE THE POINT.</em></h2>
        <div className="manifesto-bottom">
          <p>Booking a bus shouldn't be the hard part. We bring the details together, so you can focus on the bit that matters — getting out there.</p>
          <span>LESS FUSS. MORE MILES. <b>↗</b></span>
        </div>
      </section>

      <section className="features-section section-wrap">
        <div className="section-topline">
          <div className="section-kicker"><span>04</span> / LITTLE THINGS, BIG DIFFERENCE</div>
          <span className="topline-note">THOUGHTFULLY DONE.</span>
        </div>

        <div className="feature-grid">
          <article className="feature-item">
            <div className="feature-number">01</div>
            <div className="feature-icon"><Ticket /></div>
            <h3>Your seat.<br /><em>Your call.</em></h3>
            <p>Pick the spot that feels right. Window, aisle, front row — make it yours.</p>
          </article>

          <article className="feature-item feature-offset">
            <div className="feature-number">02</div>
            <div className="feature-icon blue-icon"><ShieldCheck /></div>
            <h3>Clear from<br /><em>the get-go.</em></h3>
            <p>See the details, know the fare and understand what you're booking.</p>
          </article>

          <article className="feature-item">
            <div className="feature-number">03</div>
            <div className="feature-icon dark-icon"><Route /></div>
            <h3>All roads,<br /><em>one place.</em></h3>
            <p>Find your ride, keep your ticket close and have the journey in hand.</p>
          </article>
        </div>
      </section>

      <section className="closing-cta">
        <div className="section-wrap closing-inner">
          <div className="cta-sticker">NEXT STOP:<br /><b>ANYWHERE.</b></div>
          <p>THE GOOD PART<br />IS JUST AHEAD.</p>
          <button onClick={() => document.getElementById("book")?.scrollIntoView({ behavior: "smooth" })}>
            Find your bus <ArrowUpRight />
          </button>
        </div>
      </section>
    </main>
  );
}

const CITY_COORDINATES = {
  Bhubaneswar: [20.2961, 85.8245],
  Kolkata: [22.5726, 88.3639],
  Berhampur: [19.3149, 84.7941],
  Visakhapatnam: [17.6868, 83.2185],
  Ranchi: [23.3441, 85.3096],
  Raipur: [21.2514, 81.6296],
  Puri: [19.8135, 85.8312],
  Cuttack: [20.4625, 85.8828],
  Delhi: [28.6139, 77.2090],
  Jaipur: [26.9124, 75.7873],
  Mumbai: [19.0760, 72.8777],
};

function RouteMap({ origin, destination }) {
  const originCoords = CITY_COORDINATES[origin];
  const destinationCoords = CITY_COORDINATES[destination];
  const [route, setRoute] = useState(null);
  const [isNight, setIsNight] = useState(true);

  useEffect(() => {
    if (!originCoords || !destinationCoords) {
      setRoute(null);
      return;
    }

    const controller = new AbortController();

    async function loadRoute() {
      try {
        const url =
          `https://router.project-osrm.org/route/v1/driving/` +
          `${originCoords[1]},${originCoords[0]};${destinationCoords[1]},${destinationCoords[0]}` +
          `?overview=full&geometries=geojson`;

        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) throw new Error("Route request failed");

        const data = await response.json();
        if (data.code !== "Ok" || !data.routes?.length) {
          throw new Error("No road route found");
        }

        const selectedRoute = data.routes[0];
        setRoute({
          coordinates: selectedRoute.geometry.coordinates.map(
            ([longitude, latitude]) => [latitude, longitude]
          ),
          distance: (selectedRoute.distance / 1000).toFixed(1),
          duration: Math.round(selectedRoute.duration / 60)
        });
      } catch (error) {
        if (error.name !== "AbortError") {
          console.error("Map route error:", error);
          setRoute(null);
        }
      }
    }

    setRoute(null);
    loadRoute();
    return () => controller.abort();
  }, [origin, destination]);

  if (!originCoords || !destinationCoords) {
    return (
      <section className="route-map-section">
        <p className="small-note">Map coordinates are not available for this city yet.</p>
      </section>
    );
  }

  const center = [
    (originCoords[0] + destinationCoords[0]) / 2,
    (originCoords[1] + destinationCoords[1]) / 2
  ];
  const routePositions = route?.coordinates || [originCoords, destinationCoords];

  return (
    <section className={`route-map-section ${isNight ? "route-map-night" : "route-map-day"}`}>
      <div className="route-map-heading">
        <div>
          <div className="section-kicker">YOUR JOURNEY</div>
          <h2>See the <em>route.</em></h2>
          <p>{origin} to {destination}</p>
        </div>

        <div className="route-map-heading-right">
          {route && (
            <div className="route-map-stats">
              <strong>{route.distance} km</strong>
              <span>Estimated road distance</span>
              <strong>{Math.floor(route.duration / 60)}h {route.duration % 60}m</strong>
              <span>Estimated driving time</span>
            </div>
          )}
          <button
            type="button"
            className="route-map-theme-toggle"
            onClick={() => setIsNight((current) => !current)}
            aria-label={`Switch to ${isNight ? "day" : "night"} map`}
            title={`Switch to ${isNight ? "day" : "night"} map`}
          >
            {isNight ? <Sun size={16} /> : <Moon size={16} />}
            <span>{isNight ? "DAY MODE" : "NIGHT MODE"}</span>
          </button>
        </div>
      </div>

      <MapContainer
        key={`${origin}-${destination}`}
        center={center}
        zoom={6}
        scrollWheelZoom={false}
        className="travio-map"
      >
        
<TileLayer
  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
/>


        <Polyline
          positions={routePositions}
          pathOptions={{ color: isNight ? "#101010" : "#F7F5EF", weight: 10, opacity: 0.95, lineCap: "round", lineJoin: "round" }}
        />
        <Polyline
          positions={routePositions}
          pathOptions={{ color: "#FF6538", weight: 5, opacity: 1, lineCap: "round", lineJoin: "round" }}
        />

        <CircleMarker
          center={originCoords}
          radius={8}
          pathOptions={{ color: "#F7F5EF", weight: 3, fillColor: "#3457E5", fillOpacity: 1 }}
        >
          <Popup>{origin} — Starting point</Popup>
        </CircleMarker>
        <CircleMarker
          center={destinationCoords}
          radius={8}
          pathOptions={{ color: "#F7F5EF", weight: 3, fillColor: "#FF6538", fillOpacity: 1 }}
        >
          <Popup>{destination} — Destination</Popup>
        </CircleMarker>
      </MapContainer>

      <p className="route-map-note">
        Road distance and driving time are estimates, not live bus tracking.
      </p>
    </section>
  );
}

function SearchResults({ search, onSelect, onBack }) {
  const [filter, setFilter] = useState("All buses");
  const [sort, setSort] = useState("Recommended");
  const [buses, setBuses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadTrips() {
      setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams({
          origin: search.from,
          destination: search.to,
          travel_date: search.date
        });

        const data = await apiRequest(`/trips/search?${params.toString()}`);

        if (active) {
          setBuses(Array.isArray(data) ? data.map(mapTrip) : []);
        }
      } catch (err) {
        if (active) {
          setBuses([]);
          setError(err.message);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadTrips();

    return () => {
      active = false;
    };
  }, [search.from, search.to, search.date]);

  const results = useMemo(() => {
    let list = [...buses];

    if (filter === "AC only") {
      list = list.filter((x) => {
        const type = String(x.type || "").toLowerCase();
        return type.includes("ac") && !type.includes("non-ac");
      });
    }

    if (filter === "Sleeper") {
      list = list.filter((x) =>
        String(x.type || "").toLowerCase().includes("sleeper")
      );
    }

    if (filter === "Under ₹800") {
      list = list.filter((x) => x.price < 800);
    }

    if (sort === "Lowest price") {
      list.sort((a, b) => a.price - b.price);
    }

    if (sort === "Earliest departure") {
      list.sort((a, b) => a.depart.localeCompare(b.depart));
    }

    return list;
  }, [buses, filter, sort]);

  return (
    <main className="inner-page section-wrap">
      <button className="back-link" onClick={onBack}>
        <ArrowLeft size={15} /> Back to explore
      </button>

      <div className="results-heading">
        <div>
          <div className="section-kicker"><span>SEARCH / 01</span> AVAILABLE RIDES</div>
          <h1>{search.from}<br /><em>to {search.to}.</em></h1>
          <p>
            {search.date
              ? new Date(search.date + "T00:00:00").toLocaleDateString("en-IN", {
                  weekday: "long", day: "numeric", month: "long", year: "numeric"
                })
              : "Flexible date"} · {search.passengers}
          </p>
        </div>

        <div className="results-stamp">YOUR NEXT<br />CHAPTER<br /><b>STARTS HERE ↗</b></div>
      </div>

      <RouteMap origin={search.from} destination={search.to} />

      <div className="results-toolbar">
        <div className="filter-pills">
          <SlidersHorizontal size={16} />
          {["All buses", "AC only", "Sleeper", "Under ₹800"].map((f) => (
            <button
              key={f}
              className={filter === f ? "filter-pill selected" : "filter-pill"}
              onClick={() => setFilter(f)}
            >
              {f}
            </button>
          ))}
        </div>

        <label className="sort-select">
          SORT BY
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option>Recommended</option>
            <option>Lowest price</option>
            <option>Earliest departure</option>
          </select>
        </label>
      </div>

      <div className="results-count">
        {loading ? "SEARCHING AVAILABLE RIDES..." : `${results.length} RIDES FOUND`}
        <span> · TRAVIO DATABASE</span>
      </div>

      {loading && <p className="small-note">Checking available trips...</p>}

      {error && (
        <div className="empty-state">
          <Bus size={32} />
          <h3>We couldn't load these rides.</h3>
          <p>{error}</p>
          <p>Check that your FastAPI backend is running.</p>
        </div>
      )}

      {!loading && !error && (
        <>
          <div className="bus-list">
            {results.map((bus) => (
              <article className="bus-result" key={bus.id}>
                <div className="bus-result-main">
                  <div className="operator-mark">
                    <Bus size={24} />
                    <span>TRAVIO<br />PARTNER</span>
                  </div>

                  <div className="operator-info">
                    <h3>{bus.operator}</h3>
                    <span>{bus.type} <i /> ★ {bus.rating}</span>
                  </div>

                  <div className="time-block">
                    <strong>{bus.depart}</strong>
                    <span>{search.from}</span>
                  </div>

                  <div className="duration-block">
                    <span>{bus.duration}</span>
                    <div className="journey-line"><i /><b /><i /></div>
                    <span>DIRECT ROUTE</span>
                  </div>

                  <div className="time-block">
                    <strong>{bus.arrive}</strong>
                    <span>{search.to}</span>
                  </div>

                  <div className="price-block">
                    <strong>{money(bus.price)}</strong>
                    <span>Per passenger</span>
                  </div>
                </div>

                <div className="bus-result-bottom">
                  <span><ShieldCheck size={14} /> Trip details from the Travio database</span>
                  <button onClick={() => onSelect(bus)}>
                    View seats <ArrowUpRight size={16} />
                  </button>
                </div>
              </article>
            ))}
          </div>

          {results.length === 0 && (
            <div className="empty-state">
              <Bus size={32} />
              <h3>No rides found.</h3>
              <p>There are no matching trips for this route, date or filter.</p>
              {filter !== "All buses" && (
                <button className="text-button" onClick={() => setFilter("All buses")}>
                  Clear filters
                </button>
              )}
            </div>
          )}
        </>
      )}

      <p className="demo-note">
        Results are retrieved from the Travio API and PostgreSQL database.
      </p>
    </main>
  );
}

/* ---------------------------- SEAT SELECTION ------------------------ */

function SeatSelection({
  bus, selected, setSelected, onContinue, onBack, seats, setSeats
}) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadSeats() {
      setLoading(true);
      setError("");

      try {
        const data = await apiRequest(`/trips/${bus.tripId}/seats`);

        if (!Array.isArray(data)) {
          throw new Error("The seat API returned an invalid response.");
        }

        if (data.some((seat) => typeof seat.is_available !== "boolean")) {
          throw new Error(
            "The seat API must return is_available for every seat. Please update the backend SeatResponse."
          );
        }

        if (active) {
          setSeats(data);
          setSelected([]);
        }
      } catch (err) {
        if (active) {
          setSeats([]);
          setSelected([]);
          setError(err.message);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadSeats();

    return () => {
      active = false;
    };
  }, [bus.tripId, setSeats, setSelected]);

  const toggle = (seat) => {
    if (!seat.is_available) return;

    setSelected((prev) =>
      prev.some((s) => s.seat_id === seat.seat_id)
        ? prev.filter((s) => s.seat_id !== seat.seat_id)
        : prev.length < 6
          ? [...prev, seat]
          : prev
    );
  };

  const price = selected.length * bus.price;

  return (
    <main className="inner-page section-wrap">
      <button className="back-link" onClick={onBack}>
        <ArrowLeft size={15} /> Back to buses
      </button>

      <div className="page-title-row">
        <div>
          <div className="section-kicker">YOUR RIDE / 02</div>
          <h1>Pick your <em>spot.</em></h1>
          <p>{bus.operator} · {bus.type} · {bus.depart} → {bus.arrive}</p>
        </div>

        <div className="step-indicator">
          <span className="step-done">01 SEARCH</span>
          <span className="step-current">02 SEATS</span>
          <span>03 DETAILS</span>
        </div>
      </div>

      {loading && <p className="small-note">Loading seat availability...</p>}

      {error && (
        <div className="empty-state">
          <p>{error}</p>
          <p>Check that the seat availability endpoint is working.</p>
        </div>
      )}

      {!loading && !error && (
        <div className="seat-layout">
          <section className="seat-map-panel">
            <div className="seat-panel-head">
              <span>BUS LAYOUT</span>
              <span>FRONT OF BUS ↑</span>
            </div>

            <div className="bus-shell">
              <div className="driver-row">
                <span>DRIVER</span>
                <div className="steering-wheel">◉</div>
              </div>

              <div className="seat-grid">
                {seats.map((seat, i) => {
                  const isSelected = selected.some(
                    (s) => s.seat_id === seat.seat_id
                  );

                  return (
                    <React.Fragment key={seat.seat_id}>
                      {i % 4 === 2 && <div className="aisle-space" />}

                      <button
                        disabled={!seat.is_available}
                        className={`seat ${
                          !seat.is_available
                            ? "booked"
                            : isSelected
                              ? "chosen"
                              : ""
                        }`}
                        onClick={() => toggle(seat)}
                        title={`${seat.seat_number} · ${seat.seat_type}`}
                      >
                        {seat.seat_number}
                      </button>
                    </React.Fragment>
                  );
                })}
              </div>

              {seats.length === 0 && (
                <p className="small-note">No seats were returned for this trip.</p>
              )}

              <div className="bus-back">REAR</div>
            </div>

            <div className="seat-legend">
              <span><i className="legend-available" /> Available</span>
              <span><i className="legend-selected" /> Selected</span>
              <span><i className="legend-booked" /> Booked</span>
            </div>
          </section>

          <aside className="seat-summary">
            <div className="summary-kicker">YOUR SELECTION</div>
            <h3>Make it<br /><em>your seat.</em></h3>

            <div className="selected-seats">
              <span>SELECTED SEATS</span>
              {selected.length ? (
                <div className="seat-chips">
                  {selected.map((s) => <b key={s.seat_id}>{s.seat_number}</b>)}
                </div>
              ) : (
                <p>No seats selected yet.</p>
              )}
            </div>

            <div className="summary-line">
              <span>Price per seat</span><b>{money(bus.price)}</b>
            </div>
            <div className="summary-line">
              <span>Seats selected</span><b>{selected.length}</b>
            </div>

            <div className="summary-total">
              <span>TOTAL FARE</span><strong>{money(price)}</strong>
            </div>

            <button
              className="primary-button full-button"
              disabled={!selected.length}
              onClick={onContinue}
            >
              Continue <ArrowUpRight size={17} />
            </button>

            <p className="small-note">You can select up to 6 seats.</p>
          </aside>
        </div>
      )}
    </main>
  );
}

/* -------------------------- BOOKING SUMMARY ------------------------- */

function BookingSummary({ bus, search, selected }) {
  return (
    <aside className="booking-summary">
      <div className="summary-kicker">YOUR JOURNEY</div>
      <h3>{search.from}<br /><em>to {search.to}.</em></h3>

      <div className="summary-route">
        <div><b>{bus.depart}</b><span>{search.from}</span></div>
        <div className="summary-route-line"><i /><span>{bus.duration}</span><i /></div>
        <div><b>{bus.arrive}</b><span>{search.to}</span></div>
      </div>

      <div className="summary-details">
        <div><span>OPERATOR</span><b>{bus.operator}</b></div>
        <div><span>BUS TYPE</span><b>{bus.type}</b></div>
        <div><span>SEATS</span><b>{selected.map((s) => s.seat_number).join(", ")}</b></div>
        <div><span>DATE</span><b>{formatDate(search.date)}</b></div>
      </div>

      <div className="summary-total">
        <span>TOTAL FARE</span>
        <strong>{money(bus.price * selected.length)}</strong>
      </div>
    </aside>
  );
}

/* ------------------------- PASSENGER DETAILS ------------------------ */

function PassengerDetails({
  bus, search, selected, onContinue, onBack,
  passengers, setPassengers, contact, setContact
}) {
  const [errors, setErrors] = useState({});

  const updatePassenger = (index, key, value) => {
    setPassengers((prev) =>
      prev.map((p, i) => i === index ? { ...p, [key]: value } : p)
    );
  };

  const updateContact = (key, value) => {
    setContact((prev) => ({ ...prev, [key]: value }));
  };

  const submit = (e) => {
    e.preventDefault();
    const next = {};

    if (contact.name.trim().length < 2) {
      next.contactName = "Enter your full name.";
    }

    if (!/^[6-9]\d{9}$/.test(contact.phone)) {
      next.contactPhone = "Enter a valid 10-digit mobile number.";
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email)) {
      next.contactEmail = "Enter a valid email address.";
    }

    if (passengers.length !== selected.length) {
      next.passengers = "Passenger details must match the selected seats.";
    }

    passengers.forEach((p, i) => {
      if (p.name.trim().length < 2) {
        next[`name${i}`] = "Enter the passenger's name.";
      }

      if (!p.age || Number(p.age) < 1 || Number(p.age) > 120) {
        next[`age${i}`] = "Enter a valid age.";
      }

      if (!p.gender) {
        next[`gender${i}`] = "Select a gender.";
      }
    });

    setErrors(next);

    if (!Object.keys(next).length) onContinue();
  };

  return (
    <main className="inner-page section-wrap">
      <button className="back-link" onClick={onBack}>
        <ArrowLeft size={15} /> Back to seats
      </button>

      <div className="page-title-row">
        <div>
          <div className="section-kicker">YOUR RIDE / 03</div>
          <h1>Who's <em>travelling?</em></h1>
          <p>Enter the details for everyone travelling.</p>
        </div>

        <div className="step-indicator">
          <span className="step-done">01 SEARCH</span>
          <span className="step-done">02 SEATS</span>
          <span className="step-current">03 DETAILS</span>
        </div>
      </div>

      <div className="checkout-grid">
        <form className="passenger-form" onSubmit={submit}>
          <div className="form-heading">
            <span>CONTACT INFORMATION</span>
            <span>BOOKING CONTACT</span>
          </div>

          <div className="form-grid">
            <label className="form-field full">
              <span>CONTACT NAME</span>
              <input
                required
                value={contact.name}
                onChange={(e) => updateContact("name", e.target.value)}
                placeholder="Full name"
              />
              {errors.contactName && <small>{errors.contactName}</small>}
            </label>

            <label className="form-field">
              <span>MOBILE NUMBER</span>
              <input
                required
                value={contact.phone}
                onChange={(e) => updateContact("phone", e.target.value)}
                placeholder="10-digit mobile number"
                inputMode="numeric"
              />
              {errors.contactPhone && <small>{errors.contactPhone}</small>}
            </label>

            <label className="form-field">
              <span>EMAIL ADDRESS</span>
              <input
                type="email"
                required
                value={contact.email}
                onChange={(e) => updateContact("email", e.target.value)}
                placeholder="you@example.com"
              />
              {errors.contactEmail && <small>{errors.contactEmail}</small>}
            </label>
          </div>

          {errors.passengers && <p className="search-error">{errors.passengers}</p>}

          {passengers.map((p, i) => (
            <div key={selected[i]?.seat_id ?? i}>
              <div className="form-heading">
                <span>PASSENGER {i + 1}</span>
                <span>SEAT {selected[i]?.seat_number || "—"}</span>
              </div>

              <div className="form-grid">
                <label className="form-field full">
                  <span>FULL NAME</span>
                  <input
                    required
                    value={p.name}
                    onChange={(e) => updatePassenger(i, "name", e.target.value)}
                    placeholder="As it appears on your ID"
                  />
                  {errors[`name${i}`] && <small>{errors[`name${i}`]}</small>}
                </label>

                <label className="form-field">
                  <span>AGE</span>
                  <input
                    required
                    type="number"
                    min="1"
                    max="120"
                    value={p.age}
                    onChange={(e) => updatePassenger(i, "age", e.target.value)}
                    placeholder="e.g. 24"
                  />
                  {errors[`age${i}`] && <small>{errors[`age${i}`]}</small>}
                </label>

                <label className="form-field">
                  <span>GENDER</span>
                  <select
                    required
                    value={p.gender}
                    onChange={(e) => updatePassenger(i, "gender", e.target.value)}
                  >
                    <option value="">Select</option>
                    <option>Female</option>
                    <option>Male</option>
                    <option>Other</option>
                    <option>Prefer not to say</option>
                  </select>
                  {errors[`gender${i}`] && <small>{errors[`gender${i}`]}</small>}
                </label>
              </div>
            </div>
          ))}

          <button className="primary-button" type="submit">
            Continue to payment <ArrowUpRight size={17} />
          </button>
        </form>

        <BookingSummary bus={bus} search={search} selected={selected} />
      </div>
    </main>
  );
}

/* -------------------------------- PAYMENT --------------------------- */

function Payment({
  bus, search, selected, onPay, onBack, paying, paymentError, token
}) {
  const [method, setMethod] = useState("UPI");

  return (
    <main className="inner-page section-wrap">
      <button className="back-link" onClick={onBack}>
        <ArrowLeft size={15} /> Back to passenger details
      </button>

      <div className="page-title-row">
        <div>
          <div className="section-kicker">YOUR RIDE / 04</div>
          <h1>Make it <em>official.</em></h1>
          <p>One last step. Then it's wheels up.</p>
        </div>
        <div className="secure-note"><ShieldCheck /> SECURE CHECKOUT</div>
      </div>

      <div className="checkout-grid">
        <section className="payment-panel">
          <div className="form-heading">
            <span>PAYMENT METHOD</span>
            <span>DEMO CHECKOUT</span>
          </div>

          <div className="payment-methods">
            {["UPI", "Card", "Wallet"].map((m) => (
              <button
                key={m}
                type="button"
                className={method === m ? "payment-method active" : "payment-method"}
                onClick={() => setMethod(m)}
              >
                {m === "UPI" ? <WalletCards /> : m === "Card" ? <CreditCard /> : <Ticket />}
                {m}
              </button>
            ))}
          </div>

          <div className="demo-payment-note">
            <ShieldCheck size={17} />
            <span>This is a simulated payment. No real payment will be collected.</span>
          </div>

          {paymentError && <p className="search-error">{paymentError}</p>}

          <button
            className="primary-button full-button"
            onClick={() => onPay(method)}
            disabled={paying || !token}
          >
            {paying ? "Processing booking..." : `Confirm demo payment · ${money(bus.price * selected.length)}`}
            <ArrowUpRight size={17} />
          </button>
        </section>

        <BookingSummary bus={bus} search={search} selected={selected} />
      </div>
    </main>
  );
}

/* ------------------------------- AUTH -------------------------------- */

function AuthPage({ onLogin, onRegister, onBack, authError, loading }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    password: ""
  });

  const update = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const submit = (e) => {
    e.preventDefault();

    if (mode === "login") {
      onLogin({ email: form.email, password: form.password });
    } else {
      onRegister(form);
    }
  };

  return (
    <main className="inner-page section-wrap">
      <button className="back-link" onClick={onBack}>
        <ArrowLeft size={15} /> Back
      </button>

      <div className="page-title-row">
        <div>
          <div className="section-kicker">YOUR TRAVIO / ACCOUNT</div>
          <h1>{mode === "login" ? <>Welcome <em>back.</em></> : <>Join the <em>journey.</em></>}</h1>
          <p>{mode === "login" ? "Sign in to manage your journeys." : "Create your Travio account to get going."}</p>
        </div>
      </div>

      <div className="checkout-grid">
        <form className="passenger-form" onSubmit={submit}>
          <div className="form-heading">
            <span>{mode === "login" ? "SIGN IN" : "CREATE ACCOUNT"}</span>
            <span>TRAVIO ACCOUNT</span>
          </div>

          <div className="form-grid">
            {mode === "register" && (
              <>
                <label className="form-field full">
                  <span>FULL NAME</span>
                  <input
                    required
                    minLength="2"
                    value={form.full_name}
                    onChange={(e) => update("full_name", e.target.value)}
                  />
                </label>

                <label className="form-field full">
                  <span>MOBILE NUMBER</span>
                  <input
                    required
                    minLength="7"
                    maxLength="20"
                    value={form.phone}
                    onChange={(e) => update("phone", e.target.value)}
                  />
                </label>
              </>
            )}

            <label className="form-field full">
              <span>EMAIL ADDRESS</span>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => update("email", e.target.value)}
              />
            </label>

            <label className="form-field full">
              <span>PASSWORD</span>
              <input
                type="password"
                required
                minLength="8"
                value={form.password}
                onChange={(e) => update("password", e.target.value)}
              />
            </label>
          </div>

          {authError && <p className="search-error">{authError}</p>}

          <button className="primary-button" disabled={loading}>
            {loading ? "Please wait..." : mode === "login" ? "Sign in" : "Create account"}
            <ArrowUpRight size={17} />
          </button>

          <p className="small-note">
            {mode === "login" ? "New to Travio? " : "Already have an account? "}
            <button
              type="button"
              className="text-button"
              onClick={() => setMode(mode === "login" ? "register" : "login")}
            >
              {mode === "login" ? "Create an account" : "Sign in"}
            </button>
          </p>
        </form>

        <aside className="booking-summary">
          <div className="summary-kicker">THE TRAVIO WAY</div>
          <h3>Good trips.<br /><em>No bad surprises.</em></h3>
          <p>Sign in to keep your bookings together and manage your journeys.</p>
        </aside>
      </div>
    </main>
  );
}

/* ---------------------------- CONFIRMATION -------------------------- */

function Confirmation({
  bus, search, selected, passengers, booking, onHome
}) {
  const downloadTicket = () => {
    const passengerLines = passengers.map((p, i) =>
      `Passenger ${i + 1}: ${p.name} | Age: ${p.age} | Seat: ${selected[i]?.seat_number || "—"}`
    ).join("\n");

    const content = `TRAVIO — BOOKING CONFIRMATION
Booking Reference: ${booking.booking_reference}
Booking ID: ${booking.booking_id}
Route: ${search.from} to ${search.to}
Date: ${search.date}
Bus: ${bus.operator} (${bus.type})
Time: ${bus.depart} - ${bus.arrive}
${passengerLines}
Total: ${money(booking.total_amount)}
Booking Status: ${booking.booking_status || booking.status || "confirmed"}
Payment Status: ${booking.payment_status || "success"}

This is a demonstration ticket. No real payment was collected.`;

    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Travio-${booking.booking_reference}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const reference = booking?.booking_reference || "CONFIRMED";
  const paymentStatus = booking.payment_status || "DEMO SUCCESSFUL";

  return (
    <main className="inner-page section-wrap confirmation-page">
      <div className="confirmation-mark"><Check size={34} /></div>
      <div className="section-kicker">BOOKING CONFIRMED / {reference}</div>
      <h1>YOU'RE GOING<br /><em>PLACES.</em></h1>
      <p className="confirmation-copy">
        Your next chapter is on the calendar. Here's your ticket — keep it close.
      </p>

      <div className="digital-ticket">
        <div className="ticket-top">
          <Brand onClick={onHome} />
          <span>DEMO TICKET · {reference}</span>
        </div>

        <div className="ticket-route">
          <div>
            <span>FROM</span>
            <strong>{search.from}</strong>
            <b>{bus.depart}</b>
          </div>

          <div className="ticket-route-mid">
            <Route />
            <span>{bus.duration}</span>
          </div>

          <div>
            <span>TO</span>
            <strong>{search.to}</strong>
            <b>{bus.arrive}</b>
          </div>
        </div>

        <div className="ticket-divider"><i /><span>✳</span><i /></div>

        <div className="ticket-info">
          <div><span>BOOKING REFERENCE</span><b>{reference}</b></div>
          <div><span>DATE</span><b>{formatDate(search.date)}</b></div>
          <div><span>BUS</span><b>{bus.operator}</b></div>
          <div><span>SEATS</span><b>{selected.map((s) => s.seat_number).join(", ")}</b></div>
          <div>
            <span>PASSENGERS</span>
            <b>{passengers.map((p) => p.name).join(", ")}</b>
          </div>
          <div><span>PAYMENT</span><b className="paid-label">{String(paymentStatus).toUpperCase()}</b></div>
          <div><span>TOTAL PAID</span><b>{money(booking.total_amount)}</b></div>
        </div>

        <div className="ticket-bottom">
          <span>TRAVIO / GOOD TRIPS. NO BAD SURPRISES.</span>
          <div className="barcode">▥▥▥▥▥▥▥▥▥▥▥▥</div>
        </div>
      </div>

      <div className="confirmation-actions">
        <button className="primary-button" onClick={downloadTicket}>
          <Download size={17} /> Download ticket
        </button>
        <button className="secondary-button" onClick={onHome}>
          Back to home <ArrowUpRight size={17} />
        </button>
      </div>

      <p className="demo-note">
        Demonstration only: the booking is saved in the Travio database. No real payment was processed.
      </p>
    </main>
  );
}

/* ------------------------------- BOOKINGS --------------------------- */

function Bookings({ bookings, onHome, loading, error }) {
  return (
    <main className="inner-page section-wrap">
      <div className="section-kicker">YOUR TRAVIO / ACCOUNT</div>

      <div className="page-title-row">
        <div>
          <h1>Your trips.<br /><em>Your stories.</em></h1>
          <p>Every journey, all in one place.</p>
        </div>
        <button className="primary-button" onClick={onHome}>
          Find a bus <ArrowUpRight />
        </button>
      </div>

      {loading && <p className="small-note">Loading your bookings...</p>}

      {error && <div className="empty-state"><p>{error}</p></div>}

      {!loading && !error && bookings.length === 0 && (
        <div className="empty-state bookings-empty">
          <Ticket size={36} />
          <h3>No journeys yet.</h3>
          <p>Your next adventure is one search away.</p>
          <button className="primary-button" onClick={onHome}>
            Explore routes <ArrowRight size={16} />
          </button>
        </div>
      )}

      {!loading && !error && bookings.length > 0 && (
        <div className="saved-bookings">
          {bookings.map((b) => (
            <article className="saved-booking" key={b.booking_id}>
              <div className="saved-booking-id">
                TRAVIO TICKET / {b.booking_reference}
              </div>

              <div className="saved-booking-route">
                <div>
                  <span>TRIP ID</span>
                  <strong>#{b.trip_id}</strong>
                  <b>{formatDate(b.created_at)}</b>
                </div>
                <ArrowRight />
                <div>
                  <span>BOOKING</span>
                  <strong>{b.booking_reference}</strong>
                  <b>{String(b.status || "pending").toUpperCase()}</b>
                </div>
              </div>

              <div className="saved-booking-meta">
                <span>Booked: {formatDate(b.created_at)}</span>
                <span>Trip ID: {b.trip_id}</span>
                <strong>{money(b.total_amount)}</strong>
              </div>

              <span className="demo-status">
                <Check size={13} /> {String(b.status || "BOOKED").toUpperCase()}
              </span>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}

/* -------------------------------- ABOUT ----------------------------- */

function About({ onHome }) {
  return (
    <main className="inner-page section-wrap about-page">
      <div className="section-kicker">A LITTLE ABOUT US / 04</div>
      <h1>THE ROAD IS<br /><em>THE REASON.</em></h1>

      <div className="about-visual">
        <BusIllustration />
        <div className="about-stamp">MADE FOR<br />THE MILES<br /><b>✳</b></div>
      </div>

      <div className="about-copy">
        <h2>Travel should feel<br /><em>like possibility.</em></h2>
        <p>
          Travio is a bus-booking experience built around a simple idea:
          getting there should be easier. Find the route, understand the
          details, choose your seat and keep your plans together — without the noise.
        </p>
        <p>
          Travio is a cloud-computing project prototype powered by a
          React frontend, FastAPI backend and PostgreSQL database.
        </p>
        <button className="primary-button" onClick={onHome}>
          Find your next ride <ArrowUpRight />
        </button>
      </div>
    </main>
  );
}

/* -------------------------------- APP -------------------------------- */

export default function App() {
  const [theme, setTheme] = useState("light");
  const [page, setPage] = useState("home");

  const [search, setSearch] = useState({
    from: "Bhubaneswar",
    to: "Kolkata",
    date: toLocalDateInput(new Date(Date.now() + 86400000)),
    passengers: "1 passenger"
  });

  const [bus, setBus] = useState(null);
  const [seats, setSeats] = useState([]);
  const [selected, setSelected] = useState([]);

  const [passengers, setPassengers] = useState([]);
  const [contact, setContact] = useState({
    name: "",
    phone: "",
    email: ""
  });

  const [token, setToken] = useState(
    () => localStorage.getItem("travio_token") || ""
  );

  const [bookings, setBookings] = useState([]);
  const [booking, setBooking] = useState(null);

  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");
  const [paymentError, setPaymentError] = useState("");
  const [paying, setPaying] = useState(false);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [bookingsError, setBookingsError] = useState("");

  const [authReturnPage, setAuthReturnPage] = useState("home");
  const [scrollToRoutes, setScrollToRoutes] = useState(false);

  const isLoggedIn = Boolean(token);

  useEffect(() => {
    if (page === "home" && scrollToRoutes) {
      document.getElementById("routes")?.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });
      setScrollToRoutes(false);
    }
  }, [page, scrollToRoutes]);

  const changePage = (nextPage) => {
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const goToRoutes = () => {
    setScrollToRoutes(true);
    setPage("home");
  };

  const startSearch = (data) => {
    setSearch(data);
    changePage("results");
  };

  const chooseBus = (chosenBus) => {
    setBus(chosenBus);
    setSelected([]);
    setSeats([]);

    const passengerCount = Number.parseInt(search.passengers, 10) || 1;

    setPassengers(
      Array.from({ length: passengerCount }, () => ({
        name: "",
        age: "",
        gender: ""
      }))
    );

    setContact({ name: "", phone: "", email: "" });
    setBooking(null);
    setPaymentError("");
    changePage("seats");
  };

  const loadBookings = async (authToken = token) => {
    if (!authToken) return;

    setBookingsLoading(true);
    setBookingsError("");

    try {
      const data = await apiRequest("/bookings/my", {}, authToken);
      setBookings(Array.isArray(data) ? data : []);
    } catch (err) {
      setBookingsError(err.message);

      const message = err.message.toLowerCase();

      if (
        message.includes("token") ||
        message.includes("credential") ||
        message.includes("unauthorized") ||
        message.includes("not authenticated")
      ) {
        localStorage.removeItem("travio_token");
        setToken("");
        setBookings([]);
      }
    } finally {
      setBookingsLoading(false);
    }
  };

  const handleLogin = async (form) => {
    setAuthLoading(true);
    setAuthError("");

    try {
      const data = await apiRequest("/users/login", {
        method: "POST",
        body: JSON.stringify(form)
      });

      if (!data.access_token) {
        throw new Error("The server did not return an access token.");
      }

      localStorage.setItem("travio_token", data.access_token);
      setToken(data.access_token);

      await loadBookings(data.access_token);
      changePage(authReturnPage);
    } catch (err) {
      setAuthError(err.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleRegister = async (form) => {
    setAuthLoading(true);
    setAuthError("");

    try {
      await apiRequest("/users/register", {
        method: "POST",
        body: JSON.stringify(form)
      });

      const loginData = await apiRequest("/users/login", {
        method: "POST",
        body: JSON.stringify({
          email: form.email,
          password: form.password
        })
      });

      if (!loginData.access_token) {
        throw new Error(
          "Account created, but login did not return a token. Please sign in."
        );
      }

      localStorage.setItem("travio_token", loginData.access_token);
      setToken(loginData.access_token);

      setContact({
        name: form.full_name,
        phone: form.phone,
        email: form.email
      });

      await loadBookings(loginData.access_token);
      changePage(authReturnPage);
    } catch (err) {
      setAuthError(err.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const continueToPayment = () => {
    if (!token) {
      setAuthReturnPage("payment");
      setAuthError("");
      changePage("auth");
      return;
    }

    changePage("payment");
  };

  const completeBooking = async (paymentMethod) => {
    if (!token) {
      setAuthReturnPage("payment");
      changePage("auth");
      return;
    }

    if (!bus || !bus.tripId || !selected.length) {
      setPaymentError("Your trip or selected seats are missing.");
      return;
    }

    if (
      passengers.length !== selected.length ||
      selected.some((seat) => !seat || !seat.seat_id)
    ) {
      setPaymentError("Passenger details must match the selected seats.");
      return;
    }

    if (
      passengers.some((p) =>
        !p.name?.trim() ||
        !p.age ||
        !p.gender
      )
    ) {
      setPaymentError("Please complete all passenger details.");
      return;
    }

    if (
      !contact.name.trim() ||
      !contact.email.trim() ||
      !contact.phone.trim()
    ) {
      setPaymentError("Please complete the booking contact details.");
      return;
    }

    setPaying(true);
    setPaymentError("");

    const bookingPayload = {
      trip_id: bus.tripId,
      contact_name: contact.name.trim(),
      contact_email: contact.email.trim(),
      contact_phone: contact.phone.trim(),
      payment_method: paymentMethod,
      passengers: passengers.map((p, i) => ({
        full_name: p.name.trim(),
        age: Number(p.age),
        gender: p.gender,
        seat_id: selected[i].seat_id
      })),
      simulate_payment_success: true
    };

    try {
      const result = await apiRequest(
        "/bookings",
        {
          method: "POST",
          body: JSON.stringify(bookingPayload)
        },
        token
      );

      if (!result.booking_id || !result.booking_reference) {
        throw new Error(
          "The server response did not contain booking confirmation details."
        );
      }

      setBooking(result);
      await loadBookings(token);
      changePage("confirmation");
    } catch (err) {
      setPaymentError(err.message);
    } finally {
      setPaying(false);
    }
  };

  const openBookings = () => {
    if (!token) {
      setAuthReturnPage("bookings");
      setAuthError("");
      changePage("auth");
      return;
    }

    changePage("bookings");
    loadBookings(token);
  };

  const navigate = (destination) => {
    if (destination === "bookings") {
      openBookings();
      return;
    }

    if (destination === "auth") {
      setAuthReturnPage("home");
      setAuthError("");
    }

    changePage(destination);
  };

  const logout = () => {
    localStorage.removeItem("travio_token");
    setToken("");
    setBookings([]);
    setBookingsError("");
    setAuthError("");
    changePage("home");
  };

  return (
    <div className={`app theme-${theme}`}>
      <Header
        page={page}
        setPage={navigate}
        onRoutes={goToRoutes}
        theme={theme}
        setTheme={setTheme}
        bookings={bookings}
        isLoggedIn={isLoggedIn}
      />

      {page === "home" && (
        <Home onSearch={startSearch} setSearch={setSearch} />
      )}

      {page === "results" && (
        <SearchResults
          search={search}
          onSelect={chooseBus}
          onBack={() => changePage("home")}
        />
      )}

      {page === "seats" && bus && (
        <SeatSelection
          bus={bus}
          selected={selected}
          setSelected={setSelected}
          onContinue={() => {
            if (!selected.length) return;

            setPassengers((prev) =>
              Array.from({ length: selected.length }, (_, i) =>
                prev[i] || { name: "", age: "", gender: "" }
              )
            );

            changePage("passenger");
          }}
          onBack={() => changePage("results")}
          seats={seats}
          setSeats={setSeats}
        />
      )}

      {page === "passenger" && bus && (
        <PassengerDetails
          bus={bus}
          search={search}
          selected={selected}
          onContinue={continueToPayment}
          onBack={() => changePage("seats")}
          passengers={passengers}
          setPassengers={setPassengers}
          contact={contact}
          setContact={setContact}
        />
      )}

      {page === "payment" && bus && (
        <Payment
          bus={bus}
          search={search}
          selected={selected}
          onPay={completeBooking}
          onBack={() => changePage("passenger")}
          paying={paying}
          paymentError={paymentError}
          token={token}
        />
      )}

      {page === "auth" && (
        <AuthPage
          onLogin={handleLogin}
          onRegister={handleRegister}
          onBack={() => changePage(
            authReturnPage === "payment" ? "passenger" : "home"
          )}
          authError={authError}
          loading={authLoading}
        />
      )}

      {page === "confirmation" && booking && bus && (
        <Confirmation
          bus={bus}
          search={search}
          selected={selected}
          passengers={passengers}
          booking={booking}
          onHome={() => changePage("home")}
        />
      )}

      {page === "bookings" && (
        <>
          <Bookings
            bookings={bookings}
            onHome={() => changePage("home")}
            loading={bookingsLoading}
            error={bookingsError}
          />
          {isLoggedIn && (
            <div className="section-wrap">
              <button className="text-button" onClick={logout}>
                Sign out
              </button>
            </div>
          )}
        </>
      )}

      {page === "about" && <About onHome={() => changePage("home")} />}

      <footer className="site-footer">
        <div className="footer-top">
          <Brand onClick={() => changePage("home")} />
          <p>GOOD TRIPS.<br /><em>NO BAD SURPRISES.</em></p>
          <button className="footer-top-button" onClick={() => changePage("home")}>
            Back to the beginning <ArrowUpRight />
          </button>
        </div>

        <div className="footer-bottom">
          <span>© 2026 TRAVIO · A CLOUD COMPUTING PROJECT</span>
          <span>MADE FOR THE MILES <b>✳</b></span>
          <span>DEMO EXPERIENCE / V1.0</span>
        </div>
      </footer>
    </div>
  );
}