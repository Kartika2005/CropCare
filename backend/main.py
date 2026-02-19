from fastapi import FastAPI, UploadFile, File
from PIL import Image
import torch
import torchvision.transforms as transforms
from model import load_model

from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # Allow all origins for dev simplicity
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 🔹 Add CLASS_NAMES HERE (after imports, before endpoints)

CLASS_NAMES = [
    # 🌾 Rice (6)
    "Bacterial Leaf Blight",
    "Brown Spot",
    "Healthy Rice Leaf",
    "Leaf Blast",
    "Leaf scald",
    "Sheath Blight",

    # 🌿 Wheat (14)
    "Aphid",
    "Black Rust",
    "Blast",
    "Brown Rust",
    "Fusarium Head Blight",
    "Healthy Wheat",
    "Leaf Blight",
    "Mildew",
    "Mite",
    "Septoria",
    "Smut",
    "Stem fly",
    "Tan spot",
    "Yellow Rust",

    # 🌱 Sorghum (6)
    "Anthracnose and Red Rot",
    "Cereal Grain molds",
    "Covered Kernel smut",
    "Head Smut",
    "Rust",
    "loose smut"
]

MODEL_PATH = "crop_model.pth"
NUM_CLASSES = len(CLASS_NAMES)

model = load_model(NUM_CLASSES, MODEL_PATH)

transform = transforms.Compose([
    transforms.Resize((224,224)),
    transforms.ToTensor(),
    transforms.Normalize(
        mean=[0.485,0.456,0.406],
        std=[0.229,0.224,0.225]
    )
])


@app.post("/predict")
async def predict(file: UploadFile = File(...)):

    image = Image.open(file.file).convert("RGB")
    image = transform(image).unsqueeze(0)

    with torch.no_grad():
        outputs = model(image)
        probabilities = torch.nn.functional.softmax(outputs[0], dim=0)

        confidence, predicted_class = torch.max(probabilities, 0)

    return {
        "disease": CLASS_NAMES[predicted_class.item()],
        "confidence": round(confidence.item() * 100, 2)
    }
