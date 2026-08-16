from sqlalchemy import Column, String, Float, DateTime
from sqlalchemy.orm import declarative_base
from datetime import datetime

Base = declarative_base()

class TransactionRecord(Base):
    __tablename__ = "transactions"

    id = Column(String, primary_key=True, index=True)
    amount = Column(Float)
    time = Column(Float)
    prediction = Column(String)
    probability = Column(Float)
    status = Column(String, index=True)
    risk_level = Column(String)
    threshold = Column(Float)
    date = Column(DateTime, default=datetime.utcnow, index=True)
    ai_explanation = Column(String, nullable=True)
    feedback_rating = Column(String, nullable=True)
