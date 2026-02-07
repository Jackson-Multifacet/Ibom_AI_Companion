
from django.urls import path
from . import views

urlpatterns = [
    # Chat Routes
    path('chat/send', views.send_message, name='send_message'),
    path('chat/history', views.get_chat_history, name='get_chat_history'),
    path('chat/generate-image-prompt', views.optimize_image_prompt, name='optimize_image_prompt'),
    
    # Game Routes
    path('games/trivia', views.get_trivia, name='get_trivia'),
    path('games/scramble', views.get_scramble, name='get_scramble'),
    path('games/riddle', views.get_riddle, name='get_riddle'),
    
    # Community Routes
    path('community/summarize', views.summarize_chat, name='summarize_chat'),
    path('community/moderate', views.moderate_message, name='moderate_message'),

    # Data/Profile Routes
    path('users/sync', views.sync_user_profile, name='sync_user_profile'),
    path('users/search', views.search_users, name='search_users'),
    path('tribes', views.get_tribes, name='get_tribes'),
    path('tribes/create', views.create_tribe, name='create_tribe'),
    path('buddies/request', views.send_buddy_request, name='send_buddy_request'),
    path('buddies/requests', views.get_buddy_requests, name='get_buddy_requests'),
]
