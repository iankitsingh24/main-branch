#!/bin/bash
# Install ODBC Driver 18 for SQL Server (available on Azure Linux)
apt-get update && ACCEPT_EULA=Y apt-get install -y msodbcsql18 || true

# Azure App Service startup command
gunicorn main:app --workers 2 --worker-class uvicorn.workers.UvicornWorker --bind 0.0.0.0:8000 --timeout 120
