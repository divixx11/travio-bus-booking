from pydantic import BaseModel, ConfigDict, EmailStr, Field


class UserRegister(BaseModel):
    full_name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    phone: str = Field(min_length=7, max_length=20)
    password: str = Field(min_length=8, max_length=128)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserResponse(BaseModel):
    user_id: int    
    full_name: str
    email: EmailStr
    phone: str

    model_config = ConfigDict(from_attributes=True)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class PassengerCreate(BaseModel):
    full_name: str = Field(min_length=2, max_length=100)
    age: int = Field(ge=1, le=120)
    gender: str = Field(min_length=1, max_length=20)
    seat_id: int


class BookingCreate(BaseModel):
    trip_id: int
    contact_name: str = Field(min_length=2, max_length=100)
    contact_email: EmailStr
    contact_phone: str = Field(min_length=7, max_length=20)
    payment_method: str = Field(min_length=2, max_length=30)
    passengers: list[PassengerCreate] = Field(min_length=1)

    # Development/demo only: lets us test payment failure.
    simulate_payment_success: bool = True