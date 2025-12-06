# 🌱 AI-AgroDoctor  
### AI-powered Plant Disease Detection System

**AI-AgroDoctor** is an advanced AI-driven plant disease detection system built using deep learning and computer vision.  
Users can upload plant leaf images and instantly receive disease predictions, confidence scores, and treatment suggestions.  
This project aims to help farmers, agriculture students, and developers by offering real-time crop health diagnostics.

---

## 🚀 Features
- 🌿 AI-based plant leaf disease detection (CNN / ViT models)  
- ⚡ Real-time prediction  
- 🧠 High-accuracy model  
- 🧪 Preprocessing & training notebooks included  
- 📱 Web-based frontend + REST API backend  
- 📊 Grad-CAM explainability (optional)  
- 🎯 Farmer-friendly UI  

---

## 📂 Project Structure
AI-AgroDoctor/
│── dataset/
│── notebooks/
│ ├── training.ipynb
│ ├── preprocessing.ipynb
│── model/
│ ├── agrodoctor_model.h5 (or .pt)
│── api/
│ ├── app.py (FastAPI/Flask backend)
│── frontend/
│ ├── index.html
│ ├── style.css
│ ├── script.js
│── utils/
│ ├── helper.py
│── requirements.txt
│── README.md

yaml
Copy code

---

## 🔧 Tech Stack
- Python  
- TensorFlow / PyTorch  
- OpenCV  
- NumPy / Pandas  
- FastAPI / Flask  
- HTML, CSS, JavaScript  

---

## 🧠 Model Training
The model is trained using:
- **PlantVillage Dataset**
- Optional real-time field images

### Training Steps
1. Load & preprocess dataset  
2. Apply augmentation  
3. Train model (CNN / ViT)  
4. Validate accuracy  
5. Export best-performing model  

All training files are available inside `notebooks/`.

---

## 📡 API (FastAPI Example)
```python
import requests

url = "http://localhost:8000/predict"
file = {"file": open("leaf.jpg", "rb")}
response = requests.post(url, files=file)

print(response.json())
🖥️ Frontend Workflow
User uploads a leaf image

Image is sent to backend

Model predicts disease

Output displayed: disease name, confidence, treatment

🩺 Sample API Output
json
Copy code
{
  "disease": "Tomato Early Blight",
  "confidence": "97.2%",
  "treatment": "Use Mancozeb fungicide and remove infected leaves."
}
🌾 Use Cases
Farmers checking crop health

Smart agriculture solutions

Agriculture ML/AI projects

Agri-tech startups

Research & field studies
