import os
from dotenv import load_dotenv
load_dotenv()

from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker
import urllib

# Detect available ODBC driver
def get_odbc_driver():
    import pyodbc
    drivers = pyodbc.drivers()
    if 'ODBC Driver 18 for SQL Server' in drivers:
        return 'ODBC Driver 18 for SQL Server'
    if 'ODBC Driver 17 for SQL Server' in drivers:
        return 'ODBC Driver 17 for SQL Server'
    return os.getenv('DB_DRIVER', 'ODBC Driver 17 for SQL Server')

# Support both local (Trusted_Connection) and Azure SQL (username/password)
DB_USER = os.getenv("DB_USER", "")
DB_PASSWORD = os.getenv("DB_PASSWORD", "")
DRIVER = get_odbc_driver()

if DB_USER and DB_PASSWORD:
    # Azure SQL — username/password auth
    connection_string = (
        f"Driver={{{DRIVER}}};"
        f"Server={os.getenv('DB_SERVER')};"
        f"Database={os.getenv('DB_NAME')};"
        f"Uid={DB_USER};"
        f"Pwd={DB_PASSWORD};"
        f"Encrypt=yes;"
        f"TrustServerCertificate=no;"
        f"Connection Timeout=30;"
    )
else:
    # Local dev — Windows Authentication
    connection_string = (
        f"Driver={{{DRIVER}}};"
        f"Server={os.getenv('DB_SERVER', 'IN3295284W1')};"
        f"Database={os.getenv('DB_NAME', 'model')};"
        f"Trusted_Connection={os.getenv('DB_TRUSTED_CONNECTION', 'yes')};"
    )

params = urllib.parse.quote_plus(connection_string)

DATABASE_URL = f"mssql+pyodbc:///?odbc_connect={params}"

engine = create_engine(
    DATABASE_URL,
    pool_pre_ping=True,
    pool_size=10,
    max_overflow=20,
    pool_recycle=1800,
)

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)

Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()