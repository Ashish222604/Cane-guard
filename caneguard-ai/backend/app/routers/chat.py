from __future__ import annotations

from fastapi import APIRouter

from ..schemas import ChatRequest
from ..services.disease_data import get_disease

router = APIRouter()

FAQ = {
    "red rot": "Red rot is a serious fungal disease (Colletotrichum falcatum). Use disease-free setts, improve drainage, remove infected stools, and follow local extension guidance before fungicide use.",
    "rust": "Sugarcane rust causes orange-brown pustules, especially in humid weather. Monitor lower leaves, improve airflow, and use a labeled fungicide only when needed.",
    "mosaic": "Mosaic virus spreads through infected setts and aphids. There is no cure for infected plants; rogue symptomatic stools and use certified virus-free seed cane.",
    "yellow": "Yellow leaf disease is associated with SCYLV and aphid vectors. Use certified seed, manage vectors, and avoid using symptomatic cane as planting material.",
    "healthy": "A healthy result means no disease pattern was detected in the photo. Continue scouting, balanced nutrition, and clean seed practices.",
    "grad-cam": "Grad-CAM highlights the image regions that most influenced the model's prediction. It is an explanation aid, not proof of disease presence.",
    "confidence": "Confidence is the model's top predicted probability. Low confidence means the photo or symptoms are ambiguous—retake a sharper, well-lit leaf photo and consult an agronomist if needed.",
}


@router.post("/chat")
def chat(payload: ChatRequest):
    message = (payload.message or "").strip()
    lower = message.lower()
    context = payload.context or {}
    disease_name = str(context.get("disease_name") or "").strip()
    disease_id = str(context.get("disease_id") or "").strip().lower().replace(" ", "-")

    if disease_id:
        disease = get_disease(disease_id)
    elif disease_name:
        disease = get_disease(disease_name.lower().replace(" ", "-"))
    else:
        disease = None

    if disease and any(word in lower for word in ["treat", "cure", "spray", "manage", "what should i do"]):
        organic = disease.get("treatment", {}).get("organic", [])
        chemical = disease.get("treatment", {}).get("chemical", [])
        parts = [f"For {disease['name']}:"]
        if organic:
            parts.append("Organic steps: " + "; ".join(organic[:2]))
        if chemical:
            parts.append("Chemical guidance: " + "; ".join(chemical[:2]))
        parts.append("Always follow the product label and local extension advice.")
        reply = " ".join(parts)
    elif disease and any(word in lower for word in ["prevent", "avoid", "stop"]):
        prevention = disease.get("prevention", [])
        reply = f"Prevention for {disease['name']}: " + ("; ".join(prevention[:4]) if prevention else "Use clean seed, scout regularly, and maintain field hygiene.")
    elif disease and any(word in lower for word in ["symptom", "sign", "look"]):
        symptoms = disease.get("symptoms", [])
        reply = f"Common symptoms of {disease['name']}: " + ("; ".join(symptoms[:4]) if symptoms else "No symptom list is available.")
    else:
        reply = None
        for key, answer in FAQ.items():
            if key in lower:
                reply = answer
                break
        if reply is None and disease:
            reply = (
                f"{disease['name']} ({disease.get('type','condition')}) — {disease.get('description','No description available.') } "
                "Ask about symptoms, prevention, or treatment for specific guidance."
            )
        if reply is None:
            reply = (
                "I can help with CaneGuard scan results, sugarcane disease symptoms, prevention, treatment, and how to read confidence/Grad-CAM. "
                "Try asking: “How do I treat red rot?” or “What does low confidence mean?”"
            )

    return {"reply": reply, "message": reply, "answer": reply}
