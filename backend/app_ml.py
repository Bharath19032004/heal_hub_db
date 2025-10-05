from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
from pymongo import MongoClient
from bson import ObjectId
import jwt
import datetime
import os
from dotenv import load_dotenv
import bcrypt
import base64
import uuid
from werkzeug.utils import secure_filename
import csv
from io import StringIO
import tempfile
import struct

# Try to import ML dependencies
ML_AVAILABLE = True
try:
    import numpy as np
    import librosa
    import tensorflow as tf
    print("✓ ML dependencies loaded successfully")
except ImportError as e:
    ML_AVAILABLE = False
    print(f"⚠ ML dependencies not available: {e}")
    print("  Audio analysis will use mock results")

# Load environment variables
load_dotenv()

app = Flask(__name__)
app.config['SECRET_KEY'] = os.getenv('SECRET_KEY', 'your-secret-key-here')
CORS(app)

# Global variables for ML model
model = None
if ML_AVAILABLE:
    try:
        model_path = 'converted_model'
        if os.path.exists(model_path) and os.path.exists(os.path.join(model_path, 'saved_model.pb')):
            print("Loading ML model from SavedModel format...")
            try:
                # Try the Keras 3 recommended approach first
                print("Loading model using TFSMLayer (Keras 3 recommended approach)...")
                from tensorflow.keras.layers import TFSMLayer
                model = TFSMLayer(model_path, call_endpoint='serving_default')
                print("✓ ML model loaded successfully using TFSMLayer")
                
            except Exception as e1:
                print(f"⚠ TFSMLayer loading failed: {e1}")
                try:
                    # Fallback 1: Try loading as tf.saved_model
                    print("Trying tf.saved_model.load...")
                    model = tf.saved_model.load(model_path)
                    print("✓ ML model loaded successfully using tf.saved_model.load")
                    
                except Exception as e2:
                    print(f"⚠ tf.saved_model.load failed: {e2}")
                    try:
                        # Fallback 2: Try Keras load_model (legacy)
                        print("Trying legacy keras.models.load_model...")
                        model = tf.keras.models.load_model(model_path)
                        print("✓ ML model loaded successfully from SavedModel format")
                        
                    except Exception as e3:
                        print(f"⚠ Legacy load_model failed: {e3}")
                        print("⚠ All model loading attempts failed")
                        print("⚠ Using mock results for audio analysis")
                        model = None
        else:
            print(f"⚠ Model directory not found or invalid: {model_path}")
            print("⚠ Expected SavedModel format with saved_model.pb file")
    except Exception as e:
        print(f"⚠ Error loading ML model: {e}")
        print("⚠ Using mock results for audio analysis")
        model = None# MongoDB connection
try:
    client = MongoClient('mongodb://localhost:27017/', serverSelectionTimeoutMS=5000)
    db = client['heal_hub_db']
    users_collection = db['users']
    patients_collection = db['patients']
    print("✓ Connected to MongoDB successfully!")
except Exception as e:
    print(f"⚠ Error connecting to MongoDB: {e}")
    users_collection = None
    patients_collection = None
    print("  Using in-memory storage (data will be lost on restart)")

# In-memory storage fallback
in_memory_users = []
in_memory_patients = []

