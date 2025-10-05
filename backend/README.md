# Heal Hub Backend API

A Flask-based REST API for user authentication with MongoDB integration.

## Features

- User registration with password hashing
- User login with JWT token authentication
- User profile retrieval
- MongoDB database integration
- CORS enabled for frontend integration

## Setup Instructions

### 1. Install Dependencies

```bash
pip install -r requirements.txt
```

### 2. MongoDB Setup

Make sure MongoDB is running on your system. You can install it locally or use MongoDB Atlas.

For local MongoDB:
```bash
# On macOS with Homebrew
brew install mongodb-community
brew services start mongodb-community

# On Ubuntu
sudo apt-get install mongodb
sudo systemctl start mongodb
```

### 3. Environment Variables

Create a `.env` file in the backend directory with the following variables:

```
MONGODB_URI=mongodb://localhost:27017/4
SECRET_KEY=your-super-secret-key-change-this-in-production
```

### 4. Run the Application

```bash
python app.py
```

The server will start on `http://localhost:5000`

## API Endpoints

### Register User
- **POST** `/api/register`
- **Body:**
```json
{
  "username": "john_doe",
  "email": "john@example.com",
  "password": "password123",
  "fullName": "John Doe"
}
```

### Login User
- **POST** `/api/login`
- **Body:**
```json
{
  "email": "john@example.com",
  "password": "password123"
}
```

### Get User Profile
- **GET** `/api/profile`
- **Headers:** `Authorization: Bearer <token>`

## Database Schema

### Users Collection
```json
{
  "_id": "ObjectId",
  "username": "string",
  "email": "string",
  "password": "string (hashed)",
  "fullName": "string",
  "createdAt": "datetime",
  "role": "string (default: 'user')"
}
```

## Security Features

- Password hashing using bcrypt
- JWT token authentication
- Input validation
- CORS protection
- Error handling 