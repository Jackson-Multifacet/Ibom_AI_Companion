
import json
import random
from django.http import JsonResponse, StreamingHttpResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods
from django.shortcuts import get_object_or_404
from django.db.models import Q
from .services import gemini_service
from .models import UserProfile, Tribe, TribeMember, BuddyRequest, ChatSession, ChatMessage, CulturalAsset
from .serializers import serialize_user_profile, serialize_tribe, serialize_buddy_request

@csrf_exempt
@require_http_methods(["POST"])
def send_message(request):
    try:
        data = json.loads(request.body)
        message = data.get('message', '')
        history = data.get('history', [])
        system_instruction = data.get('systemInstruction', '')
        
        user_id = data.get('userId')
        session_id = data.get('sessionId')

        if not message:
            return JsonResponse({"error": "Message is required"}, status=400)

        # --- 1. RAG: Knowledge Injection ---
        # Search for relevant cultural assets based on keywords
        relevant_context = ""
        assets = CulturalAsset.objects.all()
        found_assets = []
        
        message_lower = message.lower()
        for asset in assets:
            keywords = [k.strip().lower() for k in asset.keywords.split(',')]
            if any(k in message_lower for k in keywords):
                found_assets.append(f"[{asset.category.upper()}] {asset.title}: {asset.content}")
        
        if found_assets:
            relevant_context = "\n\nVERIFIED CULTURAL CONTEXT (Use this to answer):" + "\n".join(found_assets)
            system_instruction += relevant_context

        # --- 2. Database Handling ---
        if user_id and session_id:
            try:
                user_profile, _ = UserProfile.objects.get_or_create(firebase_uid=user_id)
                session, _ = ChatSession.objects.get_or_create(
                    session_id=session_id, 
                    defaults={'user': user_profile, 'title': message[:30]}
                )
                ChatMessage.objects.create(session=session, sender='user', text=message)
            except Exception as e:
                print(f"DB Save Error: {e}")

        # --- 3. Stream Response ---
        def stream_generator():
            full_response = ""
            for chunk in gemini_service.generate_stream(message, history, system_instruction):
                full_response += chunk
                yield chunk
            
            # Save bot response after streaming
            if user_id and session_id:
                try:
                    session = ChatSession.objects.get(session_id=session_id)
                    ChatMessage.objects.create(session=session, sender='bot', text=full_response)
                except Exception:
                    pass

        return StreamingHttpResponse(stream_generator(), content_type='text/plain')
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

@require_http_methods(["GET"])
def get_chat_history(request):
    session_id = request.GET.get('sessionId')
    if not session_id:
        return JsonResponse([], safe=False)
    
    try:
        session = ChatSession.objects.get(session_id=session_id)
        messages = session.messages.order_by('timestamp').all()
        
        data = []
        for msg in messages:
            data.append({
                "id": str(msg.id),
                "text": msg.text,
                "sender": msg.sender,
                "timestamp": msg.timestamp.isoformat(),
                "sessionId": session_id
            })
        return JsonResponse(data, safe=False)
    except ChatSession.DoesNotExist:
        return JsonResponse([], safe=False)

@csrf_exempt
@require_http_methods(["POST"])
def optimize_image_prompt(request):
    try:
        data = json.loads(request.body)
        base_prompt = data.get('prompt')
        
        if not base_prompt:
            return JsonResponse({"error": "Prompt required"}, status=400)

        enrichment_prompt = f"""
        Enhance this image prompt to be culturally accurate for Akwa Ibom, Nigeria.
        User Input: "{base_prompt}"
        
        Add details like:
        - Environment: Tropical, red earth, palm trees, modern Uyo streets.
        - Attire: George wrapper, Etibo, beads.
        - Vibe: Warm, vibrant.
        
        Return ONLY the enhanced prompt string.
        """
        
        model = gemini_service.get_chat_model()
        response = model.generate_content(enrichment_prompt)
        
        return JsonResponse({"enhancedPrompt": response.text})
    except Exception as e:
        return JsonResponse({"error": str(e)}, status=500)

# --- GAMES ---

@require_http_methods(["GET"])
def get_trivia(request):
    prompt = """
    Generate 1 multiple-choice trivia question about Akwa Ibom State (History, Culture, Geography, Politics, Food).
    """
    schema = """
    Format as JSON: {"text": "Question?", "options": ["A", "B", "C", "D"], "answer": "B"}
    """
    
    json_str = gemini_service.generate_json(prompt, schema)
    try:
        return JsonResponse(json.loads(json_str))
    except:
        return JsonResponse({
            "text": "What is the capital of Akwa Ibom?",
            "options": ["Uyo", "Eket", "Oron", "Ikot Ekpene"],
            "answer": "Uyo"
        })

@require_http_methods(["GET"])
def get_scramble(request):
    prompt = "Generate 1 Ibibio word, scramble it, and provide a hint."
    schema = """Format as JSON: {"original": "WORD", "scrambled": "DROW", "hint": "Meaning"}"""
    
    json_str = gemini_service.generate_json(prompt, schema)
    try:
        return JsonResponse(json.loads(json_str))
    except:
        return JsonResponse({
            "original": "ABASI",
            "scrambled": "SAIBA",
            "hint": "God"
        })

@require_http_methods(["GET"])
def get_riddle(request):
    prompt = "Generate 1 short riddle about an Akwa Ibom cultural item or place."
    schema = """Format as JSON: {"question": "The riddle text", "answer": "The answer"}"""
    
    json_str = gemini_service.generate_json(prompt, schema)
    try:
        return JsonResponse(json.loads(json_str))
    except:
        return JsonResponse({
            "question": "I am green and white, leafy and loved. What am I?",
            "answer": "Afang"
        })

