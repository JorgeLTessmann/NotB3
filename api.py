import os
from dotenv import load_dotenv
import requests
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from database import execute, get_conn

load_dotenv()

BRAPI_TOKEN = os.getenv("BRAPI_TOKEN", "").strip()

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class CadastroRequest(BaseModel):
    email: str
    ticker: str


@app.get("/")
def health_check():
    return {"status": "ok", "service": "NotB3 API"}


@app.get("/quote/{ticker}")
def quote(ticker: str, range: str = "5d", interval: str = "1d"):
    if not BRAPI_TOKEN:
        raise HTTPException(status_code=500, detail="BRAPI_TOKEN não está configurado")

    url = f"https://brapi.dev/api/quote/{ticker}?range={range}&interval={interval}&token={BRAPI_TOKEN}"

    try:
        response = requests.get(url, timeout=15)
        response.raise_for_status()
    except requests.RequestException as exc:
        raise HTTPException(status_code=502, detail=f"Erro ao buscar dados da BRAPI: {exc}")

    return response.json()


@app.post("/cadastro")
def cadastro(payload: CadastroRequest):
    conn = get_conn()
    cursor = conn.cursor()

    execute(
        cursor,
        "INSERT INTO users (email, ticker) VALUES (?, ?)",
        (payload.email, payload.ticker)
    )

    conn.commit()
    conn.close()

    return {
        "status": "ok",
        "email": payload.email,
        "ticker": payload.ticker
    }


@app.get("/users")
def listar_users():
    conn = get_conn()
    cursor = conn.cursor()

    execute(cursor, "SELECT email, ticker FROM users")
    data = cursor.fetchall()

    conn.close()

    return data