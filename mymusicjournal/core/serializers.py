from rest_framework import serializers
from django.contrib.auth.models import User
from .models import Song, PracticeLog

class SongSerializer(serializers.ModelSerializer):
    class Meta:
        model = Song
        fields = ["id", "title", "artist", "genre", "duration_seconds", "tempo", "created_at"]

class PracticeLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = PracticeLog
        fields = ["id", "song", "duration_minutes", "notes", "tempo", "date"]

class RegisterSerializer(serializers.ModelSerializer):
    password2 = serializers.CharField(write_only=True)
    class Meta:
        model = User
        fields = ["username", "email", "password", "password2"]
        extra_kwargs = {"password": {"write_only": True}}
    def validate(self, data):
        if data["password"] != data["password2"]:
            raise serializers.ValidationError({"password2": "Passwords do not match."})
        if len(data["password"]) < 6:
            raise serializers.ValidationError({"password": "Password must be at least 6 characters."})
        return data
    def create(self, validated_data):
        pwd = validated_data.pop("password"); validated_data.pop("password2", None)
        user = User.objects.create_user(**validated_data); user.set_password(pwd); user.save(); return user
