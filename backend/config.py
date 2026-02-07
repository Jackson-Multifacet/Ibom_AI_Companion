import os
from dotenv import load_dotenv

load_dotenv()

class Config:
    API_KEY = os.environ.get("API_KEY")
    SECRET_KEY = os.environ.get("SECRET_KEY") or "ibom-ai-secret-key"
    DEBUG = os.environ.get("FLASK_DEBUG") or True
    PORT = int(os.environ.get("PORT") or 5000)

    if not API_KEY:
        print("WARNING: API_KEY is not set in environment variables.")