from django.db import models
from django.utils import timezone

class UserProfile(models.Model):
    firebase_uid = models.CharField(max_length=128, unique=True)
    email = models.EmailField(blank=True, null=True)
    display_name = models.CharField(max_length=255, blank=True)
    avatar_url = models.TextField(blank=True, null=True)
    bio = models.TextField(blank=True)
    lga = models.CharField(max_length=100, blank=True, help_text="Local Government Area")
    role = models.CharField(max_length=100, default="Member") # e.g. Developer, Historian
    is_online = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    last_seen = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.display_name or self.firebase_uid

class CulturalAsset(models.Model):
    """
    Stores verified indigenous knowledge to augment the AI's responses (RAG).
    """
    CATEGORY_CHOICES = [
        ('proverb', 'Proverb'),
        ('food', 'Food/Recipe'),
        ('history', 'History'),
        ('location', 'Location/Tourism'),
        ('language', 'Language/Dictionary')
    ]
    title = models.CharField(max_length=255)
    content = models.TextField(help_text="The verified fact, recipe, or story.")
    keywords = models.CharField(max_length=500, help_text="Comma-separated keywords for retrieval (e.g., 'afang, soup, food')")
    category = models.CharField(max_length=50, choices=CATEGORY_CHOICES)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.title} ({self.category})"

class Tribe(models.Model):
    name = models.CharField(max_length=100)
    description = models.TextField()
    avatar_bg = models.CharField(max_length=50, default="bg-blue-600") # Tailwind class
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name

    @property
    def member_count(self):
        return self.members.count()

class TribeMember(models.Model):
    tribe = models.ForeignKey(Tribe, on_delete=models.CASCADE, related_name='members')
    user = models.ForeignKey(UserProfile, on_delete=models.CASCADE, related_name='tribes')
    joined_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('tribe', 'user')

class BuddyRequest(models.Model):
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('accepted', 'Accepted'),
        ('rejected', 'Rejected')
    ]
    from_user = models.ForeignKey(UserProfile, on_delete=models.CASCADE, related_name='sent_requests')
    to_user = models.ForeignKey(UserProfile, on_delete=models.CASCADE, related_name='received_requests')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ('from_user', 'to_user')

class ChatSession(models.Model):
    user = models.ForeignKey(UserProfile, on_delete=models.CASCADE, related_name='chat_sessions')
    title = models.CharField(max_length=255, blank=True)
    session_id = models.CharField(max_length=100, unique=True) # Frontend session ID
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.user.display_name} - {self.session_id}"

class ChatMessage(models.Model):
    SENDER_CHOICES = [('user', 'User'), ('bot', 'Bot')]
    session = models.ForeignKey(ChatSession, on_delete=models.CASCADE, related_name='messages')
    text = models.TextField()
    sender = models.CharField(max_length=10, choices=SENDER_CHOICES)
    timestamp = models.DateTimeField(default=timezone.now)
    is_error = models.BooleanField(default=False)
