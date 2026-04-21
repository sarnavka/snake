# NEON SNAKE

Przeglądarkowa gra Snake z neonową oprawą graficzną, systemem kont użytkowników i globalnym rankingiem wyników.

## Funkcje

- Klasyczna rozgrywka Snake na płótnie HTML5 Canvas
- Neonowy motyw graficzny z animowanym tłem i cząsteczkami
- Wybór koloru węża
- Efekty dźwiękowe i muzyka w tle z regulacją głośności
- Rejestracja i logowanie użytkowników
- Zapisywanie wyników po każdej rozgrywce
- Globalny leaderboard z filtrami: All Time / Rok / Miesiąc / Tydzień
- Sterowanie: WASD, SPACE (pauza), R (restart)

## Stos technologiczny

| Warstwa | Technologia |
|---|---|
| Backend | Python 3, Django 5 |
| REST API | Django REST Framework |
| Frontend | Vanilla JS, HTML5 Canvas, CSS3 |
| Baza danych | SQLite |
| Inne | django-cors-headers |

## Wymagania

- Python 3.10+
- pip

## Instalacja i uruchomienie

```bash
# 1. Sklonuj repozytorium
git clone https://github.com/TwojaNazwa/snakedj.git
cd snakedj

# 2. Utwórz i aktywuj środowisko wirtualne
python -m venv venv
source venv/bin/activate        # Linux / macOS
venv\Scripts\activate           # Windows

# 3. Zainstaluj zależności
pip install django djangorestframework django-cors-headers

# 4. Wykonaj migracje
python manage.py migrate

# 5. Uruchom serwer
python manage.py runserver
```

Otwórz przeglądarkę pod adresem `http://127.0.0.1:8000`

## Struktura projektu

```
snakedj/
├── game/
│   ├── models.py          # UserProfile, GameScore
│   ├── views.py           # REST API (auth, wyniki, leaderboard)
│   ├── serializers.py
│   ├── urls.py
│   ├── templates/
│   │   └── game/index.html
│   └── static/
│       ├── game/
│       │   ├── js/
│       │   │   ├── game.js    # logika gry
│       │   │   └── api.js     # komunikacja z API
│       │   └── css/style.css
│       └── sounds/            # efekty dźwiękowe
└── snakedj/
    ├── settings.py
    └── urls.py
```

## API Endpoints

| Metoda | Endpoint | Opis |
|--------|----------|------|
| POST | `/api/register/` | Rejestracja |
| POST | `/api/login/` | Logowanie |
| POST | `/api/logout/` | Wylogowanie |
| GET | `/api/user/` | Aktualny użytkownik |
| POST | `/api/score/` | Zapisz wynik |
| GET | `/api/leaderboard/<period>/` | Leaderboard (alltime/year/month/week) |

## Uwagi

> Przed wdrożeniem na produkcję zmień `SECRET_KEY` w `settings.py` oraz ustaw `DEBUG = False`.
