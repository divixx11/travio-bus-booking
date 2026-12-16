import os
import secrets
from datetime import date, datetime, time, timedelta, timezone
from decimal import Decimal

from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, ConfigDict
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, aliased

from app.auth import (
    create_access_token,
    hash_password,
    verify_access_token,
    verify_password,
)
from app.database import get_db
from app.models import (
    Booking,
    BookingSeat,
    Bus,
    BusSeat,
    City,
    Passenger,
    Payment,
    Route,
    Trip,
    User,
)
from app.schemas import (
    BookingCreate,
    TokenResponse,
    UserLogin,
    UserRegister,
    UserResponse,
)

app = FastAPI(
    title="Travio API",
    description="Backend for Travio Bus Ticketing System",
    version="1.0.0",
)

# -------------------- CORS Configuration --------------------
raw_frontend_urls = os.getenv("FRONTEND_URL", "")
allowed_origins = [
    url.strip().rstrip("/")
    for url in raw_frontend_urls.split(",")
    if url.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# -------------------- Response Schemas --------------------
class TripResponse(BaseModel):
    trip_id: int
    bus_name: str
    operator_name: str
    origin: str
    destination: str
    departure_time: datetime
    arrival_time: datetime
    base_fare: Decimal
    status: str

    model_config = ConfigDict(from_attributes=True)


class SeatResponse(BaseModel):
    seat_id: int
    seat_number: str
    seat_type: str
    is_available: bool

    model_config = ConfigDict(from_attributes=True)


# -------------------- General & Fleet Routes --------------------
@app.get("/")
def home():
    return {"message": "Welcome to Travio API"}


@app.get("/buses")
def get_buses(db: Session = Depends(get_db)):
    return db.scalars(select(Bus)).all()


# -------------------- Trip & Seat Discovery --------------------
@app.get("/trips/search", response_model=list[TripResponse])
def search_trips(
    origin: str,
    destination: str,
    travel_date: date,
    db: Session = Depends(get_db),
):
    ist = timezone(timedelta(hours=5, minutes=30))
    start_time = datetime.combine(travel_date, time.min, tzinfo=ist)
    end_time = start_time + timedelta(days=1)

    origin_city = aliased(City)
    destination_city = aliased(City)

    statement = (
        select(
            Trip.trip_id,
            Bus.bus_name,
            Bus.operator_name,
            origin_city.city_name.label("origin"),
            destination_city.city_name.label("destination"),
            Trip.departure_time,
            Trip.arrival_time,
            Trip.base_fare,
            Trip.status,
        )
        .join(Bus, Trip.bus_id == Bus.bus_id)
        .join(Route, Trip.route_id == Route.route_id)
        .join(origin_city, Route.origin_city_id == origin_city.city_id)
        .join(
            destination_city,
            Route.destination_city_id == destination_city.city_id,
        )
        .where(
            origin_city.city_name.ilike(origin.strip()),
            destination_city.city_name.ilike(destination.strip()),
            Trip.departure_time >= start_time,
            Trip.departure_time < end_time,
            Trip.status == "available",
        )
        .order_by(Trip.departure_time)
    )

    results = db.execute(statement).mappings().all()
    return [dict(row) for row in results]


@app.get("/trips/{trip_id}/seats", response_model=list[SeatResponse])
def get_available_seats(
    trip_id: int,
    db: Session = Depends(get_db),
):
    trip = db.get(Trip, trip_id)

    if trip is None:
        raise HTTPException(
            status_code=404,
            detail="Trip not found",
        )

    all_seats = db.scalars(
        select(BusSeat)
        .where(BusSeat.bus_id == trip.bus_id)
        .order_by(BusSeat.seat_number)
    ).all()

    booked_seat_ids = set(
        db.scalars(
            select(BookingSeat.seat_id).where(
                BookingSeat.trip_id == trip_id,
                BookingSeat.status == "booked",
            )
        ).all()
    )

    return [
        {
            "seat_id": seat.seat_id,
            "seat_number": seat.seat_number,
            "seat_type": seat.seat_type,
            "is_available": seat.seat_id not in booked_seat_ids,
        }
        for seat in all_seats
    ]


# -------------------- User Authentication Routes --------------------
@app.post("/users/register", response_model=UserResponse, status_code=201)
def register_user(
    data: UserRegister,
    db: Session = Depends(get_db),
):
    user = User(
        full_name=data.full_name.strip(),
        email=str(data.email).lower().strip(),
        phone=data.phone.strip(),
        password_hash=hash_password(data.password),
    )

    db.add(user)

    try:
        db.commit()
        db.refresh(user)
    except IntegrityError as exc:
        db.rollback()

        print("\n========== TRAVIO REGISTRATION ERROR ==========")
        print("DATABASE ERROR:", repr(exc.orig))
        print("===============================================\n")

        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email or phone already registered",
        )

    return user


