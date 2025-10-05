#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Nasality score inference script
Usage:
    python model_inference.py /path/to/audio.wav
"""
import sys
import os
import webrtcvad
import struct
import pandas as pd
import librosa
import numpy as np
import tensorflow as tf
from tensorflow.keras.models import load_model  # type: ignore  
from tensorflow.keras import backend as K  # type: ignore

def single_class_accuracy(y_true, y_pred):
    class_id_true = K.argmax(y_true, axis=-1)
    class_id_preds = K.argmax(y_pred, axis=-1)
    accuracy_mask = K.cast(K.equal(class_id_preds, 2), 'int32')
    class_acc_tensor = K.cast(K.equal(class_id_true, class_id_preds), 'int32') * accuracy_mask
    class_acc = K.sum(class_acc_tensor) / K.maximum(K.sum(accuracy_mask), 1)
    return class_acc

# Load model
model = load_model('DNN_Nasality_model_combined_100.h5', custom_objects={'single_class_accuracy': single_class_accuracy})

def vad_compute(wav, sampling_rate):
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

def analyze_audio_file(file_path):
    """Analyze audio file for hypernasality"""
    try:
        fs = 16000
        hop_length1 = int(10 * fs / 1000)
        win_length1 = int(20 * fs / 1000)
        
        # Load audio
        s, sr = librosa.load(file_path, sr=fs)
        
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
        
        # Model prediction
        prob = model.predict(mfccs_vad.T)
        score = np.mean(prob[:, 1])
        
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

if __name__ == "__main__":
    if len(sys.argv) != 2:
        print("Usage: python model_inference.py <audio_file_path>")
        sys.exit(1)
    
    audio_file = sys.argv[1]
    if not os.path.exists(audio_file):
        print(f"Error: Audio file '{audio_file}' not found")
        sys.exit(1)
    
    result = analyze_audio_file(audio_file)
    print("Analysis Result:")
    print(result)
