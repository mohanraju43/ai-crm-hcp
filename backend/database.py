# database.py - SQLite Database for AI CRM
from sqlalchemy import create_engine, Column, Integer, String, Text, DateTime
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from datetime import datetime
import os

# SQLite Database URL
DATABASE_URL = "sqlite:///./crm.db"

# Create engine
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

# HCP Interaction Model
class HCPInteractionDB(Base):
    __tablename__ = "hcp_interactions"
    
    id = Column(Integer, primary_key=True, index=True)
    hcp_id = Column(String, index=True)
    hcp_name = Column(String)
    interaction_type = Column(String)
    notes = Column(Text)
    duration_minutes = Column(Integer)
    created_at = Column(DateTime, default=datetime.utcnow)
    summary = Column(Text, nullable=True)

# Create tables
Base.metadata.create_all(bind=engine)

# Database dependency
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

print(" SQLite Database Initialized")
print(f"Database file: crm.db")
print(f"Table: {HCPInteractionDB.__tablename__} created")