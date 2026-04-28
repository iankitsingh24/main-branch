import pyodbc
import requests
from datetime import datetime, timedelta

CONN_STR = 'DRIVER={ODBC Driver 17 for SQL Server};Server=apnastoresqlserver.database.windows.net;Database=apnastoresqldb;Uid=apnastore-admin;Pwd=Ankkit_Sairam2403;Encrypt=yes;TrustServerCertificate=no;Connection Timeout=30;'
API = 'https://apnastore-api-csa6fcaucufjg5ff.centralindia-01.azurewebsites.net'
EMAIL = 'curltest@test.com'
OTP = '999999'
PASSWORD = 'TestPass123'

print("=== Step 0: Insert test OTP into DB ===")
conn = pyodbc.connect(CONN_STR)
c = conn.cursor()
c.execute("DELETE FROM OTPCodes WHERE Email=?", EMAIL)
conn.commit()
c.execute("INSERT INTO OTPCodes (Email, OTP, Purpose, ExpiresAt) VALUES (?, ?, ?, ?)",
          EMAIL, OTP, 'signup', datetime.utcnow() + timedelta(minutes=15))
conn.commit()
c.execute("DELETE FROM Users WHERE Email=?", EMAIL)
conn.commit()
print("OTP inserted, user cleaned up")
conn.close()

print("\n=== Step 1: Test signup endpoint ===")
try:
    resp = requests.post(
        f"{API}/api/signup",
        data={"email": EMAIL, "password": PASSWORD, "otp": OTP},
        headers={"Content-Type": "application/x-www-form-urlencoded"},
        timeout=120
    )
    print(f"Status: {resp.status_code}")
    print(f"Headers: {dict(resp.headers)}")
    print(f"Body: {resp.text}")
except Exception as e:
    print(f"Error: {type(e).__name__}: {e}")
