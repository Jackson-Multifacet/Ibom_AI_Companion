from django.contrib import admin
from .models import UserProfile, Tribe, TribeMember, BuddyRequest, ChatSession, ChatMessage, CulturalAsset

@admin.register(UserProfile)
class UserProfileAdmin(admin.ModelAdmin):
    list_display = ('display_name', 'email', 'lga', 'role', 'is_online', 'created_at')
    search_fields = ('display_name', 'email', 'firebase_uid')

@admin.register(CulturalAsset)
class CulturalAssetAdmin(admin.ModelAdmin):
    list_display = ('title', 'category', 'keywords')
    search_fields = ('title', 'content', 'keywords')

@admin.register(Tribe)
class TribeAdmin(admin.ModelAdmin):
    list_display = ('name', 'member_count', 'created_at')

@admin.register(TribeMember)
class TribeMemberAdmin(admin.ModelAdmin):
    list_display = ('tribe', 'user', 'joined_at')

@admin.register(BuddyRequest)
class BuddyRequestAdmin(admin.ModelAdmin):
    list_display = ('from_user', 'to_user', 'status', 'created_at')
    list_filter = ('status',)

@admin.register(ChatSession)
class ChatSessionAdmin(admin.ModelAdmin):
    list_display = ('session_id', 'user', 'created_at')

@admin.register(ChatMessage)
class ChatMessageAdmin(admin.ModelAdmin):
    list_display = ('session', 'sender', 'timestamp')
    list_filter = ('sender', 'is_error')