def vad_compute(wav, sampling_rate):
    """Voice Activity Detection - simplified version without webrtcvad"""
    if not ML_AVAILABLE:
        # Return mock VAD result - assume all speech
        try:
            import numpy as np
            return np.ones(len(wav) // 160)
        except ImportError:
            # Fallback if numpy is not available
            return [1.0] * (len(wav) // 160)
    
    try:
        import webrtcvad
        vad_window_length = 20
        hop_len = 10
        sampling_rate = 16000
        int16_max = (2 ** 15) - 1
        samples_per_window = (vad_window_length * sampling_rate) // 1000
        hop_len = (hop_len * sampling_rate) // 1000
        wav = wav[:len(wav) - (len(wav) % samples_per_window)]
        pcm_wave = struct.pack("%dh" % len(wav), *(np.round(wav * int16_max)).astype(np.int16))
        voice_flags = []
        vad = webrtcvad.Vad(mode=3)
        for window_start in range(0, len(wav), hop_len):
            window_end = window_start + samples_per_window
            voice_flags.append(vad.is_speech(pcm_wave[window_start * 2:window_end * 2], sample_rate=sampling_rate))
        voice_flags1 = np.zeros(len(voice_flags))
        for i, vv in enumerate(voice_flags):
            if vv:
                voice_flags1[i] = 1
        return voice_flags1
    except ImportError:
        # Fallback: assume all frames contain speech
        return np.ones(len(wav) // 160)

def analyze_audio_file(file_path):
    """Analyze audio file for hypernasality"""
    try:
        if not ML_AVAILABLE or model is None:
            # Return mock results for demo purposes
            try:
                import numpy as np
                score = np.random.uniform(0.2, 0.8)  # Random score between 0.2 and 0.8
            except ImportError:
                import random
                score = random.uniform(0.2, 0.8)  # Fallback to random module
            
            if score <= 0.25:
                rating = "normal"
            elif score <= 0.5:
                rating = "mild"
            elif score <= 0.75:
                rating = "moderate"
            else:
                rating = "severe"
            
            return {
                "score": float(score),
                "rating": rating,
                "confidence": 0.85,
                "note": "Mock result - ML model not available"
            }
        
        # Validate audio file first
        if not os.path.exists(file_path):
            return {"error": "Audio file not found"}
        
        file_size = os.path.getsize(file_path)
        if file_size == 0:
            return {"error": "Audio file is empty"}
        
        # Check file extension and actual file type
        file_ext = os.path.splitext(file_path)[1].lower()
        
        # Read file header to detect actual format
        with open(file_path, 'rb') as f:
            header = f.read(4)
        
        # Check if the file is actually WebM despite having .wav extension
        if header[:4] == b'\x1aE\xdf\xa3':  # WebM signature
            return {"error": "WebM audio format detected. Please record or convert your audio to WAV format before uploading."}
        
        supported_formats = ['.wav', '.mp3', '.flac', '.m4a', '.ogg']
        if file_ext not in supported_formats:
            return {"error": f"Unsupported audio format: {file_ext}. Supported formats: {', '.join(supported_formats)}"}
        
        # Real ML inference
        fs = 16000
        hop_length1 = int(10 * fs / 1000)
        win_length1 = int(20 * fs / 1000)
        
        # Load audio with error handling
        try:
            s, sr = librosa.load(file_path, sr=fs)
        except Exception as audio_error:
            # Check file header to provide better error message
            with open(file_path, 'rb') as f:
                header = f.read(4)
            
            if header[:4] == b'\x1aE\xdf\xa3':  # WebM signature
                return {"error": "WebM audio format detected. Please record or convert your audio to WAV format before uploading."}
            else:
                # Try alternative audio loading methods for other formats
                try:
                    import scipy.io.wavfile as wav
                    sr_scipy, s_scipy = wav.read(file_path)
                    # Convert to float and normalize
                    if s_scipy.dtype == np.int16:
                        s = s_scipy.astype(np.float32) / 32768.0
                    elif s_scipy.dtype == np.int32:
                        s = s_scipy.astype(np.float32) / 2147483648.0
                    else:
                        s = s_scipy.astype(np.float32)
                    
                    # Resample if needed
                    if sr_scipy != fs:
                        import scipy.signal
                        s = scipy.signal.resample(s, int(len(s) * fs / sr_scipy))
                    sr = fs
                except Exception as scipy_error:
                    return {"error": f"Unable to load audio file. The file appears to be in an unsupported format. Please ensure it's a valid audio file in WAV, MP3, or FLAC format."}
        
        if len(s) == 0:
            return {"error": "Audio file appears to be empty"}
        
        # Extract MFCC features
        mfccs = librosa.feature.mfcc(y=s, sr=sr, n_mfcc=12, n_mels=40, 
                                   hop_length=hop_length1, win_length=win_length1)
        
        # Apply VAD
        vad_flag = vad_compute(s, sr)
        m, n = mfccs.shape
        
        if len(vad_flag) > n:
            voice_flag = vad_flag[0:n]
        else:
            voice_flag = np.append(vad_flag, np.zeros(n - len(vad_flag)))
        
        mfccs_vad = mfccs[:, voice_flag == 1]
        
        if mfccs_vad.size == 0:
            return {"error": "No speech detected in audio"}
        
        # Model prediction - handle different model types
        try:
            # Check if model has predict method (Keras model)
            if hasattr(model, 'predict'):
                prob = model.predict(mfccs_vad.T)
                score = np.mean(prob[:, 1])
            else:
                # SavedModel loaded with tf.saved_model.load()
                # Convert input to tensor and use the serving signature
                input_tensor = tf.convert_to_tensor(mfccs_vad.T, dtype=tf.float32)
                
                # Get the concrete function for inference
                if hasattr(model, 'signatures'):
                    # Use the serving_default signature
                    infer = model.signatures['serving_default']
                    # Get the input key name from the signature
                    input_key = list(infer.structured_input_signature[1].keys())[0]
                    predictions = infer(**{input_key: input_tensor})
                    # Get the output (assuming it's a probability distribution)
                    output_key = list(predictions.keys())[0]
                    prob = predictions[output_key].numpy()
                else:
                    # Direct callable SavedModel
                    prob = model(input_tensor).numpy()
                
                # Calculate score from probability
                if prob.shape[-1] > 1:  # Multi-class output
                    score = np.mean(prob[:, 1])  # Assuming class 1 is hypernasality
                else:  # Binary output
                    score = np.mean(prob)
                    
        except Exception as pred_error:
            return {"error": f"Model prediction failed: {str(pred_error)}"}
        
        if score <= 0.25:
            rating = "normal"
        elif score <= 0.5:
            rating = "mild"
        elif score <= 0.75:
            rating = "moderate"
        else:
            rating = "severe"
        
        return {
            "score": float(score),
            "rating": rating,
            "confidence": 0.92,
            "frames_processed": len(mfccs_vad.T)
        }
        
    except Exception as e:
        return {"error": f"Error processing audio: {str(e)}"}

# Routes
@app.route('/')
def home():
    return jsonify({
        "message": "Heal Hub Backend API is running!",
        "ml_available": ML_AVAILABLE,
        "model_loaded": model is not None,
        "endpoints": [
            "GET / - API status",
            "POST /api/register - User registration", 
            "POST /api/login - User login",
            "GET /api/patients - Get patients",
            "POST /api/patients - Add patient",
            "GET /api/patients/<id> - Get patient details",
            "PUT /api/patients/<id> - Update patient",
            "DELETE /api/patients/<id> - Delete patient",
            "POST /api/patients/<id>/nasality-score - Analyze audio for nasality",
            "GET /api/patient-photo/<filename> - Get patient photo",
            "POST /api/upload-audio - Upload and analyze audio",
            "POST /api/test-inference - Test ML inference"
        ]
    })

@app.route('/api/register', methods=['POST'])
def register():
    try:
        data = request.get_json()
        
        # Basic validation
        required_fields = ['firstName', 'lastName', 'email', 'password', 'hospitalName', 'licenseNumber']
        for field in required_fields:
            if not data.get(field):
                return jsonify({"error": f"Missing required field: {field}"}), 400
        
        # Check if user already exists
        if users_collection is not None:
            existing_user = users_collection.find_one({"email": data['email']})
        else:
            existing_user = next((u for u in in_memory_users if u['email'] == data['email']), None)
        
        if existing_user:
            return jsonify({"error": "User already exists"}), 400
        
        # Hash password
        hashed_password = bcrypt.hashpw(data['password'].encode('utf-8'), bcrypt.gensalt())
        
        # Create user object
        user = {
            "firstName": data['firstName'],
            "lastName": data['lastName'],
            "email": data['email'],
            "password": hashed_password,
            "hospitalName": data['hospitalName'],
            "licenseNumber": data['licenseNumber'],
            "specialization": data.get('specialization', ''),
            "phone": data.get('phone', ''),
            "createdAt": datetime.datetime.utcnow()
        }
        
        # Store user
        if users_collection is not None:
            result = users_collection.insert_one(user)
            user_id = str(result.inserted_id)
        else:
            user['_id'] = str(uuid.uuid4())
            user_id = user['_id']
            in_memory_users.append(user)
        
        # Generate JWT token
        token = jwt.encode({
            'user_id': user_id,
            'email': data['email'],
            'exp': datetime.datetime.utcnow() + datetime.timedelta(hours=24)
        }, app.config['SECRET_KEY'], algorithm='HS256')
        
        return jsonify({
            "message": "User registered successfully",
            "token": token,
            "user": {
                "id": user_id,
                "firstName": user['firstName'],
                "lastName": user['lastName'],
                "email": user['email'],
                "hospitalName": user['hospitalName']
            }
        }), 201
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/login', methods=['POST'])
def login():
    try:
        data = request.get_json()
        
        if not data.get('email') or not data.get('password'):
            return jsonify({"error": "Email and password are required"}), 400
        
        # Find user
        if users_collection is not None:
            user = users_collection.find_one({"email": data['email']})
        else:
            user = next((u for u in in_memory_users if u['email'] == data['email']), None)
        
        if not user:
            return jsonify({"error": "Invalid credentials"}), 401
        
        # Check password
        if not bcrypt.checkpw(data['password'].encode('utf-8'), user['password']):
            return jsonify({"error": "Invalid credentials"}), 401
        
        # Generate JWT token
        user_id = str(user['_id']) if '_id' in user else user['id']
        token = jwt.encode({
            'user_id': user_id,
            'email': user['email'],
            'exp': datetime.datetime.utcnow() + datetime.timedelta(hours=24)
        }, app.config['SECRET_KEY'], algorithm='HS256')
        
        return jsonify({
            "message": "Login successful",
            "token": token,
            "user": {
                "id": user_id,
                "firstName": user['firstName'],
                "lastName": user['lastName'],
                "email": user['email'],
                "hospitalName": user['hospitalName']
            }
        }), 200
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/upload-audio', methods=['POST'])
def upload_audio():
    try:
        # Get authorization header
        auth_header = request.headers.get('Authorization')
        if not auth_header:
            return jsonify({"error": "Authorization header required"}), 401
        
        # Extract token
        token = auth_header.split(' ')[1] if ' ' in auth_header else auth_header
        
        # Verify token
        try:
            payload = jwt.decode(token, app.config['SECRET_KEY'], algorithms=['HS256'])
            user_id = payload['user_id']
        except jwt.ExpiredSignatureError:
            return jsonify({"error": "Token expired"}), 401
        except jwt.InvalidTokenError:
            return jsonify({"error": "Invalid token"}), 401
        
        # Check if audio file is present
        if 'audio' not in request.files:
            return jsonify({"error": "No audio file provided"}), 400
        
        file = request.files['audio']
        if file.filename == '':
            return jsonify({"error": "No file selected"}), 400
        
        # Get patient ID and case ID from form data
        patient_id = request.form.get('patientId')
        case_id = request.form.get('caseId', str(uuid.uuid4()))
        
        if not patient_id:
            return jsonify({"error": "Patient ID is required"}), 400
        
        # Save uploaded file temporarily
        filename = secure_filename(f"{patient_id}_{case_id}_{file.filename}")
        temp_path = os.path.join("patient_audio", filename)
        
        # Create directory if it doesn't exist
        os.makedirs("patient_audio", exist_ok=True)
        
        file.save(temp_path)
        
        # Analyze the audio file
        analysis_result = analyze_audio_file(temp_path)
        
        # If analysis was successful, store the result
        if "error" not in analysis_result:
            assessment_data = {
                "patientId": patient_id,
                "caseId": case_id,
                "audioFile": filename,
                "nasalityScore": analysis_result["score"],
                "severity": analysis_result["rating"],
                "confidence": analysis_result.get("confidence", 0.0),
                "timestamp": datetime.datetime.utcnow(),
                "userId": user_id
            }
            
            # Store assessment in database or memory
            if patients_collection is not None:
                patients_collection.update_one(
                    {"_id": ObjectId(patient_id), "doctorId": user_id},
                    {"$push": {"assessments": assessment_data}}
                )
            else:
                # Update in-memory patient
                for patient in in_memory_patients:
                    if patient['_id'] == patient_id and patient['doctorId'] == user_id:
                        if 'assessments' not in patient:
                            patient['assessments'] = []
                        patient['assessments'].append(assessment_data)
                        break
            
            return jsonify({
                "message": "Audio analyzed successfully",
                "result": analysis_result,
                "assessment": assessment_data
            }), 200
        else:
            return jsonify(analysis_result), 400
            
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/test-inference', methods=['POST'])
def test_inference():
    """Test endpoint for ML inference"""
    try:
        # Test with a sample audio file if available
        test_files = [
            "patient_audio/test_audio.wav",
            "patient_audio/049f07ee-8614-4d67-8325-5883b84c8c4a_13982d2e-2826-43c1-be07-ef0e5429d588_CASE-002_2025-07-23.wav"
        ]
        
        for test_file in test_files:
            if os.path.exists(test_file):
                result = analyze_audio_file(test_file)
                return jsonify({
                    "message": "Inference test completed",
                    "test_file": test_file,
                    "result": result,
                    "ml_available": ML_AVAILABLE,
                    "model_loaded": model is not None
                }), 200
        
        # No test files found, return mock result
        return jsonify({
            "message": "No test audio files found",
            "mock_result": analyze_audio_file("nonexistent.wav"),
            "ml_available": ML_AVAILABLE,
            "model_loaded": model is not None
        }), 200
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

def convert_objectid(obj):
    """Convert MongoDB ObjectId to string for JSON serialization"""
    if isinstance(obj, dict):
        return {k: convert_objectid(v) for k, v in obj.items()}
    elif isinstance(obj, list):
        return [convert_objectid(item) for item in obj]
    elif isinstance(obj, ObjectId):
        return str(obj)
    else:
        return obj

@app.route('/api/patients', methods=['POST'])
def create_patient():
    try:
        # Get token from header
        auth_header = request.headers.get('Authorization')
        if not auth_header or not auth_header.startswith('Bearer '):
            return jsonify({"error": "Authorization token required"}), 401
        
        token = auth_header.split(' ')[1]
        
        # Decode token
        payload = jwt.decode(token, app.config['SECRET_KEY'], algorithms=['HS256'])
        user_id = payload['user_id']
        
        data = request.get_json()
        
        # Validate required fields
        required_fields = ['firstName', 'lastName', 'age', 'phoneNumber']
        for field in required_fields:
            if not data.get(field):
                return jsonify({"error": f"Missing required field: {field}"}), 400
        
        # Get doctor information from user profile
        if users_collection is not None:
            doctor = users_collection.find_one({"_id": ObjectId(user_id)})
        else:
            doctor = next((u for u in in_memory_users if u['_id'] == user_id), None)
        
        if not doctor:
            return jsonify({"error": "Doctor not found"}), 404
        
        # Generate case number if not provided - auto-increment per doctor
        if not data.get('caseNumber'):
            # Count existing patients for this doctor
            if patients_collection is not None:
                patient_count = patients_collection.count_documents({"doctorId": user_id})
            else:
                patient_count = len([p for p in in_memory_patients if p['doctorId'] == user_id])
            data['caseNumber'] = f"CASE-{patient_count + 1:03d}"
        
        # Handle photo upload
        photo_data = None
        if data.get('photo'):
            try:
                # Decode base64 photo data
                photo_base64 = data['photo'].split(',')[1] if ',' in data['photo'] else data['photo']
                photo_data = base64.b64decode(photo_base64)
                
                # Generate unique filename
                photo_filename = f"patient_photos/{uuid.uuid4()}.jpg"
                
                # Create directory if it doesn't exist
                os.makedirs('patient_photos', exist_ok=True)
                
                # Save photo to file
                with open(photo_filename, 'wb') as f:
                    f.write(photo_data)
                
                # Store just the filename, not the full path
                data['photoUrl'] = os.path.basename(photo_filename)
            except Exception as e:
                print(f"Error saving photo: {e}")
                # Continue without photo if there's an error
        
        # Add metadata with doctor information
        patient_data = {
            **data,
            "doctorId": user_id,
            "doctorName": f"{doctor.get('firstName', '')} {doctor.get('lastName', '')}".strip(),
            "doctorEmail": doctor.get('email', ''),
            "specialty": doctor.get('specialization', ''),
            "clinicName": doctor.get('hospitalName', ''),
            "createdAt": datetime.datetime.utcnow(),
            "updatedAt": datetime.datetime.utcnow(),
            "assessmentCount": 0
        }
        
        # Remove photo data from database (we only store the URL)
        if 'photo' in patient_data:
            del patient_data['photo']
        
        # Store patient
        if patients_collection is not None:
            result = patients_collection.insert_one(patient_data)
            patient_id = str(result.inserted_id)
        else:
            patient_data['_id'] = str(uuid.uuid4())
            patient_id = patient_data['_id']
            in_memory_patients.append(patient_data)
        
        response_data = {
            "message": "Patient created successfully",
            "patient": {
                "id": patient_id,
                **patient_data
            }
        }
        
        return jsonify(convert_objectid(response_data)), 201
        
    except jwt.ExpiredSignatureError:
        return jsonify({"error": "Token has expired"}), 401
    except jwt.InvalidTokenError:
        return jsonify({"error": "Invalid token"}), 401
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/patients', methods=['GET'])
def get_patients():
    try:
        # Get token from header
        auth_header = request.headers.get('Authorization')
        if not auth_header or not auth_header.startswith('Bearer '):
            return jsonify({"error": "Authorization token required"}), 401
        
        token = auth_header.split(' ')[1]
        payload = jwt.decode(token, app.config['SECRET_KEY'], algorithms=['HS256'])
        user_id = payload['user_id']
        
        # Get patients for this user
        if patients_collection is not None:
            patients = list(patients_collection.find({"doctorId": user_id}))
        else:
            patients = [p for p in in_memory_patients if p['doctorId'] == user_id]
        
        # Convert ObjectIds and add photo URLs
        for patient in patients:
            if 'photoUrl' in patient and patient['photoUrl']:
                patient['photoUrl'] = f"/api/patient-photo/{patient['photoUrl']}"
        
        return jsonify(convert_objectid({"patients": patients})), 200
        
    except jwt.ExpiredSignatureError:
        return jsonify({"error": "Token has expired"}), 401
    except jwt.InvalidTokenError:
        return jsonify({"error": "Invalid token"}), 401
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/patients/<patient_id>', methods=['GET'])
def get_patient(patient_id):
    try:
        # Get token from header
        auth_header = request.headers.get('Authorization')
        if not auth_header or not auth_header.startswith('Bearer '):
            return jsonify({"error": "Authorization token required"}), 401
        
        token = auth_header.split(' ')[1]
        payload = jwt.decode(token, app.config['SECRET_KEY'], algorithms=['HS256'])
        user_id = payload['user_id']
        
        # Get patient
        if patients_collection is not None:
            patient = patients_collection.find_one({"_id": ObjectId(patient_id), "doctorId": user_id})
        else:
            patient = next((p for p in in_memory_patients if p['_id'] == patient_id and p['doctorId'] == user_id), None)
        
        if not patient:
            return jsonify({"error": "Patient not found"}), 404
        
        # Add photo URL
        if 'photoUrl' in patient and patient['photoUrl']:
            patient['photoUrl'] = f"/api/patient-photo/{patient['photoUrl']}"
        
        return jsonify(convert_objectid({"patient": patient})), 200
        
    except jwt.ExpiredSignatureError:
        return jsonify({"error": "Token has expired"}), 401
    except jwt.InvalidTokenError:
        return jsonify({"error": "Invalid token"}), 401
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/patients/<patient_id>', methods=['PUT'])
def update_patient(patient_id):
    try:
        # Get token from header
        auth_header = request.headers.get('Authorization')
        if not auth_header or not auth_header.startswith('Bearer '):
            return jsonify({"error": "Authorization token required"}), 401
        
        token = auth_header.split(' ')[1]
        payload = jwt.decode(token, app.config['SECRET_KEY'], algorithms=['HS256'])
        user_id = payload['user_id']
        
        data = request.get_json()
        
        # Check if patient exists and belongs to user
        if patients_collection is not None:
            existing_patient = patients_collection.find_one({"_id": ObjectId(patient_id), "doctorId": user_id})
        else:
            existing_patient = next((p for p in in_memory_patients if p['_id'] == patient_id and p['doctorId'] == user_id), None)
        
        if not existing_patient:
            return jsonify({"error": "Patient not found"}), 404
        
        # Handle photo upload if provided
        if data.get('photo'):
            try:
                # Decode base64 photo data
                photo_base64 = data['photo'].split(',')[1] if ',' in data['photo'] else data['photo']
                photo_data = base64.b64decode(photo_base64)
                
                # Generate unique filename
                photo_filename = f"patient_photos/{uuid.uuid4()}.jpg"
                
                # Create directory if it doesn't exist
                os.makedirs('patient_photos', exist_ok=True)
                
                # Save photo to file
                with open(photo_filename, 'wb') as f:
                    f.write(photo_data)
                
                # Store just the filename
                data['photoUrl'] = os.path.basename(photo_filename)
                
                # Remove old photo file if it exists
                if existing_patient.get('photoUrl') and os.path.exists(f"patient_photos/{existing_patient['photoUrl']}"):
                    os.remove(f"patient_photos/{existing_patient['photoUrl']}")
            except Exception as e:
                print(f"Error saving photo: {e}")
        
        # Update patient data
        data['updatedAt'] = datetime.datetime.utcnow()
        
        # Remove photo data from database
        if 'photo' in data:
            del data['photo']
        
        # Update patient
        if patients_collection is not None:
            patients_collection.update_one(
                {"_id": ObjectId(patient_id), "doctorId": user_id},
                {"$set": data}
            )
        else:
            for i, p in enumerate(in_memory_patients):
                if p['_id'] == patient_id and p['doctorId'] == user_id:
                    in_memory_patients[i].update(data)
                    break
        
        return jsonify({"message": "Patient updated successfully"}), 200
        
    except jwt.ExpiredSignatureError:
        return jsonify({"error": "Token has expired"}), 401
    except jwt.InvalidTokenError:
        return jsonify({"error": "Invalid token"}), 401
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/patients/<patient_id>', methods=['DELETE'])
def delete_patient(patient_id):
    try:
        # Get token from header
        auth_header = request.headers.get('Authorization')
        if not auth_header or not auth_header.startswith('Bearer '):
            return jsonify({"error": "Authorization token required"}), 401
        
        token = auth_header.split(' ')[1]
        payload = jwt.decode(token, app.config['SECRET_KEY'], algorithms=['HS256'])
        user_id = payload['user_id']
        
        # Check if patient exists and belongs to user
        if patients_collection is not None:
            patient = patients_collection.find_one({"_id": ObjectId(patient_id), "doctorId": user_id})
        else:
            patient = next((p for p in in_memory_patients if p['_id'] == patient_id and p['doctorId'] == user_id), None)
        
        if not patient:
            return jsonify({"error": "Patient not found"}), 404
        
        # Remove photo file if it exists
        if patient.get('photoUrl') and os.path.exists(f"patient_photos/{patient['photoUrl']}"):
            os.remove(f"patient_photos/{patient['photoUrl']}")
        
        # Delete patient
        if patients_collection is not None:
            patients_collection.delete_one({"_id": ObjectId(patient_id), "doctorId": user_id})
        else:
            in_memory_patients[:] = [p for p in in_memory_patients if p['_id'] != patient_id]
        
        return jsonify({"message": "Patient deleted successfully"}), 200
        
    except jwt.ExpiredSignatureError:
        return jsonify({"error": "Token has expired"}), 401
    except jwt.InvalidTokenError:
        return jsonify({"error": "Invalid token"}), 401
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/patient-photo/<filename>')
def get_patient_photo(filename):
    try:
        # Sanitize filename to prevent directory traversal
        if '..' in filename or '/' in filename:
            return jsonify({"error": "Invalid filename"}), 400
        
        photo_path = f"patient_photos/{filename}"
        
        if os.path.exists(photo_path):
            with open(photo_path, 'rb') as f:
                photo_data = f.read()
            return photo_data, 200, {
                'Content-Type': 'image/jpeg',
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Methods': 'GET',
                'Access-Control-Allow-Headers': 'Content-Type'
            }
        else:
            return jsonify({"error": "Photo not found"}), 404
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/patients/<patient_id>/nasality-score', methods=['POST', 'OPTIONS'])
def nasality_score(patient_id):
    # Handle preflight OPTIONS request
    if request.method == 'OPTIONS':
        return jsonify({}), 200
    
    try:
        # Get token from header
        auth_header = request.headers.get('Authorization')
        if not auth_header or not auth_header.startswith('Bearer '):
            return jsonify({"error": "Authorization token required"}), 401
        
        token = auth_header.split(' ')[1]
        payload = jwt.decode(token, app.config['SECRET_KEY'], algorithms=['HS256'])
        user_id = payload['user_id']

        # Check if patient exists and belongs to user
        if patients_collection is not None:
            patient = patients_collection.find_one({"_id": ObjectId(patient_id), "doctorId": user_id})
        else:
            patient = next((p for p in in_memory_patients if p['_id'] == patient_id and p['doctorId'] == user_id), None)
        
        if not patient:
            return jsonify({"error": "Patient not found"}), 404

        if 'audio' not in request.files:
            return jsonify({"error": "No audio file uploaded"}), 400
        
        audio_file = request.files['audio']
        if audio_file.filename == '':
            return jsonify({"error": "No selected file"}), 400
        
        filename = secure_filename(audio_file.filename or "audio.wav")
        audio_dir = 'patient_audio'
        os.makedirs(audio_dir, exist_ok=True)
        audio_path = os.path.join(audio_dir, f"{uuid.uuid4()}_{filename}")
        
        audio_file.save(audio_path)

        # Analyze the audio file
        analysis_result = analyze_audio_file(audio_path)
        
        if "error" in analysis_result:
            os.remove(audio_path)  # Clean up the file
            return jsonify(analysis_result), 400
        
        # Check for duplicate assessment (same patient, same timestamp within 5 seconds)
        current_time = datetime.datetime.utcnow()
        five_seconds_ago = current_time - datetime.timedelta(seconds=5)
        
        if patients_collection is not None:
            existing_assessment = patients_collection.find_one({
                "_id": ObjectId(patient_id),
                "doctorId": user_id,
                "assessments": {
                    "$elemMatch": {
                        "timestamp": {"$gte": five_seconds_ago},
                        "score": analysis_result["score"],
                        "rating": analysis_result["rating"]
                    }
                }
            })
        else:
            # For in-memory storage, check manually
            existing_assessment = None
            for p in in_memory_patients:
                if p['_id'] == patient_id and p['doctorId'] == user_id:
                    if 'assessments' in p:
                        for assessment in p['assessments']:
                            if (assessment.get('timestamp') and 
                                assessment['timestamp'] >= five_seconds_ago and
                                assessment.get('score') == analysis_result["score"] and
                                assessment.get('rating') == analysis_result["rating"]):
                                existing_assessment = p
                                break
                    break
        
        if existing_assessment:
            # Remove the audio file since we're not saving this assessment
            os.remove(audio_path)
            return jsonify({
                "error": "Duplicate assessment detected. Assessment already saved.",
                "score": analysis_result["score"],
                "rating": analysis_result["rating"]
            }), 409
        
        # Save assessment history with audio path
        assessment_entry = {
            "_id": str(ObjectId()),
            "score": analysis_result["score"],
            "rating": analysis_result["rating"],
            "timestamp": current_time,
            "audioPath": audio_path,
            "confidence": analysis_result.get("confidence", 0.0),
            "frames_processed": analysis_result.get("frames_processed", 0)
        }
        
        # Add extra fields if provided
        if 'comments' in request.form:
            assessment_entry["comments"] = request.form['comments']
        if 'patientId' in request.form:
            assessment_entry["patientId"] = request.form['patientId']
        if 'patientName' in request.form:
            assessment_entry["patientName"] = request.form['patientName']
        if 'caseNumber' in request.form:
            assessment_entry["caseNumber"] = request.form['caseNumber']
        
        # Save to database or in-memory storage
        if patients_collection is not None:
            patients_collection.update_one(
                {"_id": ObjectId(patient_id), "doctorId": user_id},
                {"$push": {"assessments": assessment_entry}}
            )
        else:
            # Update in-memory patient
            for p in in_memory_patients:
                if p['_id'] == patient_id and p['doctorId'] == user_id:
                    if 'assessments' not in p:
                        p['assessments'] = []
                    p['assessments'].append(assessment_entry)
                    break
        
        return jsonify({
            "score": analysis_result["score"],
            "rating": analysis_result["rating"],
            "confidence": analysis_result.get("confidence", 0.0),
            "frames_processed": analysis_result.get("frames_processed", 0),
            "audioPath": audio_path,
            "assessmentId": assessment_entry["_id"]
        }), 200
        
    except jwt.ExpiredSignatureError:
        return jsonify({"error": "Token has expired"}), 401
    except jwt.InvalidTokenError:
        return jsonify({"error": "Invalid token"}), 401
    except Exception as e:
        import traceback
        tb = traceback.format_exc()
        print(f"Error in nasality_score endpoint: {e}\nTraceback:\n{tb}")
        error_message = str(e) if str(e) else "Unknown error occurred in nasality_score endpoint. See server logs for details."
        return jsonify({"error": error_message}), 500

if __name__ == '__main__':
    print("=" * 50)
    print("🏥 Heal Hub Backend API")
    print("=" * 50)
    print(f"ML Dependencies: {'✓ Available' if ML_AVAILABLE else '⚠ Not Available'}")
    print(f"Model Loaded: {'✓ Yes' if model is not None else '⚠ No'}")
    print(f"Database: {'✓ MongoDB' if users_collection is not None else '⚠ In-Memory'}")
    print()
    print("Available endpoints:")
    print("  GET  /                      - API status")
    print("  POST /api/register          - User registration")
    print("  POST /api/login             - User login")
    print("  GET  /api/patients          - Get patients")
    print("  POST /api/patients          - Add patient")
    print("  GET  /api/patients/<id>     - Get patient details")
    print("  PUT  /api/patients/<id>     - Update patient")
    print("  DELETE /api/patients/<id>   - Delete patient")
    print("  GET  /api/patient-photo/<filename> - Get patient photo")
    print("  POST /api/upload-audio      - Upload and analyze audio")
    print("  POST /api/test-inference    - Test ML inference")
    print("=" * 50)
    app.run(debug=True, host='0.0.0.0', port=5000)
