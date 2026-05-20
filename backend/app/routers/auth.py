from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel

# Điều chỉnh đường dẫn import cho khớp với máy bạn nhé
from app.db import get_db 
from app.models import User
from core.security import verify_password, create_access_token

router = APIRouter(prefix="/api/v1/auth", tags=["Authentication"])

class LoginRequest(BaseModel):
    email: str
    password: str

@router.post("/login")
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    # 1. Tìm user trong DB
    user = db.query(User).filter(User.email == payload.email).first()
    
    # 2. Kiểm tra mật khẩu (so sánh pass người dùng nhập với mã băm trong DB)
    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Email hoặc mật khẩu không đúng.")

    # 3. Mật khẩu đúng -> Tạo vé JWT thật
    access_token = create_access_token(data={"sub": user.username})
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "name": user.username,
            "email": user.email,
            "role": user.role,
        }
    }