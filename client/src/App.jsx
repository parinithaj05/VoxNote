import { useState, useRef, useEffect } from "react";
import "./index.css";

const API_URL = "https://voxnote-api.onrender.com/api/transcriptions";

function App() {
    const [activePage, setActivePage] = useState("transcribe");
    const [transcription, setTranscription] = useState("");
    const [language, setLanguage] = useState("Auto Detect");
    const [isRecording, setIsRecording] = useState(false);
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(false);

    const recognitionRef = useRef(null);
    const finalTranscriptRef = useRef("");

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
    }, []);

    // Start recording
    const startRecording = () => {
        const SpeechRecognition =
            window.SpeechRecognition ||
            window.webkitSpeechRecognition;

        if (!SpeechRecognition) {
            alert("Please use Google Chrome for speech recognition.");
            return;
        }

        const recognition = new SpeechRecognition();

        recognition.continuous = true;
        recognition.interimResults = true;

        recognition.lang =
            language === "Hindi" ? "hi-IN" : "en-IN";

        recognition.onstart = () => {
            setIsRecording(true);
        };

        recognition.onresult = (event) => {
            let interimTranscript = "";
            let finalTranscript = finalTranscriptRef.current;

            for (let i = event.resultIndex; i < event.results.length; i++) {
                const text = event.results[i][0].transcript;

                if (event.results[i].isFinal) {
                    finalTranscript += text + " ";
                } else {
                    interimTranscript += text;
                }
            }

            finalTranscriptRef.current = finalTranscript;

            setTranscription(finalTranscript + interimTranscript);
        };

        recognition.onerror = (event) => {
            console.error("Speech recognition error:", event.error);

            if (event.error !== "no-speech" && event.error !== "aborted") {
                alert("Speech recognition error: " + event.error);
            }
        };

        recognition.onend = () => {
            setIsRecording(false);
        };

        recognitionRef.current = recognition;

        finalTranscriptRef.current = "";
        setTranscription("");

        try {
            recognition.start();
        } catch (error) {
            console.error(error);
            setIsRecording(false);
        }
    };

    // Stop recording
    const stopRecording = () => {
        if (recognitionRef.current) {
            recognitionRef.current.stop();
            recognitionRef.current = null;
        }

        setIsRecording(false);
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
            finalTranscriptRef.current = "";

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
                                Speak naturally and watch your words
                                appear as text.
                            </p>
                        </div>

                        <div className="transcription-card">

                            <div className="card-header">

                                <div>
                                    <h3>New Transcription</h3>
                                    <p>Start speaking to generate text.</p>
                                </div>

                                <select
                                    value={language}
                                    onChange={(e) => setLanguage(e.target.value)}
                                    disabled={isRecording}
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
                                        : "Ready to record"}
                                </h3>

                                <p>
                                    {isRecording
                                        ? "Speak clearly into your microphone."
                                        : "Click below to start speaking."}
                                </p>

                                {!isRecording ? (

                                    <button
                                        className="record-button"
                                        onClick={startRecording}
                                    >
                                        🎤 Start Recording
                                    </button>

                                ) : (

                                    <button
                                        className="record-button stop-button"
                                        onClick={stopRecording}
                                    >
                                        ⏹ Stop Recording
                                    </button>

                                )}

                            </div>

                            <div className="text-area-container">

                                <label>Transcription Text</label>

                                <textarea
                                    placeholder="Your transcribed speech will appear here..."
                                    value={transcription}
                                    onChange={(e) => {
                                        setTranscription(e.target.value);
                                        finalTranscriptRef.current = e.target.value;
                                    }}
                                />

                                <div className="text-footer">

                                    <span>
                                        {transcription.length} characters
                                    </span>

                                    <button
                                        className="save-button"
                                        onClick={saveTranscription}
                                        disabled={isRecording || loading}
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