import os
from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI, Depends
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session, joinedload
from database import get_db, engine
import models

# Create tables if they don't exist
models.Base.metadata.create_all(bind=engine)

from fastapi import Form, UploadFile, File, HTTPException
from typing import List
from azure.storage.blob import ContainerClient
import uuid
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import random
import threading
from html import escape as html_escape
import hmac

ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/gif", "image/webp"}
MAX_UPLOAD_SIZE = 5 * 1024 * 1024  # 5 MB

import re
def validate_password(password: str):
    """Enforce minimum password requirements"""
    if len(password) < 8:
        raise HTTPException(status_code=400, detail="Password must be at least 8 characters!")
    if not re.search(r'[A-Z]', password):
        raise HTTPException(status_code=400, detail="Password must contain at least one uppercase letter!")
    if not re.search(r'[a-z]', password):
        raise HTTPException(status_code=400, detail="Password must contain at least one lowercase letter!")
    if not re.search(r'[0-9]', password):
        raise HTTPException(status_code=400, detail="Password must contain at least one number!")

# ===== GMAIL SMTP CONFIG =====
GMAIL_EMAIL = os.getenv("GMAIL_EMAIL")
GMAIL_APP_PASSWORD = os.getenv("GMAIL_APP_PASSWORD")
STORE_NAME = os.getenv("STORE_NAME", "ApnaStore")

def send_email(to_email: str, subject: str, html_body: str):
    """Send email via Gmail SMTP"""
    msg = MIMEMultipart("alternative")
    msg["From"] = f"{STORE_NAME} <{GMAIL_EMAIL}>"
    msg["To"] = to_email
    msg["Subject"] = subject
    msg.attach(MIMEText(html_body, "html"))
    with smtplib.SMTP("smtp.gmail.com", 587) as server:
        server.starttls()
        server.login(GMAIL_EMAIL, GMAIL_APP_PASSWORD)
        server.sendmail(GMAIL_EMAIL, to_email, msg.as_string())

def send_email_async(to_email: str, subject: str, html_body: str):
    """Send email in a background thread to keep API response fast"""
    threading.Thread(target=send_email, args=(to_email, subject, html_body), daemon=True).start()

# OTP helper functions (stored in database, survives restarts)
def save_otp(db: Session, email: str, otp: str, purpose: str):
    """Save OTP to database, delete old ones for same email+purpose"""
    db.query(models.OTPCode).filter(models.OTPCode.Email == email, models.OTPCode.Purpose == purpose).delete()
    new_otp = models.OTPCode(Email=email, OTP=otp, Purpose=purpose, ExpiresAt=datetime.utcnow() + timedelta(minutes=10))
    db.add(new_otp)
    db.commit()

def get_otp(db: Session, email: str, purpose: str):
    """Get valid OTP from database, returns dict or None"""
    entry = db.query(models.OTPCode).filter(models.OTPCode.Email == email, models.OTPCode.Purpose == purpose).first()
    if not entry:
        return None
    return {"otp": entry.OTP, "expires": entry.ExpiresAt}

def delete_otp(db: Session, email: str, purpose: str):
    """Delete OTP after use"""
    db.query(models.OTPCode).filter(models.OTPCode.Email == email, models.OTPCode.Purpose == purpose).delete()
    db.commit()

# ===== RATE LIMITING (DB-backed, survives restart) =====

def check_rate_limit(db: Session, key: str, max_attempts: int, window_minutes: int):
    """Returns True if rate-limited (too many attempts). Stores in DB."""
    now = datetime.utcnow()
    cutoff = now - timedelta(minutes=window_minutes)
    # Clean old entries
    db.query(models.RateLimitEntry).filter(
        models.RateLimitEntry.Key == key,
        models.RateLimitEntry.AttemptedAt <= cutoff
    ).delete()
    # Count recent attempts
    count = db.query(models.RateLimitEntry).filter(
        models.RateLimitEntry.Key == key,
        models.RateLimitEntry.AttemptedAt > cutoff
    ).count()
    if count >= max_attempts:
        db.commit()
        return True
    # Record this attempt
    db.add(models.RateLimitEntry(Key=key, AttemptedAt=now))
    db.commit()
    return False

def clear_rate_limit(db: Session, key: str):
    """Clear all rate limit entries for a key (e.g. on successful login)."""
    db.query(models.RateLimitEntry).filter(models.RateLimitEntry.Key == key).delete()
    db.commit()

def count_rate_limit(db: Session, key: str, window_minutes: int):
    """Count current attempts for a key within the window."""
    cutoff = datetime.utcnow() - timedelta(minutes=window_minutes)
    return db.query(models.RateLimitEntry).filter(
        models.RateLimitEntry.Key == key,
        models.RateLimitEntry.AttemptedAt > cutoff
    ).count()


CONTAINER_SAS_URL = os.getenv("AZURE_CONTAINER_SAS_URL")

container_client = ContainerClient.from_container_url(CONTAINER_SAS_URL)

import bcrypt as _bcrypt
def get_password_hash(password):
   pwd_bytes = password.encode("utf-8")[:72]
   return _bcrypt.hashpw(pwd_bytes, _bcrypt.gensalt()).decode("utf-8")
def verify_password(plain_password, hashed_password):
   return _bcrypt.checkpw(plain_password.encode("utf-8")[:72], hashed_password.encode("utf-8"))

from datetime import datetime, timedelta
from jose import JWTError, jwt
SECRET_KEY = os.getenv("SECRET_KEY")
ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")
def create_access_token(data: dict):
   to_encode = data.copy()
   expire = datetime.utcnow() + timedelta(minutes=30) # 30 min baad token expire
   to_encode.update({"exp": expire})
   return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm

from jose import JWTError, jwt

# This tells FastAPI where to get the token from (Login endpoint)

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="api/login")

def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):

    credentials_exception = HTTPException(

        status_code=401,

        detail="Please log in or provide a valid token!",

        headers={"WWW-Authenticate": "Bearer"},

    )

    try:

        # Decode token using our SECRET_KEY

        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])

        email: str = payload.get("sub")

        if email is None:

            raise credentials_exception

    except JWTError:

        raise credentials_exception

    user = db.query(models.User).filter(models.User.Email == email).first()

    if user is None:

        raise credentials_exception

    return user
 

