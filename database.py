import os
from dotenv import load_dotenv
import socket

load_dotenv()

_orig_getaddrinfo = socket.getaddrinfo

def getaddrinfo_ipv4(*args, **kwargs):
    return [
        x for x in _orig_getaddrinfo(*args, **kwargs)
        if x[0] == socket.AF_INET
    ]

socket.getaddrinfo = getaddrinfo_ipv4

DATABASE_URL = os.getenv("DATABASE_URL")
USE_PSYCOPG2 = bool(DATABASE_URL)

import sqlite3
if USE_PSYCOPG2:
    import psycopg2


def get_conn():
    if USE_PSYCOPG2:
        try:
            return psycopg2.connect(DATABASE_URL)
        except Exception as e:
            print(f"WARN: Não foi possível conectar ao DATABASE_URL: {e}")
            conn = sqlite3.connect("dados.db")
            _ensure_sqlite_tables(conn)
            return conn

    conn = sqlite3.connect("dados.db")
    _ensure_sqlite_tables(conn)
    return conn


def execute(cursor, query, params=None):
    params = params or ()
    if USE_PSYCOPG2 and not isinstance(cursor, sqlite3.Cursor):
        query = query.replace("?", "%s")
    cursor.execute(query, params)


def _ensure_sqlite_tables(conn):
    cursor = conn.cursor()

    cursor.execute(
        """
        CREATE TABLE IF NOT EXISTS historico (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            ticker TEXT,
            data INTEGER,
            fechamento REAL
        )
        """
    )

    cursor.execute(
        """
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT,
            ticker TEXT
        )
        """
    )

    conn.commit()


def _ensure_tables():
    conn = sqlite3.connect("dados.db")
    _ensure_sqlite_tables(conn)
    conn.close()


if not USE_PSYCOPG2:
    _ensure_tables()