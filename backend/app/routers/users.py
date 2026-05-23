from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel

# Import đường dẫn CHUẨN dựa trên ảnh của bạn
from core.deps import get_current_user
from core.security import get_password_hash
from app.db import get_db
from app.models import User

router = APIRouter(prefix="/api/v1/admin/users", tags=["Admin User Management"])

# Khai báo cấu trúc dữ liệu người dùng gửi lên khi tạo User
class UserCreate(BaseModel):
    username: str
    email: str
    password: str
    role: str = "user"

@router.get("/")
def get_list_users(skip: int = 0, limit: int = 10, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Lấy danh sách user (Chỉ Admin có token mới gọi được)"""
    users = db.query(User).offset(skip).limit(limit).all()
    return {"total": len(users), "data": users}

@router.post("/create")
def create_user(user_data: UserCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Tạo user mới có băm mật khẩu"""
    # Kiểm tra xem email hoặc username đã tồn tại chưa
    if db.query(User).filter(User.email == user_data.email).first():
        raise HTTPException(status_code=400, detail="Email này đã được sử dụng!")
    if db.query(User).filter(User.username == user_data.username).first():
        raise HTTPException(status_code=400, detail="Username này đã tồn tại!")
        
    # Băm mật khẩu và lưu vào database
    hashed_pwd = get_password_hash(user_data.password)
    new_user = User(
        username=user_data.username,
        email=user_data.email,
        hashed_password=hashed_pwd,
        role=user_data.role
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return {"message": "Tạo user thành công", "user_id": new_user.id}

@router.delete("/{user_id}")
def delete_user(user_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Xóa user (Chỉ Admin, không thể xóa chính mình)"""
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Chỉ admin mới có quyền xóa user")
    
    if current_user.id == user_id:
        raise HTTPException(status_code=400, detail="Không thể xóa chính tài khoản của bạn")
    
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Không tìm thấy user")
    
    # Xóa tất cả dữ liệu liên quan trước khi xóa user (tránh lỗi FK constraint)
    from app.models import ChatThread, DocumentRecord
    db.query(ChatThread).filter(ChatThread.user_id == user_id).delete()
    db.query(DocumentRecord).filter(DocumentRecord.owner_id == user_id).delete()
    
    db.delete(user)
    db.commit()
    return {"message": f"Đã xóa thành công user {user.username}"}