app = FastAPI(title="Ankit's Store API")

# Security headers middleware
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request

class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["X-XSS-Protection"] = "1; mode=block"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        return response

app.add_middleware(SecurityHeadersMiddleware)

# 2. CORS setup
app.add_middleware(
   CORSMiddleware,
   allow_origins=os.getenv("CORS_ORIGINS", "http://localhost:3000").split(","),
   allow_credentials=True,
   allow_methods=["*"],  # Allow GET, POST, PUT, DELETE etc.
   allow_headers=["*"],
)
# 3. Your API endpoints below
@app.get("/")
def home():
   return {"message": "API is live!"}
def product_to_dict(product):
   return {
       "ID": product.ID,
       "Name": product.Name,
       "Description": product.Description,
       "BasePrice": float(product.BasePrice) if product.BasePrice else 0,
       "Category": product.Category,
       "Gender": product.Gender or "Unisex",
       "ThumbnailURL": product.ThumbnailURL,
       "Images": [{"ID": img.ID, "ImageURL": img.ImageURL, "SortOrder": img.SortOrder} for img in sorted(product.Images, key=lambda x: x.SortOrder)] if product.Images else [],
       "Variants": [{"ID": v.ID, "Size": v.Size, "Color": v.Color or "", "Stock": v.Stock or 0, "SKU": v.SKU or ""} for v in product.Variants],
       "Sizes": list(set(v.Size for v in product.Variants)),
   }

@app.get("/api/products")
def get_products(db: Session = Depends(get_db)):
   products = db.query(models.Product).options(joinedload(models.Product.Variants), joinedload(models.Product.Images)).all()
   data = [product_to_dict(p) for p in products]
   return JSONResponse(content=data, headers={"Cache-Control": "public, max-age=60, stale-while-revalidate=120"})

@app.get("/api/products/{product_id}")
def get_product(product_id: int, db: Session = Depends(get_db)):
   product = db.query(models.Product).options(joinedload(models.Product.Variants), joinedload(models.Product.Images)).filter(models.Product.ID == product_id).first()
   if not product:
       raise HTTPException(status_code=404, detail="Product not found!")
   return product_to_dict(product)


@app.post("/api/admin/add-product")

async def add_product(

    name: str = Form(...),

    description: str = Form(...),

    price: float = Form(...),

    category: str = Form(...),

    gender: str = Form("Unisex"),

    sizes: str = Form(""),

    stock_map: str = Form("{}"),

    files: List[UploadFile] = File(...),

    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)

):

    if not current_user.IsAdmin:
        raise HTTPException(status_code=403, detail="Only admins can add products!")

    try:

        if len(files) > 10:
            raise HTTPException(status_code=400, detail="Maximum 10 images allowed per product!")

        uploaded_urls = []
        for f in files:
            # Validate file type and size
            if f.content_type not in ALLOWED_IMAGE_TYPES:
                raise HTTPException(status_code=400, detail=f"Only JPEG, PNG, GIF, and WebP images are allowed! Invalid: {f.filename}")
            contents = await f.read()
            if len(contents) > MAX_UPLOAD_SIZE:
                raise HTTPException(status_code=400, detail=f"File too large! Max 5 MB allowed. File: {f.filename}")

            file_extension = f.filename.split(".")[-1].lower()
            if file_extension not in {"jpg", "jpeg", "png", "gif", "webp"}:
                raise HTTPException(status_code=400, detail=f"Invalid file extension: {f.filename}")

            unique_filename = f"{uuid.uuid4()}.{file_extension}"
            blob_client = container_client.get_blob_client(unique_filename)
            blob_client.upload_blob(contents, overwrite=True)
            uploaded_urls.append(blob_client.url)

        # First image is the thumbnail
        thumbnail_url = uploaded_urls[0] if uploaded_urls else ""

        # 2. Save to database

        new_product = models.Product(

            Name=name,

            Description=description,

            BasePrice=price,

            Category=category,

            Gender=gender,

            ThumbnailURL=thumbnail_url,

        )

        db.add(new_product)

        db.commit()

        db.refresh(new_product)

        # Save all images to ProductImages table
        for idx, url in enumerate(uploaded_urls):
            img = models.ProductImage(ProductID=new_product.ID, ImageURL=url, SortOrder=idx)
            db.add(img)
        db.commit()

        # 3. Add variants
        if sizes:
            import json
            stock_data = json.loads(stock_map) if stock_map else {}
            for s in sizes.split(","):
                s = s.strip()
                if s:
                    qty = int(stock_data.get(s, 0))
                    variant = models.ProductVariant(ProductID=new_product.ID, Size=s, Color="", Stock=qty, SKU="")
                    db.add(variant)
            db.commit()

        return {"message": f"Product added successfully by {current_user.Email}!"}

    except HTTPException:
        raise
    except Exception as e:

        raise HTTPException(status_code=500, detail="Failed to add product. Please try again.")

@app.delete("/api/products/{product_id}")
def delete_product(product_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):

    if not current_user.IsAdmin:
        raise HTTPException(status_code=403, detail="Only admins can delete products!")

    product = db.query(models.Product).filter(models.Product.ID == product_id).first()

    if not product:

        raise HTTPException(status_code=404, detail="Product not found!")

    db.delete(product)

    db.commit()

    return {"message": "Product Deleted from the base!"}

