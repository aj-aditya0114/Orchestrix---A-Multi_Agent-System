from database.session import get_db
from fastapi import Depends
from sqlalchemy.orm import Session


def get_database(db: Session = Depends(get_db)):
    return db
