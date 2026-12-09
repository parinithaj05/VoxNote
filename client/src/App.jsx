import { useState, useRef, useEffect } from "react";
import "./index.css";

const API_URL = "https://voxnote-api.onrender.com/api/transcriptions";

function App() {
    const [activePage, setActivePage] = useState("transcribe");
    const [transcription, setTranscription] = useState("");
    const [language, setLanguage] = useState("Auto Detect");
    const [isRecording, setIsRecording] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(false);

    const mediaRecorderRef = useRef(null);
    const audioChunksRef = useRef([]);
    const streamRef = useRef(null);

    // Fetch transcription history
    const fetchTranscriptions = async () => {
        try {
            const response = await fetch(API_URL);
            const result = await response.json();

            if (result.success) {
                setHistory(result.data);
            }

        } catch (error) {
            console.error("Error fetching history:", error);
        }
    };

    useEffect(() => {
        fetchTranscriptions();

        return () => {
            if (mediaRecorderRef.current?.state === "recording") {
                mediaRecorderRef.current.stop();
            }

            streamRef.current?.getTracks().forEach(track => track.stop());
        };
    }, []);

    // Start recording
    const startRecording = async () => {
        try {
            if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
                alert("Your browser does not support audio recording. Please use Google Chrome.");
                return;
            }

            const stream = await navigator.mediaDevices.getUserMedia({
                audio: true
            });

            streamRef.current = stream;
            audioChunksRef.current = [];

            const supportedTypes = [
                "audio/webm;codecs=opus",
                "audio/webm",
                "audio/mp4"
            ];

            const mimeType = supportedTypes.find(type =>
                MediaRecorder.isTypeSupported(type)
            );

            const recorder = mimeType
                ? new MediaRecorder(stream, { mimeType })
                : new MediaRecorder(stream);

            mediaRecorderRef.current = recorder;

            recorder.ondataavailable = (event) => {
                if (event.data && event.data.size > 0) {
                    audioChunksRef.current.push(event.data);
                }
            };

            recorder.onstop = async () => {
                setIsRecording(false);
                setIsProcessing(true);

                const audioBlob = new Blob(audioChunksRef.current, {
                    type: recorder.mimeType || "audio/webm"
                });

                stream.getTracks().forEach(track => track.stop());
                streamRef.current = null;

                try {
                    if (audioBlob.size === 0) {
                        throw new Error("No audio was recorded. Please try again.");
                    }

                    const formData = new FormData();

                    const extension = audioBlob.type.includes("mp4")
                        ? "mp4"
                        : "webm";

                    formData.append(
                        "audio",
                        audioBlob,
                        `recording.${extension}`
                    );

                    formData.append("language", language);

                    const response = await fetch(`${API_URL}/transcribe`, {
                        method: "POST",
                        body: formData
                    });

                    const result = await response.json();

                    if (!response.ok) {
                        throw new Error(
                            result.message || "Transcription failed."
                        );
                    }

                    setTranscription(result.transcription || "");

                    if (!result.transcription?.trim()) {
                        alert("No speech was detected. Please try recording again.");
                    }

                } catch (error) {
                    console.error("Transcription error:", error);
                    alert(error.message || "Unable to transcribe audio.");
                } finally {
                    setIsProcessing(false);
                    mediaRecorderRef.current = null;
                    audioChunksRef.current = [];
                }
            };

            recorder.start();

            setTranscription("");
            setIsRecording(true);

        } catch (error) {
            console.error("Microphone error:", error);

            if (error.name === "NotAllowedError") {
                alert("Please allow microphone access in your browser.");
            } else {
                alert("Unable to access your microphone: " + error.message);
            }

            streamRef.current?.getTracks().forEach(track => track.stop());
            streamRef.current = null;
        }
    };

    // Stop recording
    const stopRecording = () => {
        if (mediaRecorderRef.current?.state === "recording") {
            mediaRecorderRef.current.stop();
        }
    };

    // Save transcription to MySQL
    const saveTranscription = async () => {
        if (!transcription.trim()) {
            alert("Please enter some text first.");
            return;
        }

        try {
            setLoading(true);

            const response = await fetch(API_URL, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    title: `Transcription ${Date.now()}`,
                    content: transcription,
                    language: language
                })
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message);
            }

            alert("Transcription saved to MySQL successfully!");

            setTranscription("");

            await fetchTranscriptions();

        } catch (error) {
            console.error(error);
            alert("Unable to save transcription.");
        } finally {
            setLoading(false);
        }
    };

    // Edit transcription
    const editTranscription = async (item) => {
        const updatedContent = window.prompt(
            "Edit your transcription:",
            item.content
        );

        if (updatedContent === null || !updatedContent.trim()) {
            return;
        }

        try {
            const response = await fetch(`${API_URL}/${item.id}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    title: item.title,
                    content: updatedContent
                })
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message);
            }

            alert("Transcription updated successfully!");

            fetchTranscriptions();

        } catch (error) {
            console.error(error);
            alert("Unable to update transcription.");
        }
    };

    // Delete transcription
    const deleteTranscription = async (id) => {
        const confirmDelete = window.confirm(
            "Are you sure you want to delete this transcription?"
        );

        if (!confirmDelete) return;

        try {
            const response = await fetch(`${API_URL}/${id}`, {
                method: "DELETE"
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message);
            }

            alert("Transcription deleted successfully!");

            fetchTranscriptions();

        } catch (error) {
            console.error(error);
            alert("Unable to delete transcription.");
        }
    };

    return (
        <div className="app-container">

            <aside className="sidebar">

                <div className="brand">
                    <span className="brand-icon">🎙</span>
                    <h2>VoxNote</h2>
                </div>

                <p className="menu-heading">MENU</p>

                <button
                    className={activePage === "transcribe" ? "nav-item active" : "nav-item"}
                    onClick={() => setActivePage("transcribe")}
                >
                    🎤 Transcribe
                </button>

                <button
                    className={activePage === "history" ? "nav-item active" : "nav-item"}
                    onClick={() => setActivePage("history")}
                >
                    📁 History
                </button>

                <div className="sidebar-footer">
                    <p>VoxNote v1.0</p>
                    <small>Speech to Text Platform</small>
                </div>

            </aside>

            <main className="main-content">

                <header className="topbar">

                    <div>
                        <h2>
                            {activePage === "transcribe"
                                ? "Speech Transcription"
                                : "Transcription History"}
                        </h2>

                        <p>
                            {activePage === "transcribe"
                                ? "Convert your speech into text instantly."
                                : "Access your saved transcriptions."}
                        </p>
                    </div>

                    <div className="profile">
                        <span>👤</span>
                        <span>My Workspace</span>
                    </div>

                </header>

                {activePage === "transcribe" && (

                    <section className="transcribe-section">

                        <div className="welcome-card">
                            <h1>Turn your voice into text.</h1>

                            <p>
                                Speak naturally in Hindi, English,
                                or a mixture of both.
                            </p>
                        </div>

                        <div className="transcription-card">

                            <div className="card-header">

                                <div>
                                    <h3>New Transcription</h3>
                                    <p>Speak naturally and let AI identify your language.</p>
                                </div>

                                <select
                                    value={language}
                                    onChange={(e) => setLanguage(e.target.value)}
                                    disabled={isRecording || isProcessing}
                                >
                                    <option>Auto Detect</option>
                                    <option>English</option>
                                    <option>Hindi</option>
                                </select>

                            </div>

                            <div className="recording-area">

                                <div className={isRecording ? "mic-icon recording" : "mic-icon"}>
                                    🎙
                                </div>

                                <h3>
                                    {isRecording
                                        ? "Recording in progress..."
                                        : isProcessing
                                            ? "Detecting language and transcribing..."
                                            : "Ready to record"}
                                </h3>

                                <p>
                                    {isRecording
                                        ? "Speak naturally. Click stop when finished."
                                        : isProcessing
                                            ? "Please wait while AI processes your audio."
                                            : "Click below to start speaking."}
                                </p>

                                {!isRecording && !isProcessing ? (

                                    <button
                                        className="record-button"
                                        onClick={startRecording}
                                    >
                                        🎤 Start Recording
                                    </button>

                                ) : isRecording ? (

                                    <button
                                        className="record-button stop-button"
                                        onClick={stopRecording}
                                    >
                                        ⏹ Stop Recording
                                    </button>

                                ) : (

                                    <button
                                        className="record-button"
                                        disabled
                                    >
                                        Processing...
                                    </button>

                                )}

                            </div>

                            <div className="text-area-container">

                                <label>Transcription Text</label>

                                <textarea
                                    placeholder="Your transcribed speech will appear here..."
                                    value={transcription}
                                    onChange={(e) => setTranscription(e.target.value)}
                                />

                                <div className="text-footer">

                                    <span>
                                        {transcription.length} characters
                                    </span>

                                    <button
                                        className="save-button"
                                        onClick={saveTranscription}
                                        disabled={isRecording || isProcessing || loading}
                                    >
                                        {loading
                                            ? "Saving..."
                                            : "💾 Save Transcription"}
                                    </button>

                                </div>

                            </div>

                        </div>

                    </section>

                )}

                {activePage === "history" && (

                    <section className="history-section">

                        <div className="history-header">

                            <div>
                                <h3>All Transcriptions</h3>
                                <p>{history.length} saved transcriptions</p>
                            </div>

                        </div>

                        {history.length === 0 ? (

                            <div className="empty-state">

                                <span>📂</span>

                                <h3>No transcriptions yet</h3>

                                <p>
                                    Your saved transcriptions will
                                    appear here.
                                </p>

                                <button
                                    onClick={() => setActivePage("transcribe")}
                                >
                                    Create Transcription
                                </button>

                            </div>

                        ) : (

                            <div className="history-list">

                                {history.map((item) => (

                                    <div className="history-card" key={item.id}>

                                        <div className="history-card-header">

                                            <h3>{item.title}</h3>

                                            <div className="history-actions">

                                                <button
                                                    className="edit-button"
                                                    onClick={() => editTranscription(item)}
                                                >
                                                    Edit
                                                </button>

                                                <button
                                                    className="delete-button"
                                                    onClick={() => deleteTranscription(item.id)}
                                                >
                                                    Delete
                                                </button>

                                            </div>

                                        </div>

                                        <p>{item.content}</p>

                                        <div className="history-meta">

                                            <span>🌐 {item.language}</span>

                                            <span>
                                                {new Date(item.created_at).toLocaleString()}
                                            </span>

                                        </div>

                                    </div>

                                ))}

                            </div>

                        )}

                    </section>

                )}

            </main>

        </div>
    );
}

export default App;