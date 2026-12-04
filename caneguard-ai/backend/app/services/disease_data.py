"""Reference knowledge base for sugarcane conditions.

The five conditions marked ``ai_detectable`` are the classes the bundled model
was trained on. The remaining profiles are reference material only and are
explicitly flagged so the UI never implies they can be diagnosed by the model.
"""

from __future__ import annotations

from copy import deepcopy
from typing import Any

DISEASES: list[dict[str, Any]] = [
    {
        "id": "red-rot",
        "name": "Red Rot",
        "type": "Fungal",
        "organism": "Colletotrichum falcatum",
        "severity": "High",
        "ai_detectable": True,
        "description": (
            "A destructive fungal stalk rot that first shows as reddish-brown lesions on the "
            "midrib and leaf blade. Split stalks reveal reddened internal tissue interrupted by "
            "white cross-bands, and affected cane may smell of alcohol."
        ),
        "symptoms": [
            "Reddish-brown lesions along the midrib and leaf blade",
            "Yellowing and drying of upper leaves",
            "Reddish internal stalk tissue with white cross-bands",
            "Sour or alcoholic smell in advanced cases",
            "Sudden wilting of stools in severe outbreaks",
        ],
        "causes": [
            "Infected setts used as planting material",
            "Soil and irrigation water carrying fungal spores",
            "Warm, humid weather with prolonged leaf wetness",
            "Continuous sugarcane cropping without rotation",
        ],
        "spread": [
            "Infected seed cane and volunteer plants",
            "Irrigation water, rain splash, and farm machinery",
            "Wounds created by borers or cultural operations",
        ],
        "prevention": [
            "Use certified disease-free setts from a reliable nursery",
            "Treat seed setts with hot water or an approved fungicide",
            "Rotate with a non-host crop for at least one season",
            "Remove and destroy infected stools; avoid moving trash between fields",
            "Disinfect knives and machinery between plots",
        ],
        "treatment": {
            "organic": [
                "Uproot and destroy severely infected stools away from the field",
                "Apply well-decomposed compost and Trichoderma-based biocontrol to improve soil health",
                "Improve drainage and avoid overhead irrigation that spreads spores",
            ],
            "chemical": [
                "Use a labeled systemic fungicide as a seed-sett treatment or soil drench",
                "Follow the product label for dose, interval, and pre-harvest interval",
                "Consult the local Krishi Vigyan Kendra before wide-scale spraying",
            ],
            "products": [
                {
                    "name": "Trichoderma viride biocontrol",
                    "dosage": "Follow label",
                    "note": "Soil and sett application for suppressive disease pressure",
                },
                {
                    "name": "Labeled systemic fungicide",
                    "dosage": "Follow label",
                    "note": "Seed-sett or soil application; rotate active ingredients",
                },
            ],
        },
        "action_plan": [
            {"timeframe": "Today", "task": "Mark and remove severely wilted stools with their roots."},
            {"timeframe": "This Week", "task": "Inspect neighbouring stools and disinfect tools between rows."},
            {"timeframe": "This Month", "task": "Review drainage, seed source, and rotation plan for the next planting."},
        ],
        "weather": {"temperature": "25-32 C", "humidity": "Above 80%", "season": "Warm, humid monsoon period"},
        "yield_loss": "Up to 50% in susceptible varieties under severe pressure",
        "regional_prevalence": [
            {"state": "Uttar Pradesh", "risk_level": "High", "note": "Frequent in waterlogged, continuously cropped fields"},
            {"state": "Maharashtra", "risk_level": "Moderate", "note": "Associated with infected seed cane"},
            {"state": "Karnataka", "risk_level": "Moderate", "note": "Monitor during warm, wet spells"},
        ],
        "image": "/static/diseases/red-rot.jpg",
    },
    {
        "id": "rust",
        "name": "Sugarcane Rust",
        "type": "Fungal",
        "organism": "Puccinia melanocephala",
        "severity": "Medium",
        "ai_detectable": True,
        "description": (
            "Orange to brown pustules on the underside of leaves that release powdery spores. "
            "Heavy infections reduce photosynthesis and can cause premature leaf death."
        ),
        "symptoms": [
            "Small orange-brown pustules on the leaf underside",
            "Yellow streaks on the upper leaf surface",
            "Powdery spore release when touched",
            "Premature drying of older leaves",
        ],
        "causes": [
            "Airborne rust spores",
            "Extended leaf wetness and high humidity",
            "Susceptible varieties and dense cane canopy",
        ],
        "spread": [
            "Wind-borne spores over long distances",
            "Rain splash and contaminated clothing or equipment",
        ],
        "prevention": [
            "Plant resistant or tolerant varieties where available",
            "Avoid excessive nitrogen that creates a dense canopy",
            "Improve air movement by managing weeds and row spacing",
            "Monitor lower leaves during humid weather",
        ],
        "treatment": {
            "organic": [
                "Remove heavily infected lower leaves and improve field sanitation",
                "Use balanced nutrition and avoid late, heavy nitrogen applications",
                "Apply a labeled biofungicide only where locally recommended",
            ],
            "chemical": [
                "Use a labeled rust fungicide when pustules are first detected",
                "Rotate fungicide groups to reduce resistance risk",
                "Observe the label's pre-harvest interval",
            ],
            "products": [
                {
                    "name": "Labeled triazole or strobilurin fungicide",
                    "dosage": "Follow label",
                    "note": "Preventive or early-curative use; rotate modes of action",
                }
            ],
        },
        "action_plan": [
            {"timeframe": "Today", "task": "Check lower leaves for pustules and estimate affected area."},
            {"timeframe": "This Week", "task": "Improve canopy airflow and remove heavily infected trash."},
            {"timeframe": "This Month", "task": "Record variety response and plan resistant planting material."},
        ],
        "weather": {"temperature": "20-30 C", "humidity": "High, with leaf wetness", "season": "Humid growing season"},
        "yield_loss": "5-25% under moderate to heavy infection",
        "regional_prevalence": [
            {"state": "Maharashtra", "risk_level": "Moderate", "note": "Humid belt with susceptible varieties"},
            {"state": "Karnataka", "risk_level": "Moderate", "note": "Monitor during monsoon"},
            {"state": "Tamil Nadu", "risk_level": "Low", "note": "Variety-dependent"},
        ],
        "image": "/static/diseases/rust.jpg",
    },
    {
        "id": "mosaic",
        "name": "Mosaic Virus",
        "type": "Viral",
        "organism": "Sugarcane mosaic virus (SCMV)",
        "severity": "Medium",
        "ai_detectable": True,
        "description": (
            "A viral disease that produces irregular light-green and yellow mosaic patterns on "
            "leaves. Infected plants may be stunted and yield less; the virus spreads mainly "
            "through infected planting material and aphids."
        ),
        "symptoms": [
            "Irregular light and dark green mosaic patches",
            "Yellow streaking along leaf veins",
            "Stunted growth in severe cases",
            "Reduced tillering and cane weight",
        ],
        "causes": [
            "Infected seed cane",
            "Aphid vectors feeding on infected plants",
            "Susceptible varieties and continuous cropping",
        ],
        "spread": [
            "Vegetative propagation through infected setts",
            "Aphids moving between plants",
            "Mechanical transfer on contaminated tools",
        ],
        "prevention": [
            "Plant certified virus-free seed cane",
            "Rogue out symptomatic plants early",
            "Manage aphid populations and avoid moving infected material",
            "Use resistant varieties where available",
        ],
        "treatment": {
            "organic": [
                "Remove and destroy symptomatic plants to reduce inoculum",
                "Encourage natural aphid predators and avoid broad-spectrum insecticide sprays",
                "Keep a weed-free field margin to reduce alternate virus hosts",
            ],
            "chemical": [
                "No chemical cure exists for the virus itself",
                "Use labeled aphid management only when vector pressure is high",
                "Follow label directions and protect pollinators",
            ],
            "products": [
                {
                    "name": "Labeled aphid management product",
                    "dosage": "Follow label",
                    "note": "Vector control only; it does not cure infected plants",
                }
            ],
        },
        "action_plan": [
            {"timeframe": "Today", "task": "Flag plants with mosaic symptoms and avoid using them as seed."},
            {"timeframe": "This Week", "task": "Rogue severely affected stools and monitor aphid activity."},
            {"timeframe": "This Month", "task": "Source certified seed cane for the next planting."},
        ],
        "weather": {"temperature": "25-30 C", "humidity": "Moderate to high", "season": "Active crop growth"},
        "yield_loss": "10-40% depending on variety and infection timing",
        "regional_prevalence": [
            {"state": "Uttar Pradesh", "risk_level": "High", "note": "Seed-borne infections common in continuous cropping"},
            {"state": "Bihar", "risk_level": "Moderate", "note": "Monitor seed cane sources"},
            {"state": "Maharashtra", "risk_level": "Low", "note": "Certified seed programmes reduce risk"},
        ],
        "image": "/static/diseases/mosaic.jpg",
    },
    {
        "id": "yellow-leaf-disease",
        "name": "Yellow Leaf Disease",
        "type": "Viral",
        "organism": "Sugarcane yellow leaf virus (SCYLV)",
        "severity": "Medium",
        "ai_detectable": True,
        "description": (
            "A phloem-limited virus that causes yellowing of the leaf midrib and lamina, "
            "especially in mature cane. It can reduce photosynthesis and sugar accumulation."
        ),
        "symptoms": [
            "Yellowing of the midrib on older leaves",
            "Yellow patches spreading from the leaf tip",
            "Necrosis at the leaf margins in advanced cases",
            "Reduced cane weight and sugar content",
        ],
        "causes": [
            "Infected planting material",
            "Aphid vectors, especially the sugarcane aphid",
            "Susceptible varieties and warm conditions",
        ],
        "spread": [
            "Infected setts",
            "Aphid feeding and movement between plants",
        ],
        "prevention": [
            "Use certified disease-free seed cane",
            "Plant tolerant varieties where available",
            "Rogue symptomatic plants and manage aphid pressure",
            "Avoid moving planting material from affected fields",
        ],
        "treatment": {
            "organic": [
                "Remove severely affected stools and keep field records",
                "Support plant vigour with balanced nutrition and irrigation",
                "Conserve aphid predators and avoid unnecessary sprays",
            ],
            "chemical": [
                "No direct antiviral treatment is available",
                "Use labeled vector management only when aphid thresholds are exceeded",
                "Observe pollinator and pre-harvest precautions on the label",
            ],
            "products": [
                {
                    "name": "Labeled aphid management product",
                    "dosage": "Follow label",
                    "note": "Target the vector, not the virus",
                }
            ],
        },
        "action_plan": [
            {"timeframe": "Today", "task": "Record yellowing patterns and mark affected stools."},
            {"timeframe": "This Week", "task": "Check aphid activity and remove the worst affected plants."},
            {"timeframe": "This Month", "task": "Plan certified seed and a tolerant variety for the next cycle."},
        ],
        "weather": {"temperature": "25-32 C", "humidity": "Moderate", "season": "Warm growing period"},
        "yield_loss": "5-30% depending on variety and infection pressure",
        "regional_prevalence": [
            {"state": "Tamil Nadu", "risk_level": "Moderate", "note": "Aphid pressure in warm coastal belts"},
            {"state": "Karnataka", "risk_level": "Moderate", "note": "Monitor mature cane"},
            {"state": "Maharashtra", "risk_level": "Low", "note": "Variety-dependent"},
        ],
        "image": "/static/diseases/yellow-leaf-disease.jpg",
    },
    {
        "id": "healthy-leaf",
        "name": "Healthy Leaf",
        "type": "Healthy",
        "organism": "",
        "severity": "None",
        "ai_detectable": True,
        "description": (
            "No disease pattern detected. The leaf shows uniform green colour, intact margins, "
            "and no obvious lesions, pustules, or mosaic symptoms."
        ),
        "symptoms": ["Uniform green colour", "Intact leaf margins", "No visible lesions or pustules"],
        "causes": [],
        "spread": [],
        "prevention": [
            "Continue scouting the field at weekly intervals",
            "Maintain balanced nutrition and appropriate irrigation",
            "Keep using certified seed cane and clean tools",
        ],
        "treatment": {
            "organic": ["No treatment required for a healthy leaf"],
            "chemical": ["No chemical treatment required"],
            "products": [],
        },
        "action_plan": [
            {"timeframe": "This Week", "task": "Continue routine scouting and record the healthy scan."},
            {"timeframe": "This Month", "task": "Check irrigation, drainage, and nutrient balance."},
        ],
        "weather": {"temperature": "25-32 C", "humidity": "Moderate", "season": "Growing season"},
        "yield_loss": "None",
        "regional_prevalence": [],
        "image": "/static/diseases/healthy-leaf.jpg",
    },
    {
        "id": "smut",
        "name": "Smut",
        "type": "Fungal",
        "organism": "Sporisorium scitamineum",
        "severity": "High",
        "ai_detectable": False,
        "description": (
            "A systemic fungal disease that produces a black, whip-like smut structure at the "
            "growing point. Affected stools are stunted and can lose most of their yield."
        ),
        "symptoms": [
            "Black whip-like structure emerging from the growing point",
            "Thin, grassy tillers and stunted stools",
            "Proliferation of side shoots",
        ],
        "causes": ["Infected seed cane", "Soil-borne spores", "Hot, dry planting conditions"],
        "spread": ["Infected setts", "Wind-blown spores and soil movement"],
        "prevention": [
            "Use smut-free seed cane",
            "Hot-water treat setts where recommended",
            "Rogue out smut whips before they rupture",
            "Rotate crops and avoid continuous sugarcane",
        ],
        "treatment": {
            "organic": ["Remove and destroy smut whips and affected stools", "Improve soil health with compost"],
            "chemical": ["Use a labeled sett treatment where locally recommended", "Follow label directions"],
            "products": [{"name": "Labeled sett-treatment fungicide", "dosage": "Follow label", "note": "Preventive seed treatment"}],
        },
        "action_plan": [
            {"timeframe": "Today", "task": "Remove smut whips carefully and bag them for destruction."},
            {"timeframe": "This Week", "task": "Inspect neighbouring stools and disinfect tools."},
            {"timeframe": "This Month", "task": "Review seed source and rotation for the next planting."},
        ],
        "weather": {"temperature": "28-35 C", "humidity": "Low to moderate", "season": "Hot planting period"},
        "yield_loss": "Up to 70% in susceptible varieties",
        "regional_prevalence": [
            {"state": "Uttar Pradesh", "risk_level": "High", "note": "Continuous cropping and infected seed"},
            {"state": "Haryana", "risk_level": "Moderate", "note": "Hot, dry planting conditions"},
        ],
    },
    {
        "id": "wilt",
        "name": "Sugarcane Wilt",
        "type": "Fungal",
        "organism": "Fusarium sacchari",
        "severity": "High",
        "ai_detectable": False,
        "description": (
            "A vascular wilt that causes yellowing, drying, and hollowing of stalks. It is "
            "favoured by water stress followed by heavy irrigation and by infected setts."
        ),
        "symptoms": ["Yellowing and drying of leaves", "Hollow, discoloured stalks", "Wilting of stools"],
        "causes": ["Fusarium-infested soil", "Infected setts", "Water stress and poor drainage"],
        "spread": ["Infected planting material", "Soil and water movement"],
        "prevention": ["Use healthy setts", "Improve drainage", "Rotate crops", "Avoid drought stress"],
        "treatment": {
            "organic": ["Destroy affected stools", "Apply compost and biocontrol agents", "Improve irrigation management"],
            "chemical": ["Use a labeled fungicide for sett treatment where recommended", "Follow label directions"],
            "products": [{"name": "Labeled sett-treatment fungicide", "dosage": "Follow label", "note": "Preventive use"}],
        },
        "action_plan": [
            {"timeframe": "Today", "task": "Remove wilted stools and inspect the root zone."},
            {"timeframe": "This Week", "task": "Check drainage and irrigation uniformity."},
            {"timeframe": "This Month", "task": "Plan rotation and healthy seed for the next cycle."},
        ],
        "weather": {"temperature": "28-35 C", "humidity": "Variable", "season": "Stress-prone periods"},
        "yield_loss": "20-60% in affected fields",
        "regional_prevalence": [{"state": "Uttar Pradesh", "risk_level": "Moderate", "note": "Water-stressed fields"}],
    },
    {
        "id": "banded-chlorosis",
        "name": "Banded Chlorosis",
        "type": "Viral",
        "organism": "Sugarcane bacilliform virus complex",
        "severity": "Medium",
        "ai_detectable": False,
        "description": (
            "A viral-like chlorotic banding pattern that can be confused with nutrient "
            "deficiency. Confirm with laboratory testing before taking wide-scale action."
        ),
        "symptoms": ["Yellow-green bands across the leaf", "Chlorotic streaks", "Reduced vigour"],
        "causes": ["Infected planting material", "Vector activity", "Susceptible varieties"],
        "spread": ["Infected setts", "Insect vectors"],
        "prevention": ["Use certified seed", "Rogue symptomatic plants", "Manage vectors"],
        "treatment": {
            "organic": ["Remove symptomatic plants", "Maintain balanced nutrition"],
            "chemical": ["No direct antiviral treatment", "Manage vectors only where thresholds justify it"],
            "products": [],
        },
        "action_plan": [
            {"timeframe": "Today", "task": "Photograph and flag banded symptoms for expert review."},
            {"timeframe": "This Month", "task": "Confirm with a laboratory or extension officer before replanting."},
        ],
        "weather": {"temperature": "25-32 C", "humidity": "Moderate", "season": "Growing season"},
        "yield_loss": "Variable; confirm with local trials",
        "regional_prevalence": [{"state": "Maharashtra", "risk_level": "Low", "note": "Sporadic reports"}],
    },
    {
        "id": "pokkah-boeng",
        "name": "Pokkah Boeng",
        "type": "Fungal",
        "organism": "Fusarium moniliforme complex",
        "severity": "Medium",
        "ai_detectable": False,
        "description": (
            "A fungal disease of the growing point that causes distorted, crinkled leaves and "
            "sometimes a top rot. Early detection helps limit spread in humid weather."
        ),
        "symptoms": ["Crinkled, shortened leaves", "Chlorotic streaks at the leaf base", "Top rot in severe cases"],
        "causes": ["Fungal infection of the growing point", "High humidity", "Susceptible varieties"],
        "spread": ["Airborne spores", "Infected setts", "Wounds"],
        "prevention": ["Use healthy seed", "Avoid excessive nitrogen", "Improve air movement"],
        "treatment": {
            "organic": ["Remove affected tops", "Improve canopy airflow", "Use balanced nutrition"],
            "chemical": ["Use a labeled fungicide only where extension advice supports it", "Follow label directions"],
            "products": [{"name": "Labeled fungicide", "dosage": "Follow label", "note": "Use only with local recommendation"}],
        },
        "action_plan": [
            {"timeframe": "Today", "task": "Inspect the growing point of affected stools."},
            {"timeframe": "This Week", "task": "Remove severely deformed tops and improve airflow."},
        ],
        "weather": {"temperature": "25-30 C", "humidity": "High", "season": "Humid growing season"},
        "yield_loss": "5-20% in severe cases",
        "regional_prevalence": [{"state": "Karnataka", "risk_level": "Moderate", "note": "Humid belts"}],
    },
    {
        "id": "ring-spot",
        "name": "Ring Spot",
        "type": "Fungal",
        "organism": "Leptosphaeria sacchari",
        "severity": "Low",
        "ai_detectable": False,
        "description": (
            "A leaf-spot disease that produces small oval lesions with pale centres and dark "
            "margins. It is usually minor but can intensify under high humidity."
        ),
        "symptoms": ["Small oval spots with pale centres", "Dark brown lesion margins", "Spots coalescing on older leaves"],
        "causes": ["Fungal spores", "High humidity and leaf wetness", "Dense canopy"],
        "spread": ["Rain splash", "Wind-borne spores"],
        "prevention": ["Improve airflow", "Remove heavily affected trash", "Avoid excessive nitrogen"],
        "treatment": {
            "organic": ["Remove affected lower leaves", "Improve drainage and airflow"],
            "chemical": ["Fungicide is rarely justified for minor ring spot", "Use only if extension advice recommends it"],
            "products": [],
        },
        "action_plan": [
            {"timeframe": "Today", "task": "Record lesion shape and distribution."},
            {"timeframe": "This Week", "task": "Remove affected trash and improve canopy airflow."},
        ],
        "weather": {"temperature": "25-30 C", "humidity": "High", "season": "Humid period"},
        "yield_loss": "Usually negligible",
        "regional_prevalence": [{"state": "Maharashtra", "risk_level": "Low", "note": "Minor leaf spot"}],
    },
]

