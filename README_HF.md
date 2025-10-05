---
title: Hypernasality Assessment System
emoji: 🩺
colorFrom: blue
colorTo: green
sdk: docker
pinned: false
license: mit
---

# Hypernasality Assessment System - Doctor Portal

A professional medical tool for hypernasality assessment, built with modern web technologies to help doctors assess and track patient hypernasality scores using AI/ML models.

## Features

- 🩺 Doctor registration and authentication
- 👥 Patient management (add, edit, view)
- 🎙️ Audio recording and upload
- 🤖 AI-powered hypernasality score calculation
- 📊 Assessment history and reports
- 📈 Real-time dashboard statistics
- 📤 Export functionality (CSV, reports)

## Technology Stack

### Frontend
- **React** with TypeScript
- **Vite** for build tooling
- **Tailwind CSS** for styling
- **shadcn/ui** for UI components
- **React Router** for navigation
- **Recharts** for data visualization

### Backend
- **Flask** web framework
- **TensorFlow** for ML model inference
- **MongoDB** for data storage
- **librosa** for audio processing
- **JWT** for authentication

### AI/ML
- **TensorFlow** model for hypernasality detection
- **librosa** for audio feature extraction
- **numpy** for numerical computations

## Usage

1. **Doctor Registration**: Create an account or login
2. **Patient Management**: Add and manage patient information
3. **Audio Analysis**: Record or upload audio samples
4. **Assessment**: Get AI-powered hypernasality scores
5. **Reports**: View and export assessment reports

## Model Information

The system uses a trained deep neural network model specifically designed for hypernasality detection in speech audio. The model analyzes acoustic features extracted from speech samples to provide accurate hypernasality scores.

## Development

This application is containerized using Docker and runs on Hugging Face Spaces. The container includes:
- Frontend build (React/Vite)
- Backend server (Flask)
- ML model for inference
- All necessary dependencies

## License

MIT License - See LICENSE file for details.

## Support

For issues or questions, please create an issue in the repository.
