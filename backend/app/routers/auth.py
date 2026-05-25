from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel

# Điều chỉnh đường dẫn import cho khớp với máy bạn nhé
from app.db import get_db 
from app.models import User
from core.security import verify_password, create_access_token, get_password_hash

router = APIRouter(prefix="/api/v1/auth", tags=["Authentication"])

class LoginRequest(BaseModel):
    email: str
    password: str

class RegisterRequest(BaseModel):
    username: str
    email: str
    password: str

@router.post("/register")
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    # Convert email to lowercase to prevent case-sensitive login bugs
    email_lower = payload.email.lower()
    
    # Kiểm tra xem email đã tồn tại chưa
    if db.query(User).filter(User.email == email_lower).first():
        raise HTTPException(status_code=400, detail="Email này đã được sử dụng!")
    if db.query(User).filter(User.username == payload.username).first():
        raise HTTPException(status_code=400, detail="Username này đã tồn tại!")
        
    hashed_pwd = get_password_hash(payload.password)
    # Tạo mới User
    new_user = User(
        username=payload.username,
        email=email_lower,
        hashed_password=hashed_pwd,
        role="user"
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    
    access_token = create_access_token(data={"sub": new_user.username})
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "id": new_user.id,
            "name": new_user.username,
            "email": new_user.email,
            "role": new_user.role,
            "display_name": new_user.display_name,
            "theme": new_user.theme
        }
    }

@router.post("/login")
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    # Support login with both email and username
    login_input = payload.email.strip().lower()
    
    # 1. Tìm user trong DB - thử bằng email trước, rồi thử username
    user = db.query(User).filter(User.email == login_input).first()
    if not user:
        user = db.query(User).filter(User.username == login_input).first()
    
    # 2. Kiểm tra mật khẩu (so sánh pass người dùng nhập với mã băm trong DB)
    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Email/username hoặc mật khẩu không đúng.")

    access_token = create_access_token(data={"sub": user.username})
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "name": user.username,
            "email": user.email,
            "role": user.role,
            "display_name": user.display_name,
            "theme": user.theme
        }
    }