@app.put("/api/products/{product_id}")
def update_product(product_id: int, name: str = Form(None), price: float = Form(None), db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
   if not current_user.IsAdmin:
       raise HTTPException(status_code=403, detail="Only admins can update products!")
   # 1. Find the product
   product = db.query(models.Product).filter(models.Product.ID == product_id).first()
   if not product:
       raise HTTPException(status_code=404, detail="Product not found!")
   # 2. Update only the fields that were provided
   if name:
       product.Name = name
   if price:
       product.BasePrice = price
   # 3. Save changes
   db.commit()
   db.refresh(product)
   return {"message": "Product updated successfully!", "product": product}


# --- VARIANT ENDPOINTS ---
from pydantic import BaseModel
from typing import Optional, List
import json

class VariantCreate(BaseModel):
    Size: str
    Color: str = ""
    Stock: int = 0
    SKU: str = ""

class VariantUpdate(BaseModel):
    Size: Optional[str] = None
    Color: Optional[str] = None
    Stock: Optional[int] = None
    SKU: Optional[str] = None

@app.post("/api/products/{product_id}/variants")
def add_variant(product_id: int, variant: VariantCreate, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    if not current_user.IsAdmin:
        raise HTTPException(status_code=403, detail="Admin only!")
    product = db.query(models.Product).filter(models.Product.ID == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found!")
    new_variant = models.ProductVariant(ProductID=product_id, Size=variant.Size, Color=variant.Color, Stock=variant.Stock, SKU=variant.SKU)
    db.add(new_variant)
    db.commit()
    db.refresh(new_variant)
    return {"message": "Variant added!", "ID": new_variant.ID}

@app.put("/api/variants/{variant_id}")
def update_variant(variant_id: int, variant: VariantUpdate, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    if not current_user.IsAdmin:
        raise HTTPException(status_code=403, detail="Admin only!")
    v = db.query(models.ProductVariant).filter(models.ProductVariant.ID == variant_id).first()
    if not v:
        raise HTTPException(status_code=404, detail="Variant not found!")
    if variant.Size is not None:
        v.Size = variant.Size
    if variant.Color is not None:
        v.Color = variant.Color
    if variant.Stock is not None:
        v.Stock = variant.Stock
    if variant.SKU is not None:
        v.SKU = variant.SKU
    db.commit()
    return {"message": "Variant updated!"}

@app.delete("/api/variants/{variant_id}")
def delete_variant(variant_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    if not current_user.IsAdmin:
        raise HTTPException(status_code=403, detail="Admin only!")
    v = db.query(models.ProductVariant).filter(models.ProductVariant.ID == variant_id).first()
    if not v:
        raise HTTPException(status_code=404, detail="Variant not found!")
    db.delete(v)
    db.commit()
    return {"message": "Variant deleted!"}


# --- ORDER ENDPOINTS ---
class OrderItemInput(BaseModel):
    ProductID: int
    ProductName: str
    Size: str = ""
    Qty: int
    Price: float
    ThumbnailURL: str = ""

class PlaceOrderInput(BaseModel):
    FullName: str
    Phone: str
    Address: str
    City: str
    State: str
    Pincode: str
    PaymentMethod: str = "COD"
    PaymentRef: str = ""
    Items: List[OrderItemInput]

@app.post("/api/orders")
def place_order(order_input: PlaceOrderInput, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    if not order_input.Items:
        raise HTTPException(status_code=400, detail="Cart is empty!")

    # COD only allowed when total >= 500
    if order_input.PaymentMethod == "COD":
        quick_total = sum(
            float(db.query(models.Product).filter(models.Product.ID == i.ProductID).first().BasePrice or 0) * i.Qty
            for i in order_input.Items
        )
        if quick_total < 500:
            raise HTTPException(status_code=400, detail="Cash on Delivery is only available for orders above ₹500!")

    # Server-side price lookup — never trust client prices
    total = 0
    verified_prices = {}
    for item in order_input.Items:
        product = db.query(models.Product).filter(models.Product.ID == item.ProductID).first()
        if not product:
            raise HTTPException(status_code=400, detail=f"Product ID {item.ProductID} not found!")
        server_price = float(product.BasePrice)
        verified_prices[item.ProductID] = server_price
        total += server_price * item.Qty

    # Lock variant rows + validate + decrement stock atomically
    for item in order_input.Items:
        if item.Size:
            variant = db.query(models.ProductVariant).filter(
                models.ProductVariant.ProductID == item.ProductID,
                models.ProductVariant.Size == item.Size
            ).with_for_update().first()
            if not variant:
                db.rollback()
                raise HTTPException(status_code=400, detail=f"{item.ProductName} ({item.Size}) is no longer available!")
            if variant.Stock < item.Qty:
                db.rollback()
                raise HTTPException(status_code=400, detail=f"{item.ProductName} ({item.Size}) — only {variant.Stock} left in stock, but you requested {item.Qty}!")
            variant.Stock -= item.Qty

    # Create order
    new_order = models.Order(
        UserID=current_user.ID,
        FullName=order_input.FullName,
        Phone=order_input.Phone,
        Address=order_input.Address,
        City=order_input.City,
        State=order_input.State,
        Pincode=order_input.Pincode,
        PaymentMethod=order_input.PaymentMethod,
        PaymentRef=order_input.PaymentRef,
        TotalAmount=total,
        Status="Payment Pending" if order_input.PaymentMethod == "UPI" else "Placed",
    )
    db.add(new_order)
    db.flush()  # Get order ID without committing

    # Add order items with server-verified prices
    for item in order_input.Items:
        order_item = models.OrderItem(
            OrderID=new_order.ID,
            ProductID=item.ProductID,
            ProductName=item.ProductName,
            Size=item.Size,
            Qty=item.Qty,
            Price=verified_prices[item.ProductID],
            ThumbnailURL=item.ThumbnailURL,
        )
        db.add(order_item)

    db.commit()
    db.refresh(new_order)
    
    # Send order placed email
    items_html = "".join([
        f'<tr><td style="padding:8px;border-bottom:1px solid #f3f4f6;">{html_escape(item.ProductName)} ({html_escape(item.Size)})</td>'
        f'<td style="padding:8px;border-bottom:1px solid #f3f4f6;text-align:center;">{item.Qty}</td>'
        f'<td style="padding:8px;border-bottom:1px solid #f3f4f6;text-align:right;">₹{verified_prices[item.ProductID] * item.Qty:.2f}</td></tr>'
        for item in order_input.Items
    ])
    order_html = f"""
    <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:24px;border:1px solid #e5e7eb;border-radius:16px;">
        <h2 style="color:#7c3aed;">📦 Order Placed!</h2>
        <p>Hi {html_escape(order_input.FullName)},</p>
        <p>Your order has been placed successfully! We'll notify you once it's confirmed.</p>
        <div style="background:#f9fafb;border-radius:12px;padding:16px;margin:16px 0;">
            <p style="margin:0 0 4px;"><b>Order ID:</b> #{new_order.ID}</p>
            <p style="margin:0 0 4px;"><b>Payment:</b> {order_input.PaymentMethod}</p>
            <p style="margin:0;"><b>Status:</b> {new_order.Status}</p>
        </div>
        <table style="width:100%;border-collapse:collapse;">
            <tr style="background:#f3f0ff;"><th style="padding:8px;text-align:left;">Item</th><th style="padding:8px;text-align:center;">Qty</th><th style="padding:8px;text-align:right;">Amount</th></tr>
            {items_html}
            <tr><td colspan="2" style="padding:8px;text-align:right;font-weight:bold;">Total</td><td style="padding:8px;text-align:right;font-weight:bold;color:#7c3aed;">₹{total:.2f}</td></tr>
        </table>
        <div style="background:#f9fafb;border-radius:12px;padding:16px;margin:16px 0;">
            <p style="margin:0 0 4px;font-weight:bold;">Delivery Address:</p>
            <p style="margin:0;color:#6b7280;">{html_escape(order_input.Address)}, {html_escape(order_input.City)}, {html_escape(order_input.State)} — {html_escape(order_input.Pincode)}</p>
        </div>
        <hr style="border:none;border-top:1px solid #e5e7eb;margin:16px 0;">
        <p style="color:#9ca3af;font-size:12px;">Thank you for shopping with {STORE_NAME}!</p>
    </div>
    """
    try:
        send_email_async(current_user.Email, f"{STORE_NAME} — Order #{new_order.ID} Placed!", order_html)
    except Exception:
        pass  # Order placed successfully, email failure is non-critical

    return {"message": "Order placed!", "OrderID": new_order.ID}

@app.get("/api/orders")
def get_orders(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    orders = db.query(models.Order).filter(models.Order.UserID == current_user.ID).order_by(models.Order.CreatedAt.desc()).all()
    return [{
        "ID": o.ID,
        "Status": o.Status,
        "PaymentMethod": o.PaymentMethod,
        "PaymentRef": o.PaymentRef or "",
        "FullName": o.FullName,
        "Phone": o.Phone,
        "Address": o.Address,
        "City": o.City,
        "State": o.State,
        "Pincode": o.Pincode,
        "TotalAmount": float(o.TotalAmount),
        "CreatedAt": str(o.CreatedAt),
        "Items": [{
            "ProductID": i.ProductID,
            "ProductName": i.ProductName,
            "Size": i.Size,
            "Qty": i.Qty,
            "Price": float(i.Price),
            "ThumbnailURL": i.ThumbnailURL,
        } for i in o.Items],
    } for o in orders]

@app.put("/api/orders/{order_id}/cancel")
def cancel_order(order_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    order = db.query(models.Order).filter(models.Order.ID == order_id, models.Order.UserID == current_user.ID).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if order.Status == "Cancelled":
        raise HTTPException(status_code=400, detail="Order is already cancelled")
    if order.Status == "Delivered":
        raise HTTPException(status_code=400, detail="Delivered orders cannot be cancelled")

    # Restore stock for each item
    for item in order.Items:
        if item.Size:
            variant = db.query(models.ProductVariant).filter(
                models.ProductVariant.ProductID == item.ProductID,
                models.ProductVariant.Size == item.Size
            ).first()
            if variant:
                variant.Stock += item.Qty

    order.Status = "Cancelled"
    db.commit()
    return {"message": "Order cancelled and stock restored!"}


@app.put("/api/orders/{order_id}/return")
def return_order(order_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    order = db.query(models.Order).filter(models.Order.ID == order_id, models.Order.UserID == current_user.ID).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if order.Status != "Delivered":
        raise HTTPException(status_code=400, detail="Only delivered orders can be returned")
    order.Status = "Return Requested"
    db.commit()
    # Send return request email
    try:
        return_html = f"""
        <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:24px;border:1px solid #e5e7eb;border-radius:16px;">
            <h2 style="color:#7c3aed;">🔄 Return Requested — Order #{order.ID}</h2>
            <p>Hi {html_escape(order.FullName)},</p>
            <p>Your return request for Order #{order.ID} has been received. We will review and process it shortly.</p>
            <div style="background:#f9fafb;border-radius:12px;padding:16px;margin:16px 0;">
                <p style="margin:0 0 4px;"><b>Order ID:</b> #{order.ID}</p>
                <p style="margin:0;"><b>Status:</b> <span style="color:#7c3aed;font-weight:bold;">Return Requested</span></p>
            </div>
            <hr style="border:none;border-top:1px solid #e5e7eb;margin:16px 0;">
            <p style="color:#9ca3af;font-size:12px;">Thank you for shopping with {STORE_NAME}!</p>
        </div>
        """
        send_email_async(current_user.Email, f"{STORE_NAME} — Order #{order.ID} Return Requested", return_html)
    except Exception:
        pass
    return {"message": "Return request submitted!"}


# --- ADMIN ORDER MANAGEMENT ---
@app.get("/api/admin/orders")
def get_all_orders(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    if not current_user.IsAdmin:
        raise HTTPException(status_code=403, detail="Admin only!")
    orders = db.query(models.Order).order_by(models.Order.CreatedAt.desc()).all()
    return [{
        "ID": o.ID,
        "Status": o.Status,
        "PaymentMethod": o.PaymentMethod,
        "PaymentRef": o.PaymentRef or "",
        "FullName": o.FullName,
        "Phone": o.Phone,
        "Address": o.Address,
        "City": o.City,
        "State": o.State,
        "Pincode": o.Pincode,
        "TotalAmount": float(o.TotalAmount),
        "CreatedAt": str(o.CreatedAt),
        "UserEmail": o.User.Email if o.User else "",
        "Items": [{
            "ProductID": i.ProductID,
            "ProductName": i.ProductName,
            "Size": i.Size,
            "Qty": i.Qty,
            "Price": float(i.Price),
            "ThumbnailURL": i.ThumbnailURL,
        } for i in o.Items],
    } for o in orders]

class UpdateOrderStatus(BaseModel):
    Status: str

@app.put("/api/admin/orders/{order_id}/status")
def update_order_status(order_id: int, body: UpdateOrderStatus, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    if not current_user.IsAdmin:
        raise HTTPException(status_code=403, detail="Admin only!")
    valid_statuses = ["Payment Pending", "Placed", "Confirmed", "Shipped", "Out for Delivery", "Delivered", "Cancelled", "Return Requested", "Returned"]
    if body.Status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Invalid status. Must be one of: {valid_statuses}")
    order = db.query(models.Order).filter(models.Order.ID == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    # If cancelling, restore stock
    if body.Status == "Cancelled" and order.Status != "Cancelled":
        for item in order.Items:
            if item.Size:
                variant = db.query(models.ProductVariant).filter(
                    models.ProductVariant.ProductID == item.ProductID,
                    models.ProductVariant.Size == item.Size
                ).first()
                if variant:
                    variant.Stock += item.Qty

    # If returning, restore stock
    if body.Status == "Returned" and order.Status != "Returned":
        for item in order.Items:
            if item.Size:
                variant = db.query(models.ProductVariant).filter(
                    models.ProductVariant.ProductID == item.ProductID,
                    models.ProductVariant.Size == item.Size
                ).first()
                if variant:
                    variant.Stock += item.Qty

    order.Status = body.Status
    db.commit()

    # Send status update email to user
    status_emoji = {"Confirmed": "✅", "Shipped": "🚚", "Out for Delivery": "🏍️", "Delivered": "🎉", "Cancelled": "❌", "Return Requested": "🔄", "Returned": "↩️"}.get(body.Status, "📦")
    status_msg = {
        "Confirmed": "Great news! Your order has been confirmed and is being prepared.",
        "Shipped": "Your order has been shipped and is on its way!",
        "Out for Delivery": "Your order is out for delivery. It will reach you soon!",
        "Delivered": "Your order has been delivered. Thank you for shopping with us!",
        "Cancelled": "Your order has been cancelled. If you didn't request this, please contact us.",
        "Return Requested": "Your return request has been received. We will process it soon.",
        "Returned": "Your return has been processed and refund will be initiated shortly.",
    }.get(body.Status, f"Your order status has been updated to {body.Status}.")

    items_html = "".join([
        f'<tr><td style="padding:8px;border-bottom:1px solid #f3f4f6;">{html_escape(i.ProductName)} ({html_escape(i.Size)})</td>'
        f'<td style="padding:8px;border-bottom:1px solid #f3f4f6;text-align:center;">{i.Qty}</td>'
        f'<td style="padding:8px;border-bottom:1px solid #f3f4f6;text-align:right;">₹{float(i.Price) * i.Qty:.2f}</td></tr>'
        for i in order.Items
    ])
    status_html = f"""
    <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:24px;border:1px solid #e5e7eb;border-radius:16px;">
        <h2 style="color:#7c3aed;">{status_emoji} Order #{order_id} — {body.Status}</h2>
        <p>Hi {html_escape(order.FullName)},</p>
        <p>{status_msg}</p>
        <div style="background:#f9fafb;border-radius:12px;padding:16px;margin:16px 0;">
            <p style="margin:0 0 4px;"><b>Order ID:</b> #{order.ID}</p>
            <p style="margin:0 0 4px;"><b>Payment:</b> {order.PaymentMethod}</p>
            <p style="margin:0;"><b>Status:</b> <span style="color:#7c3aed;font-weight:bold;">{body.Status}</span></p>
        </div>
        <table style="width:100%;border-collapse:collapse;">
            <tr style="background:#f3f0ff;"><th style="padding:8px;text-align:left;">Item</th><th style="padding:8px;text-align:center;">Qty</th><th style="padding:8px;text-align:right;">Amount</th></tr>
            {items_html}
            <tr><td colspan="2" style="padding:8px;text-align:right;font-weight:bold;">Total</td><td style="padding:8px;text-align:right;font-weight:bold;color:#7c3aed;">₹{float(order.TotalAmount):.2f}</td></tr>
        </table>
        <hr style="border:none;border-top:1px solid #e5e7eb;margin:16px 0;">
        <p style="color:#9ca3af;font-size:12px;">Thank you for shopping with {STORE_NAME}!</p>
    </div>
    """
    try:
        user_email = order.User.Email if order.User else None
        if user_email:
            send_email_async(user_email, f"{STORE_NAME} — Order #{order_id} {body.Status}", status_html)
    except Exception:
        pass  # Status updated, email failure is non-critical

    return {"message": f"Order #{order_id} status updated to {body.Status}"}

 
@app.post("/api/login")
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
   email = form_data.username
   rate_key = f"login:{email}"
   # Check rate limit: 5 failed attempts per 15 min
   current_count = count_rate_limit(db, rate_key, window_minutes=15)
   if current_count >= 5:
       raise HTTPException(status_code=429, detail="Too many login attempts! Try again after 15 minutes.")
   user = db.query(models.User).filter(models.User.Email == email).first()
   if not user or not verify_password(form_data.password, user.HashedPassword):
       # Record failed attempt
       db.add(models.RateLimitEntry(Key=rate_key, AttemptedAt=datetime.utcnow()))
       db.commit()
       remaining = 5 - (current_count + 1)
       raise HTTPException(status_code=400, detail=f"Invalid Credentials. {remaining} attempts left.")
   # Successful login — clear failed attempts
   clear_rate_limit(db, rate_key)
   token = create_access_token(data={"sub": user.Email})
   return {"access_token": token, "token_type": "bearer"}  



@app.post("/api/signup")
def signup(email: str = Form(...), password: str = Form(...), otp: str = Form(...), db: Session = Depends(get_db)):
   try:
       # 0. Validate password strength
       validate_password(password)
       # 1. Verify OTP
       entry = get_otp(db, email, "signup")
       if not entry:
           raise HTTPException(status_code=400, detail="No OTP found. Send OTP first.")
       if datetime.utcnow() > entry["expires"]:
           delete_otp(db, email, "signup")
           raise HTTPException(status_code=400, detail="OTP expired! Request a new one.")
       if not hmac.compare_digest(entry["otp"], otp):
           raise HTTPException(status_code=400, detail="Invalid OTP!")
       # 2. Check if user already exists
       db_user = db.query(models.User).filter(models.User.Email == email).first()
       if db_user:
           raise HTTPException(status_code=400, detail="This email is already registered!")
       # 3. Hash the password
       hashed_pwd = get_password_hash(password)
       # 4. Save to database
       new_user = models.User(Email=email, HashedPassword=hashed_pwd)
       db.add(new_user)
       db.commit()
       delete_otp(db, email, "signup")
       return {"message": "Account created successfully! You can now log in."}
   except HTTPException:
       raise
   except Exception as e:
       raise HTTPException(status_code=500, detail="Signup failed. Please try again.")


class SignupOTPInput(BaseModel):
    Email: str

@app.post("/api/signup/send-otp")
def signup_send_otp(body: SignupOTPInput, db: Session = Depends(get_db)):
    # Rate limit: 3 OTP requests per 10 min
    if check_rate_limit(db, f"signup-otp:{body.Email}", max_attempts=3, window_minutes=10):
        raise HTTPException(status_code=429, detail="Too many OTP requests! Try again after 10 minutes.")
    # Check if email already registered — but don't reveal to user
    db_user = db.query(models.User).filter(models.User.Email == body.Email).first()
    if db_user:
        # Return same message to prevent email enumeration
        return {"message": "If this email is not already registered, an OTP has been sent."}
    otp = str(random.randint(100000, 999999))
    save_otp(db, body.Email, otp, "signup")
    html = f"""
    <div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:24px;border:1px solid #e5e7eb;border-radius:16px;">
        <h2 style="color:#7c3aed;">✉️ Verify Your Email</h2>
        <p>Hi there,</p>
        <p>Use this OTP to verify your email and complete signup:</p>
        <div style="text-align:center;margin:24px 0;">
            <span style="font-size:32px;font-weight:bold;letter-spacing:8px;color:#7c3aed;background:#f3f0ff;padding:12px 24px;border-radius:12px;">{otp}</span>
        </div>
        <p style="color:#6b7280;font-size:14px;">This OTP is valid for <b>10 minutes</b>. Do not share it with anyone.</p>
        <hr style="border:none;border-top:1px solid #e5e7eb;margin:16px 0;">
        <p style="color:#9ca3af;font-size:12px;">If you didn't request this, please ignore this email.<br>— {STORE_NAME}</p>
    </div>
    """
    send_email_async(body.Email, f"{STORE_NAME} — Email Verification OTP", html)
    return {"message": "If this email is not already registered, an OTP has been sent."}


class SignupVerifyOTPInput(BaseModel):
    Email: str
    OTP: str

@app.post("/api/signup/verify-otp")
def signup_verify_otp(body: SignupVerifyOTPInput, db: Session = Depends(get_db)):
    # Rate limit: 5 verify attempts per 10 min
    if check_rate_limit(db, f"signup-verify:{body.Email}", max_attempts=5, window_minutes=10):
        raise HTTPException(status_code=429, detail="Too many verification attempts! Try again after 10 minutes.")
    entry = get_otp(db, body.Email, "signup")
    if not entry:
        raise HTTPException(status_code=400, detail="No OTP found. Send OTP first.")
    if datetime.utcnow() > entry["expires"]:
        delete_otp(db, body.Email, "signup")
        raise HTTPException(status_code=400, detail="OTP expired! Request a new one.")
    if not hmac.compare_digest(entry["otp"], body.OTP):
        raise HTTPException(status_code=400, detail="Invalid OTP!")
    return {"message": "OTP verified!"}


@app.get("/api/profile")
def get_profile(current_user: models.User = Depends(get_current_user)):
   return {
       "ID": current_user.ID,
       "Email": current_user.Email,
       "FullName": current_user.FullName or "",
       "Phone": current_user.Phone or "",
       "IsAdmin": current_user.IsAdmin,
   }


@app.put("/api/profile")
def update_profile(
   full_name: str = Form(None),
   phone: str = Form(None),
   current_user: models.User = Depends(get_current_user),
   db: Session = Depends(get_db),
):
   if full_name is not None:
       current_user.FullName = full_name
   if phone is not None:
       current_user.Phone = phone
   db.commit()
   db.refresh(current_user)
   return {
       "message": "Profile updated!",
       "ID": current_user.ID,
       "Email": current_user.Email,
       "FullName": current_user.FullName or "",
       "Phone": current_user.Phone or "",
       "IsAdmin": current_user.IsAdmin,
   }


@app.put("/api/profile/password")
def change_password(
   current_password: str = Form(...),
   new_password: str = Form(...),
   current_user: models.User = Depends(get_current_user),
   db: Session = Depends(get_db),
):
   if not verify_password(current_password, current_user.HashedPassword):
       raise HTTPException(status_code=400, detail="Current password is incorrect!")
   validate_password(new_password)
   current_user.HashedPassword = get_password_hash(new_password)
   db.commit()
   return {"message": "Password changed successfully!"}


# ===== SAVED ADDRESSES =====
class AddressCreate(BaseModel):
    Label: str = "Home"
    FullName: str
    Phone: str
    Address: str
    City: str
    State: str
    Pincode: str
    IsDefault: bool = False

class AddressUpdate(BaseModel):
    Label: Optional[str] = None
    FullName: Optional[str] = None
    Phone: Optional[str] = None
    Address: Optional[str] = None
    City: Optional[str] = None
    State: Optional[str] = None
    Pincode: Optional[str] = None
    IsDefault: Optional[bool] = None

@app.get("/api/addresses")
def get_addresses(current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    addresses = db.query(models.Address).filter(models.Address.UserID == current_user.ID).all()
    return [{
        "ID": a.ID, "Label": a.Label, "FullName": a.FullName, "Phone": a.Phone,
        "Address": a.Address, "City": a.City, "State": a.State, "Pincode": a.Pincode, "IsDefault": a.IsDefault,
    } for a in addresses]

@app.post("/api/addresses")
def add_address(body: AddressCreate, current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    # If this is default, unset others
    if body.IsDefault:
        db.query(models.Address).filter(models.Address.UserID == current_user.ID).update({"IsDefault": False})
    new_addr = models.Address(
        UserID=current_user.ID, Label=body.Label, FullName=body.FullName, Phone=body.Phone,
        Address=body.Address, City=body.City, State=body.State, Pincode=body.Pincode, IsDefault=body.IsDefault,
    )
    db.add(new_addr)
    db.commit()
    db.refresh(new_addr)
    return {"message": "Address saved!", "ID": new_addr.ID}

@app.put("/api/addresses/{address_id}")
def update_address(address_id: int, body: AddressUpdate, current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    addr = db.query(models.Address).filter(models.Address.ID == address_id, models.Address.UserID == current_user.ID).first()
    if not addr:
        raise HTTPException(status_code=404, detail="Address not found!")
    if body.IsDefault:
        db.query(models.Address).filter(models.Address.UserID == current_user.ID).update({"IsDefault": False})
    for field in ["Label", "FullName", "Phone", "Address", "City", "State", "Pincode", "IsDefault"]:
        val = getattr(body, field, None)
        if val is not None:
            setattr(addr, field, val)
    db.commit()
    return {"message": "Address updated!"}

@app.delete("/api/addresses/{address_id}")
def delete_address(address_id: int, current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    addr = db.query(models.Address).filter(models.Address.ID == address_id, models.Address.UserID == current_user.ID).first()
    if not addr:
        raise HTTPException(status_code=404, detail="Address not found!")
    db.delete(addr)
    db.commit()
    return {"message": "Address deleted!"}


# ===== FORGOT PASSWORD (OTP via Gmail) =====
class ForgotPasswordInput(BaseModel):
    Email: str

@app.post("/api/forgot-password")
def forgot_password(body: ForgotPasswordInput, db: Session = Depends(get_db)):
    # Rate limit: 3 OTP requests per 10 min
    if check_rate_limit(db, f"forgot-otp:{body.Email}", max_attempts=3, window_minutes=10):
        raise HTTPException(status_code=429, detail="Too many OTP requests! Try again after 10 minutes.")
    user = db.query(models.User).filter(models.User.Email == body.Email).first()
    if not user:
        raise HTTPException(status_code=404, detail="Email not registered! Please signup first.")
    otp = str(random.randint(100000, 999999))
    save_otp(db, body.Email, otp, "forgot")
    html = f"""
    <div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:24px;border:1px solid #e5e7eb;border-radius:16px;">
        <h2 style="color:#7c3aed;">🔐 Password Reset OTP</h2>
        <p>Hi {html_escape(user.FullName or user.Email)},</p>
        <p>Your OTP to reset your password is:</p>
        <div style="text-align:center;margin:24px 0;">
            <span style="font-size:32px;font-weight:bold;letter-spacing:8px;color:#7c3aed;background:#f3f0ff;padding:12px 24px;border-radius:12px;">{otp}</span>
        </div>
        <p style="color:#6b7280;font-size:14px;">This OTP is valid for <b>10 minutes</b>. Do not share it with anyone.</p>
        <hr style="border:none;border-top:1px solid #e5e7eb;margin:16px 0;">
        <p style="color:#9ca3af;font-size:12px;">If you didn't request this, please ignore this email.<br>— {STORE_NAME}</p>
    </div>
    """
    send_email_async(body.Email, f"{STORE_NAME} — Password Reset OTP", html)
    return {"message": "If this email is registered, an OTP has been sent."}


class VerifyOTPInput(BaseModel):
    Email: str
    OTP: str

@app.post("/api/verify-otp")
def verify_otp(body: VerifyOTPInput, db: Session = Depends(get_db)):
    # Rate limit: 5 verify attempts per 10 min
    if check_rate_limit(db, f"forgot-verify:{body.Email}", max_attempts=5, window_minutes=10):
        raise HTTPException(status_code=429, detail="Too many verification attempts! Try again after 10 minutes.")
    entry = get_otp(db, body.Email, "forgot")
    if not entry:
        raise HTTPException(status_code=400, detail="No OTP found. Request a new one.")
    if datetime.utcnow() > entry["expires"]:
        delete_otp(db, body.Email, "forgot")
        raise HTTPException(status_code=400, detail="OTP expired! Request a new one.")
    if not hmac.compare_digest(entry["otp"], body.OTP):
        raise HTTPException(status_code=400, detail="Invalid OTP!")
    return {"message": "OTP verified!"}


class ResetPasswordInput(BaseModel):
    Email: str
    OTP: str
    NewPassword: str

@app.post("/api/reset-password")
def reset_password(body: ResetPasswordInput, db: Session = Depends(get_db)):
    # Rate limit: 5 attempts per 10 min
    if check_rate_limit(db, f"reset:{body.Email}", max_attempts=5, window_minutes=10):
        raise HTTPException(status_code=429, detail="Too many attempts! Try again after 10 minutes.")
    entry = get_otp(db, body.Email, "forgot")
    if not entry or not hmac.compare_digest(entry["otp"], body.OTP):
        raise HTTPException(status_code=400, detail="Invalid or expired OTP!")
    if datetime.utcnow() > entry["expires"]:
        delete_otp(db, body.Email, "forgot")
        raise HTTPException(status_code=400, detail="OTP expired!")
    user = db.query(models.User).filter(models.User.Email == body.Email).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found!")
    validate_password(body.NewPassword)
    user.HashedPassword = get_password_hash(body.NewPassword)
    db.commit()
    delete_otp(db, body.Email, "forgot")
    return {"message": "Password reset successful! You can now log in."}


# ===== CONTACT FORM (Email to Admin) =====
class ContactInput(BaseModel):
    Name: str
    Email: str
    Subject: str
    Message: str

@app.post("/api/contact")
def contact_form(body: ContactInput):
    html = f"""
    <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:24px;border:1px solid #e5e7eb;border-radius:16px;">
        <h2 style="color:#7c3aed;">📬 New Contact Message</h2>
        <table style="width:100%;border-collapse:collapse;">
            <tr><td style="padding:8px 0;color:#6b7280;font-weight:bold;">Name</td><td style="padding:8px 0;">{html_escape(body.Name)}</td></tr>
            <tr><td style="padding:8px 0;color:#6b7280;font-weight:bold;">Email</td><td style="padding:8px 0;">{html_escape(body.Email)}</td></tr>
            <tr><td style="padding:8px 0;color:#6b7280;font-weight:bold;">Subject</td><td style="padding:8px 0;">{html_escape(body.Subject)}</td></tr>
        </table>
        <div style="margin-top:16px;padding:16px;background:#f9fafb;border-radius:12px;">
            <p style="margin:0;color:#374151;">{html_escape(body.Message)}</p>
        </div>
        <hr style="border:none;border-top:1px solid #e5e7eb;margin:16px 0;">
        <p style="color:#9ca3af;font-size:12px;">Sent from {STORE_NAME} Contact Page</p>
    </div>
    """
    try:
        send_email(GMAIL_EMAIL, f"Contact: {body.Subject} — from {body.Name}", html)
    except Exception as e:
        raise HTTPException(status_code=500, detail="Failed to send message. Please try again.")
    return {"message": "Message sent successfully!"}


# ===== REVIEWS & RATINGS =====
class ReviewInput(BaseModel):
    ProductID: int
    OrderID: int
    Rating: int
    Comment: str = ""

@app.post("/api/reviews")
def add_review(body: ReviewInput, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    # Validate rating
    if body.Rating < 1 or body.Rating > 5:
        raise HTTPException(status_code=400, detail="Rating must be between 1 and 5!")
    # Validate comment length
    if len(body.Comment) > 1000:
        raise HTTPException(status_code=400, detail="Comment too long! Max 1000 characters.")
    # Check order belongs to user and is delivered
    order = db.query(models.Order).filter(
        models.Order.ID == body.OrderID,
        models.Order.UserID == current_user.ID
    ).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found!")
    if order.Status not in ("Delivered", "Return Requested", "Returned"):
        raise HTTPException(status_code=400, detail="You can only review delivered orders!")
    # Check product was in this order
    order_item = next((i for i in order.Items if i.ProductID == body.ProductID), None)
    if not order_item:
        raise HTTPException(status_code=400, detail="This product was not in your order!")
    # Check duplicate review
    existing = db.query(models.Review).filter(
        models.Review.UserID == current_user.ID,
        models.Review.ProductID == body.ProductID,
        models.Review.OrderID == body.OrderID
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="You already reviewed this product for this order!")
    new_review = models.Review(
        UserID=current_user.ID,
        ProductID=body.ProductID,
        OrderID=body.OrderID,
        Rating=body.Rating,
        Comment=html_escape(body.Comment),
    )
    db.add(new_review)
    db.commit()
    db.refresh(new_review)
    return {"message": "Review submitted!", "ID": new_review.ID}

@app.get("/api/products/{product_id}/reviews")
def get_product_reviews(product_id: int, db: Session = Depends(get_db)):
    reviews = db.query(models.Review).filter(models.Review.ProductID == product_id).order_by(models.Review.CreatedAt.desc()).all()
    return [{
        "ID": r.ID,
        "Rating": r.Rating,
        "Comment": r.Comment,
        "CreatedAt": str(r.CreatedAt),
        "UserName": r.User.FullName or r.User.Email.split("@")[0] if r.User else "Anonymous",
    } for r in reviews]

@app.get("/api/orders/{order_id}/reviews")
def get_order_reviews(order_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    order = db.query(models.Order).filter(models.Order.ID == order_id, models.Order.UserID == current_user.ID).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found!")
    reviews = db.query(models.Review).filter(models.Review.OrderID == order_id, models.Review.UserID == current_user.ID).all()
    return [{
        "ID": r.ID,
        "ProductID": r.ProductID,
        "Rating": r.Rating,
        "Comment": r.Comment,
    } for r in reviews]


# ===== WISHLIST =====
class WishlistInput(BaseModel):
    ProductID: int

@app.get("/api/wishlist")
def get_wishlist(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    items = db.query(models.Wishlist).filter(models.Wishlist.UserID == current_user.ID).order_by(models.Wishlist.CreatedAt.desc()).all()
    result = []
    for w in items:
        p = w.Product
        if p:
            result.append({
                "ID": w.ID,
                "ProductID": p.ID,
                "Name": p.Name,
                "BasePrice": float(p.BasePrice) if p.BasePrice else 0,
                "Category": p.Category,
                "ThumbnailURL": p.ThumbnailURL,
                "CreatedAt": str(w.CreatedAt),
            })
    return result

@app.post("/api/wishlist")
def add_to_wishlist(body: WishlistInput, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    product = db.query(models.Product).filter(models.Product.ID == body.ProductID).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found!")
    existing = db.query(models.Wishlist).filter(
        models.Wishlist.UserID == current_user.ID,
        models.Wishlist.ProductID == body.ProductID
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Already in your wishlist!")
    new_item = models.Wishlist(UserID=current_user.ID, ProductID=body.ProductID)
    db.add(new_item)
    db.commit()
    return {"message": "Added to wishlist!"}

@app.delete("/api/wishlist/{product_id}")
def remove_from_wishlist(product_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    item = db.query(models.Wishlist).filter(
        models.Wishlist.UserID == current_user.ID,
        models.Wishlist.ProductID == product_id
    ).first()
    if not item:
        raise HTTPException(status_code=404, detail="Not found in wishlist!")
    db.delete(item)
    db.commit()
    return {"message": "Removed from wishlist!"}