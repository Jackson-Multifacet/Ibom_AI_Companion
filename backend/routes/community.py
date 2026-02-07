from flask import Blueprint, request, jsonify
from ..services.gemini_service import gemini_service

community_bp = Blueprint('community', __name__)

@community_bp.route('/summarize', methods=['POST'])
def summarize_chat():
    """Summarizes a list of recent chat messages"""
    data = request.json
    messages = data.get('messages', [])
    
    if not messages:
        return jsonify({"summary": "No messages to summarize."})

    # Convert message list to string
    chat_log = "\n".join([f"{m.get('sender')}: {m.get('text')}" for m in messages])
    
    prompt = f"""
    Summarize this group chat conversation in 3 bullet points. 
    Focus on key topics discussed regarding Akwa Ibom.
    
    Chat Log:
    {chat_log}
    """
    
    model = gemini_service.get_chat_model()
    response = model.generate_content(prompt)
    
    return jsonify({"summary": response.text})

@community_bp.route('/moderate', methods=['POST'])
def moderate_message():
    """Checks if a message violates community guidelines"""
    data = request.json
    text = data.get('text', '')
    
    prompt = f"""
    Analyze this text for hate speech, insults, or extremely inappropriate content in the context of a friendly community.
    Text: "{text}"
    Reply with JSON: {{"safe": boolean, "reason": "string"}}
    """
    
    json_str = gemini_service.generate_json(prompt)
    return jsonify(json_str)