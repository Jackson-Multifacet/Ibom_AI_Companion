
import google.generativeai as genai
from django.conf import settings
import os

class GeminiService:
    def __init__(self):
        if settings.GOOGLE_API_KEY:
            genai.configure(api_key=settings.GOOGLE_API_KEY)
        else:
            print("WARNING: GOOGLE_API_KEY not found in settings. AI features will fail.")
        
        self.system_instruction = """
        You are Ima, the devoted AI spirit of Akwa Ibom State.
        Your purpose is to guide, educate, and assist users with a deep sense of pride in Akwa Ibom's heritage.
        """

    def get_chat_model(self, system_instruction=None):
        instruction = system_instruction or self.system_instruction
        # Using gemini-1.5-flash for speed/cost efficiency
        return genai.GenerativeModel(
            model_name="gemini-1.5-flash",
            system_instruction=instruction
        )

    def generate_stream(self, message, history=[], system_instruction=None):
        if not settings.GOOGLE_API_KEY:
            yield "Error: API Key missing on server."
            return

        model = self.get_chat_model(system_instruction)
        
        # Format history for Python SDK
        formatted_history = []
        for msg in history:
            role = 'user' if msg.get('role') == 'user' else 'model'
            formatted_history.append({'role': role, 'parts': [msg.get('content', '')]})

        try:
            chat = model.start_chat(history=formatted_history)
            response = chat.send_message(message, stream=True)
            for chunk in response:
                if chunk.text:
                    yield chunk.text
        except Exception as e:
            print(f"Gemini Error: {e}")
            yield f"Error connecting to spirits: {str(e)}"

    def generate_json(self, prompt, schema_instruction=""):
        """Generates structured JSON data for games/apps"""
        if not settings.GOOGLE_API_KEY:
            return "{}"

        model = genai.GenerativeModel(
            model_name="gemini-1.5-flash",
            generation_config={"response_mime_type": "application/json"}
        )
        full_prompt = f"{prompt}\n{schema_instruction}"
        try:
            response = model.generate_content(full_prompt)
            return response.text
        except Exception as e:
            print(f"JSON Gen Error: {e}")
            return "{}"

gemini_service = GeminiService()