# --- COMMUNITY & PROFILES ---

@csrf_exempt
@require_http_methods(["POST"])
def sync_user_profile(request):
    """Create or Update user profile from Frontend (Firebase)"""
    try:
        data = json.loads(request.body)
        uid = data.get('uid')
        if not uid: return JsonResponse({"error": "UID required"}, status=400)

        defaults = {
            'email': data.get('email'),
            'display_name': data.get('displayName'),
            'avatar_url': data.get('photoURL'),
            'is_online': True
        }
        
        # Only update bio/lga if provided and not empty
        if data.get('bio'): defaults['bio'] = data.get('bio')
        if data.get('lga'): defaults['lga'] = data.get('lga')

        profile, created = UserProfile.objects.update_or_create(
            firebase_uid=uid,
            defaults=defaults
        )
        return JsonResponse(serialize_user_profile(profile))
    except Exception as e:
        return JsonResponse({"error": str(e)}, status=500)

@require_http_methods(["GET"])
def search_users(request):
    query = request.GET.get('q', '').strip()
    current_uid = request.GET.get('uid')
    
    if not query:
        return JsonResponse([], safe=False)
        
    users = UserProfile.objects.filter(
        Q(display_name__icontains=query) | 
        Q(lga__icontains=query) |
        Q(email__icontains=query)
    ).exclude(firebase_uid=current_uid)[:10]
    
    return JsonResponse([serialize_user_profile(u) for u in users], safe=False)

@require_http_methods(["GET"])
def get_tribes(request):
    """Get all community tribes"""
    tribes = Tribe.objects.all()
    # Seed data if empty for demo
    if not tribes.exists():
        Tribe.objects.create(name='Uyo Tech Connect', description='Developers & Designers', avatar_bg='bg-blue-600')
        Tribe.objects.create(name='Afang Lovers', description='Foodies of Akwa Ibom', avatar_bg='bg-green-600')
        Tribe.objects.create(name='Ibom Business', description='Entrepreneurs', avatar_bg='bg-purple-600')
        tribes = Tribe.objects.all()
        
    return JsonResponse([serialize_tribe(t) for t in tribes], safe=False)

@csrf_exempt
@require_http_methods(["POST"])
def create_tribe(request):
    try:
        data = json.loads(request.body)
        name = data.get('name')
        description = data.get('description', '')
        
        if not name:
            return JsonResponse({"error": "Name required"}, status=400)
            
        # Random bg color
        bg_colors = ['bg-blue-600', 'bg-green-600', 'bg-purple-600', 'bg-red-600', 'bg-orange-600', 'bg-teal-600']
        bg = random.choice(bg_colors)
        
        tribe = Tribe.objects.create(name=name, description=description, avatar_bg=bg)
        return JsonResponse(serialize_tribe(tribe))
    except Exception as e:
        return JsonResponse({"error": str(e)}, status=500)

@csrf_exempt
@require_http_methods(["POST"])
def send_buddy_request(request):
    try:
        data = json.loads(request.body)
        from_uid = data.get('fromUid')
        to_uid = data.get('toUid')
        
        from_user = get_object_or_404(UserProfile, firebase_uid=from_uid)
        to_user = get_object_or_404(UserProfile, firebase_uid=to_uid)
        
        # Check if already sent
        req, created = BuddyRequest.objects.get_or_create(
            from_user=from_user, to_user=to_user,
            defaults={'status': 'pending'}
        )
        
        if not created and req.status == 'rejected':
            req.status = 'pending'
            req.save()
            
        return JsonResponse(serialize_buddy_request(req))
    except Exception as e:
         return JsonResponse({"error": str(e)}, status=500)

@require_http_methods(["GET"])
def get_buddy_requests(request):
    uid = request.GET.get('uid')
    if not uid: return JsonResponse({"error": "UID required"}, status=400)
    
    try:
        user = UserProfile.objects.get(firebase_uid=uid)
        requests = BuddyRequest.objects.filter(to_user=user, status='pending')
        return JsonResponse([serialize_buddy_request(r) for r in requests], safe=False)
    except UserProfile.DoesNotExist:
        return JsonResponse([], safe=False)

@csrf_exempt
@require_http_methods(["POST"])
def summarize_chat(request):
    try:
        data = json.loads(request.body)
        messages = data.get('messages', [])
        
        if not messages:
            return JsonResponse({"summary": "No messages to summarize."})

        chat_log = "\n".join([f"{m.get('sender')}: {m.get('text')}" for m in messages])
        
        prompt = f"""
        Summarize this group chat conversation in 3 bullet points. 
        Focus on key topics discussed regarding Akwa Ibom.
        
        Chat Log:
        {chat_log}
        """
        
        model = gemini_service.get_chat_model()
        response = model.generate_content(prompt)
        
        return JsonResponse({"summary": response.text})
    except Exception as e:
        return JsonResponse({"error": str(e)}, status=500)

@csrf_exempt
@require_http_methods(["POST"])
def moderate_message(request):
    try:
        data = json.loads(request.body)
        text = data.get('text', '')
        
        prompt = f"""
        Analyze this text for hate speech, insults, or extremely inappropriate content in the context of a friendly community.
        Text: "{text}"
        Reply with JSON: {{"safe": boolean, "reason": "string"}}
        """
        
        json_str = gemini_service.generate_json(prompt)
        return JsonResponse(json.loads(json_str))
    except:
        return JsonResponse({"safe": True, "reason": "Error checking content"})
