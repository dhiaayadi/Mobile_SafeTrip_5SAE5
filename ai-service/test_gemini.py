import os
import re
import json
import requests
from dotenv import load_dotenv

load_dotenv()
api_key = os.getenv('GEMINI_API_KEY')

def sanitize_text(text):
    text = re.sub(r'[\w\.-]+@[\w\.-]+\.\w+', '[EMAIL]', text)
    text = re.sub(r'(?:\+?\d{1,3}[- ]?)?\(?\d{2,4}\)?[- ]?\d{2,4}[- ]?\d{2,4}', '[TEL]', text)
    return text

prompt = "Je cherche un plombier demain matin pour réparer une fuite de tuyau très urgente."
clean_prompt = sanitize_text(prompt)

system_instruction = (
    "Tu es l'assistant de l'application HomeCare. "
    "Analyse la demande de l'utilisateur pour extraire l'intention sous format JSON strict avec les champs: "
    "category ('plomberie', 'electricite', 'climatisation', 'peinture', 'menuiserie', 'serrurerie', 'nettoyage', 'electromenager'), "
    "urgency ('urgent', 'high', 'normal'), "
    "time_slot ('slot-1', 'slot-2', 'slot-3', 'slot-4'), "
    "day_offset (nombre: 0 pour aujourd'hui, 1 pour demain, 2 pour apres-demain, etc.), "
    "summary (court resume clair du besoin en francais)."
)

url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key={api_key}"
payload = {
    "contents": [{"parts": [{"text": f"{system_instruction}\n\nDemande utilisateur: {clean_prompt}"}]}],
    "generationConfig": {"responseMimeType": "application/json"}
}

resp = requests.post(url, json=payload, headers={"Content-Type": "application/json"})
print("Status:", resp.status_code)
if resp.status_code == 200:
    raw = resp.json()['candidates'][0]['content']['parts'][0]['text']
    data = json.loads(raw)
    print("Gemini Extraction:")
    print(json.dumps(data, indent=2, ensure_ascii=False))
else:
    print("Error:", resp.text)
