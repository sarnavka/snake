from django.contrib import admin
from .models import GameScore, UserProfile

@admin.register(UserProfile)
class UserProfileAdmin(admin.ModelAdmin):
    list_display = ['user', 'total_games', 'best_score', 'created_at']
    list_filter = ['created_at']
    search_fields = ['user__username']

@admin.register(GameScore)
class GameScoreAdmin(admin.ModelAdmin):
    list_display = ['user', 'score', 'date_played']
    list_filter = ['date_played']
    search_fields = ['user__username']
    ordering = ['-score']