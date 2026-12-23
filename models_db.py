from datetime import datetime, timezone
from sqlalchemy import Column, DateTime, Float, String
from sqlalchemy.orm import declarative_base

Base = declarative_base()


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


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
    date = Column(DateTime(timezone=True), default=utc_now, index=True)
    ai_explanation = Column(String, nullable=True)
    feedback_rating = Column(String, nullable=True)