@app.post("/users/login", response_model=TokenResponse)
def login_user(
    data: UserLogin,
    db: Session = Depends(get_db),
):
    statement = select(User).where(
        User.email == str(data.email).lower().strip()
    )

    user = db.scalar(statement)

    if not user or not verify_password(data.password, user.password_hash):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password",
        )

    token = create_access_token(user.user_id)

    return {
        "access_token": token,
        "token_type": "bearer",
    }


# -------------------- Auth Dependency --------------------
security = HTTPBearer()


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db),
) -> User:
    user_id = verify_access_token(credentials.credentials)

    if user_id is None:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired token",
        )

    user = db.scalar(
        select(User).where(User.user_id == user_id)
    )

    if user is None:
        raise HTTPException(
            status_code=401,
            detail="User not found",
        )

    return user


# -------------------- Booking & Payment Routes --------------------
@app.post("/bookings", status_code=status.HTTP_201_CREATED)
def create_booking(
    data: BookingCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    # Lock the trip row to serialize concurrent seat bookings on the same trip
    trip = db.scalar(
        select(Trip)
        .where(Trip.trip_id == data.trip_id)
        .with_for_update()
    )
    if trip is None or trip.status != "available":
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Trip not found or unavailable",
        )

    if not data.passengers:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="At least one passenger is required",
        )

    requested_seat_ids = [p.seat_id for p in data.passengers]
    if len(requested_seat_ids) != len(set(requested_seat_ids)):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Duplicate seat_id values in request",
        )

    valid_seats = db.scalars(
        select(BusSeat).where(
            BusSeat.bus_id == trip.bus_id,
            BusSeat.seat_id.in_(requested_seat_ids),
        )
    ).all()

    if len(valid_seats) != len(requested_seat_ids):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="One or more seats do not belong to this bus",
        )

    already_booked = db.scalar(
        select(BookingSeat.booking_seat_id).where(
            BookingSeat.trip_id == trip.trip_id,
            BookingSeat.seat_id.in_(requested_seat_ids),
            BookingSeat.status == "booked",
        )
    )
    if already_booked is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="One or more selected seats are already booked",
        )

    total_amount = trip.base_fare * len(data.passengers)
    booking_reference = f"TRV-{secrets.token_hex(4).upper()}"
    now = datetime.now(timezone.utc)

    booking = Booking(
        booking_reference=booking_reference,
        user_id=current_user.user_id,
        trip_id=trip.trip_id,
        contact_name=data.contact_name.strip(),
        contact_email=str(data.contact_email).lower().strip(),
        contact_phone=data.contact_phone.strip(),
        total_amount=total_amount,
        status="confirmed" if data.simulate_payment_success else "failed",
    )
    db.add(booking)
    db.flush()

    for passenger_data in data.passengers:
        passenger = Passenger(
            booking_id=booking.booking_id,
            full_name=passenger_data.full_name.strip(),
            age=passenger_data.age,
            gender=passenger_data.gender.strip(),
        )
        db.add(passenger)
        db.flush()

        booking_seat = BookingSeat(
            booking_id=booking.booking_id,
            trip_id=trip.trip_id,
            bus_id=trip.bus_id,
            seat_id=passenger_data.seat_id,
            passenger_id=passenger.passenger_id,
            fare=trip.base_fare,
            status="booked" if data.simulate_payment_success else "cancelled",
        )
        db.add(booking_seat)

    payment = Payment(
        booking_id=booking.booking_id,
        amount=total_amount,
        payment_method=data.payment_method.strip(),
        transaction_reference=f"PAY-{secrets.token_hex(6).upper()}",
        status="success" if data.simulate_payment_success else "failed",
        paid_at=now if data.simulate_payment_success else None,
    )
    db.add(payment)

    try:
        db.commit()
        db.refresh(booking)
    except IntegrityError as exc:
        db.rollback()

        print("\n========== TRAVIO BOOKING ERROR ==========")
        print("DATABASE ERROR:", repr(exc.orig))
        print("==========================================\n")

        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Booking could not be completed. Check backend logs.",
        )

    if not data.simulate_payment_success:
        raise HTTPException(
            status_code=status.HTTP_402_PAYMENT_REQUIRED,
            detail="Payment failed; seats were not reserved",
        )

    return {
        "booking_id": booking.booking_id,
        "booking_reference": booking.booking_reference,
        "status": booking.status,
        "total_amount": booking.total_amount,
        "transaction_reference": payment.transaction_reference,
    }