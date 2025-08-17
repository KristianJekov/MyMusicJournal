from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.decorators import api_view, permission_classes
from rest_framework.views import APIView
from django.shortcuts import get_object_or_404
from .models import Song, PracticeLog
from .serializers import SongSerializer, PracticeLogSerializer, RegisterSerializer

class SongListCreateView(generics.ListCreateAPIView):
    serializer_class = SongSerializer
    permission_classes = [permissions.IsAuthenticated]
    def get_queryset(self):
        return Song.objects.filter(user=self.request.user).order_by("-id")
    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

class SongDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = SongSerializer
    permission_classes = [permissions.IsAuthenticated]
    def get_queryset(self):
        return Song.objects.filter(user=self.request.user)

class PracticeLogListCreateView(generics.ListCreateAPIView):
    serializer_class = PracticeLogSerializer
    permission_classes = [permissions.IsAuthenticated]
    def get_queryset(self):
        qs = PracticeLog.objects.filter(user=self.request.user).order_by("-id")
        sid = self.request.query_params.get("song")
        if sid: qs = qs.filter(song_id=sid)
        return qs
    def perform_create(self, serializer):
        song = get_object_or_404(Song, pk=self.request.data.get("song"), user=self.request.user)
        serializer.save(user=self.request.user, song=song)

class PracticeLogDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = PracticeLogSerializer
    permission_classes = [permissions.IsAuthenticated]
    def get_queryset(self):
        return PracticeLog.objects.filter(user=self.request.user)

class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]

@api_view(["GET"])
@permission_classes([permissions.IsAuthenticated])
def protected_view(request):
    u = request.user
    return Response({"username": u.username, "email": u.email})

class ProfileView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    def get(self, request):
        u = request.user
        return Response({"username": u.username, "email": u.email})
    def patch(self, request):
        u = request.user
        pwd = request.data.get("current_password") or ""
        if not u.check_password(pwd):
            return Response({"current_password": ["Incorrect password."]}, status=status.HTTP_400_BAD_REQUEST)
        email = request.data.get("email")
        new_password = request.data.get("new_password")
        if email is not None:
            u.email = email
        if new_password:
            if len(new_password) < 6:
                return Response({"new_password": ["Password must be at least 6 characters."]}, status=400)
            u.set_password(new_password)
        u.save()
        return Response({"username": u.username, "email": u.email})

class DeleteAccountView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    def delete(self, request):
        u = request.user
        pwd = request.data.get("current_password") or ""
        if not u.check_password(pwd):
            return Response({"current_password": ["Incorrect password."]}, status=status.HTTP_400_BAD_REQUEST)
        u.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
