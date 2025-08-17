from django.urls import path
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from .views import (
    SongListCreateView, SongDetailView,
    PracticeLogListCreateView, PracticeLogDetailView,
    RegisterView, protected_view, ProfileView, DeleteAccountView
)
urlpatterns = [
    path("songs/", SongListCreateView.as_view()),
    path("songs/<int:pk>/", SongDetailView.as_view()),
    path("practice-logs/", PracticeLogListCreateView.as_view()),
    path("practice-logs/<int:pk>/", PracticeLogDetailView.as_view()),
    path("token/", TokenObtainPairView.as_view()),
    path("token/refresh/", TokenRefreshView.as_view()),
    path("register/", RegisterView.as_view()),
    path("protected/", protected_view),
    path("profile/", ProfileView.as_view()),
    path("delete-account/", DeleteAccountView.as_view()),
]
