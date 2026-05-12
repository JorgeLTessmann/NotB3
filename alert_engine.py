import sqlite3
import requests
import smtplib
from email.message import EmailMessage
from dotenv import load_dotenv
import os
import time

load_dotenv()

EMAIL_USER = os.getenv("EMAIL_USER")
EMAIL_PASS = os.getenv("EMAIL_APP_PASSWORD")

TOKEN = os.getenv("BRAPI_TOKEN")
THRESHOLD = 0.0001


def buscar_preco(ticker):
    url = f"https://brapi.dev/api/quote/{ticker}?range=1y&interval=1d&token={TOKEN}"
    data = requests.get(url).json()

    if "results" not in data:
        return None, None

    r = data["results"][0]  
    return r["regularMarketPrice"], r["regularMarketPreviousClose"]


def enviar_email(email, ticker, preco, anterior, variacao):
    direcao = "subiu 📈" if variacao > 0 else "caiu 📉"

    msg = EmailMessage()
    msg["Subject"] = f"Alerta de mercado: {ticker}"
    msg["From"] = EMAIL_USER
    msg["To"] = email

    msg.set_content(
        f"""
Ticker: {ticker}

Preço anterior: R$ {anterior:.2f}
Preço atual: R$ {preco:.2f}

O ativo {direcao} {abs(variacao)*100:.2f}% no período de 1 ano.

Variação total: {variacao*100:.2f}%
        """
    )

    with smtplib.SMTP_SSL("smtp.gmail.com", 465) as smtp:
        smtp.login(EMAIL_USER, EMAIL_PASS)
        smtp.send_message(msg)


def main():
    print("alert engine rodando...")

    conn = sqlite3.connect("dados.db")
    cursor = conn.cursor()

    cursor.execute("SELECT DISTINCT ticker FROM users")
    tickers = cursor.fetchall()

    for t in tickers:
        ticker = t[0]
        print("\nverificando:", ticker)

        preco, anterior = buscar_preco(ticker)

        if preco is None or anterior is None:
            print("sem dados para:", ticker)
            continue

        print("preço:", preco, "anterior:", anterior)

        variacao = (preco - anterior) / anterior
        print("variação:", variacao)

        if abs(variacao) >= THRESHOLD:

            cursor.execute(
                "SELECT email FROM users WHERE ticker = ?",
                (ticker,)
            )

            users = cursor.fetchall()

            for u in users:
                email = u[0]
                print("enviando email para:", email)

                enviar_email(email, ticker, preco, anterior, variacao)

    conn.close()


if __name__ == "__main__":
    while True:
        try:
            main()
        except Exception as e:
            print("erro no worker:", e)

        time.sleep(900)  # 15 minutos