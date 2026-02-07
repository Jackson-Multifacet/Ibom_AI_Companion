from flask import Blueprint, jsonify
from ..services.gemini_service import gemini_service
import json
import random

games_bp = Blueprint('games', __name__)

@games_bp.route('/trivia', methods=['GET'])
def get_trivia():
    prompt = """
    Generate 1 multiple-choice trivia question about Akwa Ibom State (History, Culture, Geography, Politics, Food).
    """
    schema = """
    Format as JSON: {"text": "Question?", "options": ["A", "B", "C", "D"], "answer": "B"}
    """
    
    json_str = gemini_service.generate_json(prompt, schema)
    try:
        return jsonify(json.loads(json_str))
    except:
        # Fallback if JSON parsing fails
        return jsonify({
            "text": "What is the capital of Akwa Ibom?",
            "options": ["Uyo", "Eket", "Oron", "Ikot Ekpene"],
            "answer": "Uyo"
        })

@games_bp.route('/scramble', methods=['GET'])
def get_scramble():
    prompt = "Generate 1 Ibibio word, scramble it, and provide a hint."
    schema = """Format as JSON: {"original": "WORD", "scrambled": "DROW", "hint": "Meaning"}"""
    
    json_str = gemini_service.generate_json(prompt, schema)
    try:
        return jsonify(json.loads(json_str))
    except:
        return jsonify({
            "original": "ABASI",
            "scrambled": "SAIBA",
            "hint": "God"
        })

@games_bp.route('/riddle', methods=['GET'])
def get_riddle():
    prompt = "Generate 1 short riddle about an Akwa Ibom cultural item or place."
    schema = """Format as JSON: {"question": "The riddle text", "answer": "The answer"}"""
    
    json_str = gemini_service.generate_json(prompt, schema)
    try:
        return jsonify(json.loads(json_str))
    except:
        return jsonify({
            "question": "I am green and white, leafy and loved. What am I?",
            "answer": "Afang"
        })