from dotenv import load_dotenv
import os
import requests
import sqlite3

load_dotenv()

token = os.getenv("BRAPI_TOKEN")

conn = sqlite3.connect("dados.db")
cursor = conn.cursor()

while True:
    print("=== Menu principal ===")
    print("1. Conferir valor")
    print("2. Cadastrar email")
    print("3. Sair")
    opcao = input("Escolha uma opção: ").strip().lower()

    if opcao in ("3", "sair"):
        print("Encerrando o programa...")
        break

    if opcao == "2":
        email = input("Digite seu email: ")
        ticker = input("Digite o ticker (ex: PETR4): ")

        cursor.execute(
            "INSERT INTO users (email, ticker) VALUES (?, ?)",
            (email, ticker)
        )

        conn.commit()

        print("Cadastro realizado com sucesso!\n")
        continue

    if opcao != "1":
        print("Opção inválida. Tente novamente.\n")
        continue

    while True:
        print("=== Consulta de ações ===")
        print("Exemplos de tickers:")
        print("  PETR4 - Petrobras")
        print("  VALE3 - Vale")
        print("  ITUB4 - Itaú")
        print("  BBAS3 - Banco do Brasil")
        print("  MGLU3 - Magazine Luiza")
        print("  WEGE3 - WEG")
        print()

        ticker = input("Digite o ticker (ou 'sair' para encerrar): ").strip().upper()
        
        if ticker == 'SAIR':
            print("Encerrando o programa...")
            break

        url = f"https://brapi.dev/api/quote/{ticker}?range=5d&interval=1d&token={token}"
        url2 = f"https://brapi.dev/api/quote/{ticker}?range=3mo&interval=1d&token={token}"
        url3 = f"https://brapi.dev/api/quote/{ticker}?range=1y&interval=1d&token={token}"

        while True:

            print("---")
            print(f"Ticker selecionado: {ticker}")
            print("Escolha o período para análise:")
            print("  1. Últimos 5 dias")
            print("  2. Últimos 3 meses")
            print("  3. Último ano")

            x = int(input("Digite o número correspondente ao período desejado: "))

            if x == 1:
                api = url

            elif x == 2:
                api = url2

            elif x == 3:
                api = url3

            else:
                print("Opção inválida. Tente novamente.\n")
                continue

            response = requests.get(api)
            data = response.json()

            if "results" not in data:
                print("Ticker inválido. Verifique se o código está correto e tente novamente.")
                continue

            nome = data['results'][0]['longName']
            valor = data['results'][0]['regularMarketPrice']
            historico = data['results'][0].get('historicalDataPrice', [])

            if not historico:
                print("Sem histórico disponível para esse período")
                continue

            fechamento = [dia["close"] for dia in historico]

            for dia in historico:

                cursor.execute(
                    "INSERT INTO historico (ticker, data, fechamento) VALUES (?, ?, ?)",
                    (ticker, dia["date"], dia["close"])
                )

            media = sum(fechamento) / len(fechamento)

            print("\n=== Resultado ===")
            print(f"Empresa: {nome}")
            print(f"Ticker: {ticker}")
            print(f"Preço atual: R$ {valor:.2f}")
            print(f"Média do período: R$ {media:.2f}")

            if valor > media:
                print("Status: preço atual acima da média histórica.")

            elif valor < media:
                print("Status: preço atual abaixo da média histórica.")

            else:
                print("Status: preço atual igual à média histórica.")

            print()

            try:
                continuar = input(
                    "Pressione Enter para mudar o período, 'novo' para novo ticker ou 'sair' para encerrar: "
                ).strip().lower()

            except KeyboardInterrupt:
                print("\nSaindo...")
                break

            if continuar == 'novo':
                print()
                break

            if continuar == 'sair':
                print("Encerrando o programa...")
                break

conn.commit()
conn.close()