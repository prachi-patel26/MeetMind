import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  CircleStop,
  FileAudio,
  Loader2,
  LogIn,
  Mic,
  Play,
  RefreshCcw,
  Save,
  ShieldCheck,
  UploadCloud
} from "lucide-react";

import { API_BASE_URL, listMeetings, loginUser, registerUser, uploadMeeting } from "../lib/api";

const DEFAULT_EMAIL = "local@meetmind.test";
const DEFAULT_PASSWORD = "meetmind-local-demo";

function getSpeechRecognition() {
  return window.SpeechRecognition ?? window.webkitSpeechRecognition ?? null;
}

function chooseMimeType() {
  const candidates = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"];
  return candidates.find((type) => MediaRecorder.isTypeSupported(type)) ?? "";
}

function formatDuration(seconds) {
  const minutes = Math.floor(seconds / 60)
    .toString()
    .padStart(2, "0");
  const rest = Math.floor(seconds % 60)
    .toString()
    .padStart(2, "0");
  return `${minutes}:${rest}`;
}

function createRecordingFile(blob) {
  const extension = blob.type.includes("mp4") ? "m4a" : "webm";
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  return new File([blob], `meetmind-live-${timestamp}.${extension}`, {
    type: blob.type || "audio/webm"
  });
}

function LocalApp({ health }) {
  const [email, setEmail] = useState(DEFAULT_EMAIL);
  const [password, setPassword] = useState(DEFAULT_PASSWORD);
  const [token, setToken] = useState(() => localStorage.getItem("meetmind_token") ?? "");
  const [authStatus, setAuthStatus] = useState(token ? "Local session restored" : "Use demo login");
  const [isAuthLoading, setIsAuthLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [duration, setDuration] = useState(0);
  const [recordingBlob, setRecordingBlob] = useState(null);
  const [recordingUrl, setRecordingUrl] = useState("");
  const [liveTranscript, setLiveTranscript] = useState("");
  const [interimTranscript, setInterimTranscript] = useState("");
  const [recorderStatus, setRecorderStatus] = useState("Ready for microphone test");
  const [uploadStatus, setUploadStatus] = useState("");
  const [meetings, setMeetings] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const mediaRecorderRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const chunksRef = useRef([]);
  const recognitionRef = useRef(null);
  const timerRef = useRef(null);

  const speechSupported = useMemo(() => Boolean(getSpeechRecognition()), []);
  const canUpload = Boolean(token && recordingBlob && !isRecording && !isUploading);
  const backendOnline = health.status === "online";

  const stopTracks = useCallback(() => {
    mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
    mediaStreamRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      stopTracks();
      window.clearInterval(timerRef.current);
      if (recordingUrl) URL.revokeObjectURL(recordingUrl);
    };
  }, [recordingUrl, stopTracks]);

  const refreshMeetings = useCallback(async (activeToken = token) => {
    if (!activeToken) return;
    setIsRefreshing(true);
    try {
      const nextMeetings = await listMeetings({ token: activeToken });
      setMeetings(nextMeetings);
    } catch (error) {
      setUploadStatus(error instanceof Error ? error.message : "Could not load meetings");
    } finally {
      setIsRefreshing(false);
    }
  }, [token]);

  async function useDemoAccount() {
    setIsAuthLoading(true);
    setAuthStatus("Preparing local account...");
    try {
      try {
        await registerUser({ email, password });
      } catch (error) {
        if (!String(error.message).toLowerCase().includes("already")) {
          throw error;
        }
      }

      const response = await loginUser({ email, password });
      localStorage.setItem("meetmind_token", response.access_token);
      setToken(response.access_token);
      setAuthStatus(`Signed in as ${email}`);
      await refreshMeetings(response.access_token);
    } catch (error) {
      setAuthStatus(error instanceof Error ? error.message : "Unable to sign in");
    } finally {
      setIsAuthLoading(false);
    }
  }

  async function startRecording() {
    if (!navigator.mediaDevices?.getUserMedia) {
      setRecorderStatus("This browser does not expose microphone recording.");
      return;
    }

    try {
      if (recordingUrl) URL.revokeObjectURL(recordingUrl);
      setRecordingBlob(null);
      setRecordingUrl("");
      setLiveTranscript("");
      setInterimTranscript("");
      chunksRef.current = [];

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      const mimeType = chooseMimeType();
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        setRecordingBlob(blob);
        setRecordingUrl(URL.createObjectURL(blob));
        setRecorderStatus("Recording saved in browser memory. Upload it when ready.");
        stopTracks();
      };

      mediaRecorderRef.current = recorder;
      recorder.start(1000);
      startSpeechRecognition();
      setDuration(0);
      window.clearInterval(timerRef.current);
      timerRef.current = window.setInterval(() => setDuration((value) => value + 1), 1000);
      setIsRecording(true);
      setRecorderStatus("Recording microphone audio...");
    } catch (error) {
      setRecorderStatus(error instanceof Error ? error.message : "Microphone permission failed");
      stopTracks();
    }
  }

  function stopRecording() {
    if (mediaRecorderRef.current?.state === "recording") {
      mediaRecorderRef.current.stop();
    }
    recognitionRef.current?.stop();
    window.clearInterval(timerRef.current);
    setIsRecording(false);
  }

  function startSpeechRecognition() {
    const Recognition = getSpeechRecognition();
    if (!Recognition) return;

    const recognition = new Recognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-IN";
    recognition.onresult = (event) => {
      let finalText = "";
      let interimText = "";

      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const text = event.results[index][0].transcript;
        if (event.results[index].isFinal) {
          finalText += `${text.trim()} `;
        } else {
          interimText += text;
        }
      }

      if (finalText) setLiveTranscript((current) => `${current}${finalText}`);
      setInterimTranscript(interimText);
    };
    recognition.onerror = () => {
      setInterimTranscript("");
    };
    recognitionRef.current = recognition;
    recognition.start();
  }

  async function uploadRecording() {
    if (!recordingBlob || !token) return;
    setIsUploading(true);
    setUploadStatus("Uploading local recording...");
    try {
      const file = createRecordingFile(recordingBlob);
      const meeting = await uploadMeeting({
        token,
        title: `Live mic test - ${new Date().toLocaleString()}`,
        file
      });
      setUploadStatus(`Uploaded ${meeting.original_filename} as ${meeting.status}.`);
      await refreshMeetings();
    } catch (error) {
      setUploadStatus(error instanceof Error ? error.message : "Upload failed");
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <div className="app-shell">
      <header className="app-nav">
        <a href="#top" className="brand">
          <span className="brand-mark visible">
            <ShieldCheck size={17} />
          </span>
          MeetMind Lab
        </a>
        <div className="app-nav-actions">
          <span className={backendOnline ? "backend-pill online" : "backend-pill offline"}>
            {backendOnline ? "Backend online" : "Backend offline"}
          </span>
          <a className="button ghost compact" href="#top">
            <ArrowLeft size={16} />
            Landing
          </a>
        </div>
      </header>

      <main className="app-main">
        <section className="lab-hero">
          <div>
            <span className="kicker">Realtime test bench</span>
            <h1>Record a real microphone sample and send it to the local backend.</h1>
            <p>
              This uses browser MediaRecorder for the audio file and Chrome speech recognition for
              an optional live preview. The saved source of truth is the uploaded recording.
            </p>
          </div>
          <div className="lab-status-card">
            <span>API</span>
            <strong>{API_BASE_URL}</strong>
            <small>{authStatus}</small>
          </div>
        </section>

        <section className="lab-grid">
          <article className="lab-panel auth-panel">
            <div className="panel-heading">
              <LogIn size={20} />
              <div>
                <h2>Local account</h2>
                <p>Creates or reuses a demo user in your SQLite database.</p>
              </div>
            </div>
            <label>
              Email
              <input value={email} onChange={(event) => setEmail(event.target.value)} />
            </label>
            <label>
              Password
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </label>
            <button className="button primary full" onClick={useDemoAccount} disabled={isAuthLoading}>
              {isAuthLoading ? <Loader2 className="spin" size={17} /> : <CheckCircle2 size={17} />}
              {token ? "Refresh login" : "Use local demo account"}
            </button>
            <p className="panel-note">{authStatus}</p>
          </article>

          <article className="lab-panel recorder-panel">
            <div className="panel-heading">
              <Mic size={20} />
              <div>
                <h2>Microphone recorder</h2>
                <p>{speechSupported ? "Live transcript preview is available." : "Live preview is not available in this browser."}</p>
              </div>
            </div>

            <div className={isRecording ? "recording-orb active" : "recording-orb"}>
              <AudioRings active={isRecording} />
              <strong>{formatDuration(duration)}</strong>
              <span>{isRecording ? "Listening" : "Idle"}</span>
            </div>

            <div className="recorder-actions">
              <button className="button primary" onClick={startRecording} disabled={isRecording}>
                <Mic size={17} />
                Start recording
              </button>
              <button className="button ghost" onClick={stopRecording} disabled={!isRecording}>
                <CircleStop size={17} />
                Stop
              </button>
            </div>

            <p className="panel-note">{recorderStatus}</p>

            {recordingUrl ? (
              <div className="playback-card">
                <FileAudio size={18} />
                <audio controls src={recordingUrl} />
              </div>
            ) : null}

            <button className="button primary full" onClick={uploadRecording} disabled={!canUpload}>
              {isUploading ? <Loader2 className="spin" size={17} /> : <UploadCloud size={17} />}
              Upload recording to backend
            </button>
            {uploadStatus ? <p className="panel-note">{uploadStatus}</p> : null}
          </article>

          <article className="lab-panel transcript-panel">
            <div className="panel-heading">
              <Play size={20} />
              <div>
                <h2>Live speech preview</h2>
                <p>Useful while recording; processing-grade transcription comes next.</p>
              </div>
            </div>
            <div className="live-transcript">
              {liveTranscript || interimTranscript ? (
                <>
                  {liveTranscript}
                  <span>{interimTranscript}</span>
                </>
              ) : (
                "Start recording and speak a few lines. If the browser supports speech recognition, preview text appears here."
              )}
            </div>
          </article>

          <article className="lab-panel meetings-panel">
            <div className="panel-heading spread">
              <div className="panel-heading">
                <Save size={20} />
                <div>
                  <h2>Uploaded meetings</h2>
                  <p>Files saved by the FastAPI upload endpoint.</p>
                </div>
              </div>
              <button className="icon-button" onClick={() => refreshMeetings()} disabled={!token || isRefreshing}>
                <RefreshCcw className={isRefreshing ? "spin" : ""} size={17} />
              </button>
            </div>
            <div className="meeting-list">
              {meetings.length ? (
                meetings.map((meeting) => (
                  <div className="meeting-row" key={meeting.id}>
                    <strong>{meeting.title}</strong>
                    <span>
                      {meeting.file_type} / {meeting.status}
                    </span>
                  </div>
                ))
              ) : (
                <p className="panel-note">No uploads yet. Record, stop, then upload.</p>
              )}
            </div>
          </article>
        </section>
      </main>
    </div>
  );
}

function AudioRings({ active }) {
  return (
    <div className="audio-rings" aria-hidden="true">
      {[0, 1, 2].map((index) => (
        <span
          className={active ? "active" : ""}
          style={{ animationDelay: `${index * 180}ms` }}
          key={index}
        />
      ))}
    </div>
  );
}

export default LocalApp;
