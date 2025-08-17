# MyMusicJournal Backend (avatar + suggestions)
Run:
  pip install -r requirements.txt
  python manage.py migrate
  python manage.py runserver 0.0.0.0:8000
If you see 'no such column: core_song.created_at', just run:
  python manage.py migrate
