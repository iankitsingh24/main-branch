from sqlalchemy import Column, Integer, String, Numeric, Boolean, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from database import Base
from datetime import datetime

class Product(Base):
   __tablename__ = "Products"
   ID = Column(Integer, primary_key=True, index=True)
   Name = Column(String(255))
   Description = Column(String)
   BasePrice = Column(Numeric(10, 2))
   Category = Column(String(100))
   Gender = Column(String(20), default="Unisex")
   ThumbnailURL = Column(String(500))
   Variants = relationship("ProductVariant", back_populates="Product", cascade="all, delete-orphan")
   Images = relationship("ProductImage", back_populates="Product", cascade="all, delete-orphan")


class ProductImage(Base):
   __tablename__ = "ProductImages"
   ID = Column(Integer, primary_key=True, index=True)
   ProductID = Column(Integer, ForeignKey("Products.ID", ondelete="CASCADE"), nullable=False)
   ImageURL = Column(String(500), nullable=False)
   SortOrder = Column(Integer, default=0)
   Product = relationship("Product", back_populates="Images")


class ProductVariant(Base):
   __tablename__ = "ProductVariants"
   ID = Column(Integer, primary_key=True, index=True)
   ProductID = Column(Integer, ForeignKey("Products.ID", ondelete="CASCADE"), nullable=False)
   Size = Column(String(50), nullable=False)
   Color = Column(String(50), default="")
   Stock = Column(Integer, default=0)
   SKU = Column(String(100), default="")
   Product = relationship("Product", back_populates="Variants")


class User(Base):
   __tablename__ = "Users"
   ID = Column(Integer, primary_key=True, index=True)
   Email = Column(String(255), unique=True, index=True)
   HashedPassword = Column(String(500))
   IsAdmin = Column(Boolean, default=False)
   FullName = Column(String(255), default="")
   Phone = Column(String(20), default="")
   Orders = relationship("Order", back_populates="User")
   Addresses = relationship("Address", back_populates="User", cascade="all, delete-orphan")


class Address(Base):
   __tablename__ = "Addresses"
   ID = Column(Integer, primary_key=True, index=True)
   UserID = Column(Integer, ForeignKey("Users.ID", ondelete="CASCADE"), nullable=False)
   Label = Column(String(50), default="Home")
   FullName = Column(String(255), nullable=False)
   Phone = Column(String(20), nullable=False)
   Address = Column(String(500), nullable=False)
   City = Column(String(100), nullable=False)
   State = Column(String(100), nullable=False)
   Pincode = Column(String(10), nullable=False)
   IsDefault = Column(Boolean, default=False)
   User = relationship("User", back_populates="Addresses")


class Order(Base):
   __tablename__ = "Orders"
   ID = Column(Integer, primary_key=True, index=True)
   UserID = Column(Integer, ForeignKey("Users.ID"), nullable=False)
   Status = Column(String(50), default="Placed")
   PaymentMethod = Column(String(50), default="COD")
   PaymentRef = Column(String(100), default="")
   FullName = Column(String(255), nullable=False)
   Phone = Column(String(20), nullable=False)
   Address = Column(String(500), nullable=False)
   City = Column(String(100), nullable=False)
   State = Column(String(100), nullable=False)
   Pincode = Column(String(10), nullable=False)
   TotalAmount = Column(Numeric(10, 2), nullable=False)
   CreatedAt = Column(DateTime, default=datetime.utcnow)
   User = relationship("User", back_populates="Orders")
   Items = relationship("OrderItem", back_populates="Order", cascade="all, delete-orphan")


class OrderItem(Base):
   __tablename__ = "OrderItems"
   ID = Column(Integer, primary_key=True, index=True)
   OrderID = Column(Integer, ForeignKey("Orders.ID", ondelete="CASCADE"), nullable=False)
   ProductID = Column(Integer, nullable=False)
   ProductName = Column(String(255), nullable=False)
   Size = Column(String(50), default="")
   Qty = Column(Integer, nullable=False)
   Price = Column(Numeric(10, 2), nullable=False)
   ThumbnailURL = Column(String(500), default="")
   Order = relationship("Order", back_populates="Items")


class OTPCode(Base):
   __tablename__ = "OTPCodes"
   ID = Column(Integer, primary_key=True, index=True)
   Email = Column(String(255), nullable=False, index=True)
   OTP = Column(String(6), nullable=False)
   Purpose = Column(String(20), nullable=False)  # "signup" or "forgot"
   ExpiresAt = Column(DateTime, nullable=False)
   CreatedAt = Column(DateTime, default=datetime.utcnow)


class RateLimitEntry(Base):
   __tablename__ = "RateLimits"
   ID = Column(Integer, primary_key=True, index=True)
   Key = Column(String(255), nullable=False, index=True)
   AttemptedAt = Column(DateTime, nullable=False, default=datetime.utcnow)


class Review(Base):
   __tablename__ = "Reviews"
   ID = Column(Integer, primary_key=True, index=True)
   UserID = Column(Integer, ForeignKey("Users.ID", ondelete="CASCADE"), nullable=False)
   ProductID = Column(Integer, ForeignKey("Products.ID", ondelete="CASCADE"), nullable=False)
   OrderID = Column(Integer, ForeignKey("Orders.ID", ondelete="CASCADE"), nullable=False)
   Rating = Column(Integer, nullable=False)  # 1-5 stars
   Comment = Column(String(1000), default="")
   CreatedAt = Column(DateTime, default=datetime.utcnow)
   User = relationship("User")
   Product = relationship("Product")
   Order = relationship("Order")


class Wishlist(Base):
   __tablename__ = "Wishlists"
   ID = Column(Integer, primary_key=True, index=True)
   UserID = Column(Integer, ForeignKey("Users.ID", ondelete="CASCADE"), nullable=False)
   ProductID = Column(Integer, ForeignKey("Products.ID", ondelete="CASCADE"), nullable=False)
   CreatedAt = Column(DateTime, default=datetime.utcnow)
   User = relationship("User")
   Product = relationship("Product")