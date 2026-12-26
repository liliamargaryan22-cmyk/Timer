from pathlib import Path
from fastapi import FastAPI, Depends, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from database import Base, engine, get_db
from models import SessionRecord

Base.metadata.create_all(bind=engine)
app = FastAPI(title="Իմ ժամանակը")
STATIC = Path(__file__).parent / "app" / "static"
app.mount("/static", StaticFiles(directory=STATIC), name="static")

class SessionCreate(BaseModel):
    duration_seconds: int = Field(ge=0)

@app.get("/")
def home():
    return FileResponse(STATIC / "index.html")

@app.get("/api/sessions")
def get_sessions(db: Session = Depends(get_db)):
    rows = db.query(SessionRecord).order_by(SessionRecord.created_at.desc()).all()
    return [{"id": r.id, "duration_seconds": r.duration_seconds, "created_at": r.created_at.isoformat()} for r in rows]

@app.post("/api/sessions")
def create_session(payload: SessionCreate, db: Session = Depends(get_db)):
    if payload.duration_seconds <= 0:
        raise HTTPException(status_code=400, detail="Duration must be positive")
    row = SessionRecord(duration_seconds=payload.duration_seconds)
    db.add(row); db.commit(); db.refresh(row)
    return {"id": row.id, "duration_seconds": row.duration_seconds, "created_at": row.created_at.isoformat()}


@app.delete("/api/sessions/{session_id}")
def delete_session(session_id: int, db: Session = Depends(get_db)):
    row = db.query(SessionRecord).filter(SessionRecord.id == session_id).first()
    if row is None:
        raise HTTPException(status_code=404, detail="Session not found")
    db.delete(row)
    db.commit()
    return {"ok": True}


@app.delete("/api/sessions")
def delete_all_sessions(db: Session = Depends(get_db)):
    db.query(SessionRecord).delete()
    db.commit()
    return {"ok": True}
