from datetime import datetime
from sqlalchemy import Column, DateTime, Integer
from database import Base
class SessionRecord(Base):
    __tablename__ = "sessions"
    id = Column(Integer, primary_key=True, index=True)
    duration_seconds = Column(Integer, nullable=False)
    created_at = Column(DateTime, default=datetime.now, nullable=False)