_BY_ID = {item["id"]: item for item in DISEASES}

MODEL_CLASS_MAP = {
    "healthy": "healthy-leaf",
    "healthy leaf": "healthy-leaf",
    "healthy leaves": "healthy-leaf",
    "mosaic": "mosaic",
    "mosaic virus": "mosaic",
    "redrot": "red-rot",
    "red rot": "red-rot",
    "rust": "rust",
    "brownrust": "rust",
    "brown rust": "rust",
    "yellow": "yellow-leaf-disease",
    "yellow leaf": "yellow-leaf-disease",
    "yellow leaf disease": "yellow-leaf-disease",
    "yellowleaf": "yellow-leaf-disease",
}


def disease_id_for_class(label: str) -> str:
    key = (label or "").strip().lower()
    if key in MODEL_CLASS_MAP:
        return MODEL_CLASS_MAP[key]
    for token, disease_id in MODEL_CLASS_MAP.items():
        if token in key:
            return disease_id
    return "healthy-leaf" if "healthy" in key else "rust"


def get_disease(disease_id: str) -> dict[str, Any] | None:
    item = _BY_ID.get(disease_id)
    return deepcopy(item) if item else None


def get_disease_for_class(label: str) -> dict[str, Any]:
    return deepcopy(_BY_ID[disease_id_for_class(label)])


def disease_summaries() -> list[dict[str, Any]]:
    summaries = []
    for item in DISEASES:
        summary = deepcopy(item)
        # Gallery images are served by FastAPI; keep the profile image in the gallery.
        if summary.get("image"):
            summary["gallery"] = [summary["image"]]
        summaries.append(summary)
    return summaries
