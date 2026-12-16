from sqlalchemy import (
    BigInteger,
    Column,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    String,
    func,
)
from sqlalchemy.orm import relationship

from app.database import Base


class User(Base):
    __tablename__ = "users"

    user_id = Column(BigInteger, primary_key=True)
    full_name = Column(String(100), nullable=False)
    email = Column(String(255), unique=True, nullable=False)
    phone = Column(String(20), unique=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    bookings = relationship("Booking", back_populates="user")


class Bus(Base):
    __tablename__ = "buses"

    bus_id = Column(BigInteger, primary_key=True)
    bus_name = Column(String(100), nullable=False)
    operator_name = Column(String(100), nullable=False)
    registration_number = Column(String(50), unique=True, nullable=False)
    bus_type = Column(String(50), nullable=False)

    seats = relationship("BusSeat", back_populates="bus")
    trips = relationship("Trip", back_populates="bus")


class City(Base):
    __tablename__ = "cities"

    city_id = Column(BigInteger, primary_key=True)
    city_name = Column(String(100), unique=True, nullable=False)


class Route(Base):
    __tablename__ = "routes"

    route_id = Column(BigInteger, primary_key=True)
    origin_city_id = Column(BigInteger, ForeignKey("cities.city_id"), nullable=False)
    destination_city_id = Column(BigInteger, ForeignKey("cities.city_id"), nullable=False)

    origin_city = relationship("City", foreign_keys=[origin_city_id])
    destination_city = relationship("City", foreign_keys=[destination_city_id])
    trips = relationship("Trip", back_populates="route")


class Trip(Base):
    __tablename__ = "trips"

    trip_id = Column(BigInteger, primary_key=True)
    bus_id = Column(BigInteger, ForeignKey("buses.bus_id"), nullable=False)
    route_id = Column(BigInteger, ForeignKey("routes.route_id"), nullable=False)
    departure_time = Column(DateTime(timezone=True), nullable=False)
    arrival_time = Column(DateTime(timezone=True), nullable=False)
    base_fare = Column(Numeric(10, 2), nullable=False)
    status = Column(String(20), nullable=False, default="available")

    bus = relationship("Bus", back_populates="trips")
    route = relationship("Route", back_populates="trips")


class BusSeat(Base):
    __tablename__ = "bus_seats"

    seat_id = Column(BigInteger, primary_key=True)
    bus_id = Column(BigInteger, ForeignKey("buses.bus_id"), nullable=False)
    seat_number = Column(String(10), nullable=False)
    seat_type = Column(String(20), nullable=False)

    bus = relationship("Bus", back_populates="seats")


class Booking(Base):
    __tablename__ = "bookings"

    booking_id = Column(BigInteger, primary_key=True)
    booking_reference = Column(String(30), unique=True, nullable=False)
    user_id = Column(BigInteger, ForeignKey("users.user_id"), nullable=False)
    trip_id = Column(BigInteger, ForeignKey("trips.trip_id"), nullable=False)
    contact_name = Column(String(100), nullable=False)
    contact_email = Column(String(150), nullable=False)
    contact_phone = Column(String(20), nullable=False)
    total_amount = Column(Numeric(10, 2), nullable=False)
    status = Column(String(20), nullable=False, default="pending")
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="bookings")
    trip = relationship("Trip")
    passengers = relationship("Passenger", back_populates="booking")
    booked_seats = relationship("BookingSeat", back_populates="booking")
    payments = relationship("Payment", back_populates="booking")


class Passenger(Base):
    __tablename__ = "passengers"

    passenger_id = Column(BigInteger, primary_key=True)
    booking_id = Column(BigInteger, ForeignKey("bookings.booking_id"), nullable=False)
    full_name = Column(String(100), nullable=False)
    age = Column(Integer, nullable=False)
    gender = Column(String(20), nullable=False)

    booking = relationship("Booking", back_populates="passengers")
    booking_seat = relationship("BookingSeat", back_populates="passenger", uselist=False)


class BookingSeat(Base):
    __tablename__ = "booking_seats"

    booking_seat_id = Column(BigInteger, primary_key=True)
    booking_id = Column(BigInteger, ForeignKey("bookings.booking_id"), nullable=False)
    trip_id = Column(BigInteger, ForeignKey("trips.trip_id"), nullable=False)
    bus_id = Column(BigInteger, ForeignKey("buses.bus_id"), nullable=False)
    seat_id = Column(BigInteger, ForeignKey("bus_seats.seat_id"), nullable=False)
    passenger_id = Column(BigInteger, ForeignKey("passengers.passenger_id"), nullable=False)
    fare = Column(Numeric(10, 2), nullable=False)
    status = Column(String(20), nullable=False, default="booked")

    __table_args__ = (
        Index(
            "unique_active_trip_seat",
            "trip_id",
            "seat_id",
            unique=True,
            postgresql_where=(status == "booked"),
        ),
    )

    booking = relationship("Booking", back_populates="booked_seats")
    passenger = relationship("Passenger", back_populates="booking_seat")


class Payment(Base):
    __tablename__ = "payments"

    payment_id = Column(BigInteger, primary_key=True)
    booking_id = Column(BigInteger, ForeignKey("bookings.booking_id"), nullable=False)
    amount = Column(Numeric(10, 2), nullable=False)
    payment_method = Column(String(30), nullable=False)
    transaction_reference = Column(String(100), unique=True)
    status = Column(String(20), nullable=False, default="pending")
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    paid_at = Column(DateTime(timezone=True))

    booking = relationship("Booking", back_populates="payments")