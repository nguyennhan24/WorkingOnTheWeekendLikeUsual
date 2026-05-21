from app.db import SessionLocal
from app.models import User
from core.security import get_password_hash

def create_default_admin():
    db = SessionLocal()
    try:
        admin_email = "admin@example.com"
        admin = db.query(User).filter(User.email == admin_email).first()
        if not admin:
            print("Creating default admin user...")
            hashed_pwd = get_password_hash("admin123")
            new_admin = User(
                username="admin",
                email=admin_email,
                hashed_password=hashed_pwd,
                role="admin"
            )
            db.add(new_admin)
            db.commit()
            print("Default admin created successfully!")
            print("Email: admin@example.com")
            print("Password: admin123")
        else:
            print("Admin user already exists.")
            print("Email: admin@example.com")
            print("Password: admin123")
    except Exception as e:
        print(f"Error creating admin: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    create_default_admin()
