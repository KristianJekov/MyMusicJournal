from django.db import models
from django.contrib.auth.models import User

class Song(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="songs")
    title = models.CharField(max_length=200)
    artist = models.CharField(max_length=200)
    genre = models.CharField(max_length=100, blank=True)
    duration_seconds = models.PositiveIntegerField(default=0)
    tempo = models.PositiveIntegerField(default=120)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.title} - {self.artist}"

class PracticeLog(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="practice_logs")
    song = models.ForeignKey(Song, on_delete=models.CASCADE, related_name="practice_logs")
    duration_minutes = models.PositiveIntegerField(default=0)
    notes = models.TextField(blank=True)
    tempo = models.PositiveIntegerField(default=120)
    date = models.DateField(auto_now_add=True)

    def __str__(self):
        return f"{self.user} - {self.song} ({self.duration_minutes} min)"
