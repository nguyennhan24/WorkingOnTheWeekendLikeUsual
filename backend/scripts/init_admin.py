import os
import sys

# Thêm thư mục backend vào sys.path để có thể import app
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.append(BASE_DIR)

from sqlalchemy.orm import Session
from app.db import SessionLocal, engine
from app.models import User, Base
import bcrypt

def get_password_hash(password: str) -> str:
    pwd_bytes = password.encode('utf-8')
    salt = bcrypt.gensalt()
    hashed_password = bcrypt.hashpw(pwd_bytes, salt)
    return hashed_password.decode('utf-8')

def init_db():
    db = SessionLocal()
    
    # Kiểm tra xem admin đã tồn tại chưa
    admin = db.query(User).filter(User.username == "admin").first()
    if not admin:
        print("Tạo tài khoản admin mặc định...")
        admin_user = User(
            username="admin",
            email="admin@example.com",
            hashed_password=get_password_hash("admin123"), # Đổi password nếu cần
            role="admin"
        )
        db.add(admin_user)
        db.commit()
        db.refresh(admin_user)
        print("Đã tạo tài khoản admin thành công (username: admin, password: admin123)")
    else:
        print("Tài khoản admin đã tồn tại.")
        
    db.close()

if __name__ == "__main__":
    print("Bắt đầu khởi tạo database scripts...")
    init_db()
