# VoxNote – Real-Time Speech to Text

VoxNote is a web-based speech-to-text application that converts spoken words into text in real time. Users can transcribe speech, save their transcriptions, and manage their transcription history.

## Live Application

https://voxnote-bice.vercel.app

## Features

- Real-time speech-to-text transcription.
- English and Hindi language selection.
- Start and stop voice recording.
- Save transcriptions to a database.
- View saved transcription history.
- Edit and delete saved transcriptions.
- Persistent storage using a relational database.

## Technology Stack

### Frontend
- React.js
- Vite
- JavaScript
- CSS
- Web Speech API

### Backend
- Node.js
- Express.js
- REST APIs

### Database
- TiDB Cloud (MySQL-compatible relational database)

### Deployment
- Frontend: Vercel
- Backend: Render

## Project Structure

```text
VoxNote/
├── client/
│   ├── src/
│   └── package.json
├── server/
│   ├── src/
│   └── package.json
└── README.md
```

## Running the Project Locally

### 1. Clone the repository

```bash
git clone https://github.com/parinithaj05/VoxNote.git
cd VoxNote
```

### 2. Start the backend

```bash
cd server
npm install
```

Create a `.env` file inside the `server` folder and configure your database connection variables.

Start the backend:

```bash
npm start
```

### 3. Start the frontend

Open another terminal:

```bash
cd client
npm install
npm run dev
```

Open the local URL displayed by Vite in your browser.

## How It Works

1. The user selects a transcription language.
2. The application accesses the microphone with the user's permission.
3. The Web Speech API converts speech into text.
4. The user can save the transcription.
5. The backend handles API requests and stores the transcription in the relational database.
6. Users can view, edit, and delete their saved transcriptions.

## Future Improvements

- Automatic multilingual language detection.
- Improved recognition of mixed Hindi-English speech.
- Additional language support.
- Enhanced transcription accuracy.