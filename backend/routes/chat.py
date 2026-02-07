from flask import Blueprint, request, Response, stream_with_context, jsonify
from ..services.gemini_service import gemini_service

chat_bp = Blueprint('chat', __name__)

@chat_bp.route('/send', methods=['POST'])
def send_message():
    data = request.json
    if not data:
        return jsonify({"error": "No data provided"}), 400
    
    message = data.get('message')
    history = data.get('history', [])
    system_instruction = data.get('systemInstruction')

    if not message:
        return jsonify({"error": "Message is required"}), 400

    def generate():
        for chunk in gemini_service.generate_stream(message, history, system_instruction):
            yield chunk

    return Response(stream_with_context(generate()), mimetype='text/plain')

@chat_bp.route('/generate-image-prompt', methods=['POST'])
def optimize_image_prompt():
    """Takes a user idea and converts it into a detailed prompt for client-side generation"""
    data = request.json
    base_prompt = data.get('prompt')
    
    if not base_prompt:
        return jsonify({"error": "Prompt required"}), 400

    # We use the backend to enrich the prompt culturally before sending back to frontend
    enrichment_prompt = f"""
    Enhance this image prompt to be culturally accurate for Akwa Ibom, Nigeria.
    User Input: "{base_prompt}"
    
    Add details like:
    - Environment: Tropical, red earth, palm trees, modern Uyo streets.
    - Attire: George wrapper, Etibo, beads.
    - Vibe: Warm, vibrant.
    
    Return ONLY the enhanced prompt string.
    """
    
    # Quick generation (non-stream)
    model = gemini_service.get_chat_model()
    response = model.generate_content(enrichment_prompt)
    
    return jsonify({"enhancedPrompt": response.text})