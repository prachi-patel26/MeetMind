import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  CircleStop,
  FileAudio,
  FileText,
  History,
  Loader2,
  Mic,
  MoreVertical,
  Radio,
  RefreshCcw,
  ShieldCheck,
  Sparkles,
  Tag,
  UploadCloud,
  X
} from "lucide-react";

import { API_BASE_URL, listMeetings, loginUser, registerUser, uploadMeeting } from "../lib/api";

const DEFAULT_EMAIL = "local@meetmind.test";
const DEFAULT_PASSWORD = "meetmind-local-demo";
const DETAILS_KEY = "meetmind_meeting_details";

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

function formatDate(value) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(value));
}

function createRecordingFile(blob) {
  const extension = blob.type.includes("mp4") ? "m4a" : "webm";
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  return new File([blob], `meetmind-live-${timestamp}.${extension}`, {
    type: blob.type || "audio/webm"
  });
}

function loadMeetingDetails() {
  try {
    return JSON.parse(localStorage.getItem(DETAILS_KEY) ?? "{}");
  } catch {
    return {};
  }
}

function saveMeetingDetails(details) {
  localStorage.setItem(DETAILS_KEY, JSON.stringify(details));
}

function classifyMeeting(meeting, transcript = "") {
  const text = `${meeting?.title ?? ""} ${transcript}`.toLowerCase();
  if (text.includes("standup") || text.includes("sync")) return "Team sync";
  if (text.includes("demo") || text.includes("test")) return "Product demo";
  if (text.includes("decision") || text.includes("roadmap")) return "Planning discussion";
  if (text.includes("client") || text.includes("sales")) return "Client conversation";
  if (text.includes("interview")) return "Interview";
  return "Meeting recording";
}

function buildMeetingDocument(meeting, details) {
  const created = formatDate(meeting.created_at);
  const transcript = details?.transcript?.trim();
  return {
    title: meeting.title || meeting.original_filename,
    classification: details?.classification ?? classifyMeeting(meeting, transcript),
    summary:
      transcript?.slice(0, 280) ||
      "This recording has been saved to the local backend. Full transcription and summary generation will be added in the next processing step.",
    facts: [
      ["Created", created],
      ["Status", meeting.status],
      ["File type", meeting.file_type],
      ["Original file", meeting.original_filename],
      ["Duration", details?.duration ? formatDuration(details.duration) : "Not captured"],
      ["Source", details?.source ?? "Backend upload history"]
    ],
    actionItems: transcript
      ? ["Review the live transcript preview.", "Run backend transcription when the local processing pipeline is connected."]
      : ["Connect backend transcription for this saved audio.", "Generate summary and speaker-labelled notes."],
    transcript:
      transcript ||
      "No transcript is stored for this older recording yet. New recordings keep the browser live-preview text here until backend transcription is implemented."
  };
}

function LocalApp({ health }) {
  const [email, setEmail] = useState(DEFAULT_EMAIL);
  const [password, setPassword] = useState(DEFAULT_PASSWORD);
  const [token, setToken] = useState(() => localStorage.getItem("meetmind_token") ?? "");
  const [authStatus, setAuthStatus] = useState(token ? "Local session restored" : "Demo login needed");
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [activeTab, setActiveTab] = useState("record");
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
  const [meetingDetails, setMeetingDetails] = useState(loadMeetingDetails);
  const [selectedMeetingId, setSelectedMeetingId] = useState("");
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
  const selectedMeeting = meetings.find((meeting) => meeting.id === selectedMeetingId) ?? meetings[0];
  const selectedDocument = selectedMeeting
    ? buildMeetingDocument(selectedMeeting, meetingDetails[selectedMeeting.id])
    : null;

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
      setSelectedMeetingId((current) => current || nextMeetings[0]?.id || "");
    } catch (error) {
      setUploadStatus(error instanceof Error ? error.message : "Could not load meetings");
    } finally {
      setIsRefreshing(false);
    }
  }, [token]);

  useEffect(() => {
    if (!token) return undefined;
    const timer = window.setTimeout(() => {
      void refreshMeetings(token);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [refreshMeetings, token]);

  async function useDemoAccount() {
    setIsAuthLoading(true);
    setAuthStatus("Preparing local account...");
    try {
      try {
        await registerUser({ email, password });
      } catch (error) {
        if (!String(error.message).toLowerCase().includes("already")) throw error;
      }

      const response = await loginUser({ email, password });
      localStorage.setItem("meetmind_token", response.access_token);
      localStorage.setItem("meetmind_demo_ready", "true");
      setToken(response.access_token);
      setShowAuthModal(false);
      setAuthStatus(`Signed in as ${email}`);
      await refreshMeetings(response.access_token);
    } catch (error) {
      setAuthStatus(error instanceof Error ? error.message : "Unable to sign in");
    } finally {
      setIsAuthLoading(false);
    }
  }

  async function startRecording() {
    if (!token) {
      setShowAuthModal(true);
      return;
    }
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
    if (mediaRecorderRef.current?.state === "recording") mediaRecorderRef.current.stop();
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
        if (event.results[index].isFinal) finalText += `${text.trim()} `;
        else interimText += text;
      }

      if (finalText) setLiveTranscript((current) => `${current}${finalText}`);
      setInterimTranscript(interimText);
    };
    recognition.onerror = () => setInterimTranscript("");
    recognitionRef.current = recognition;
    recognition.start();
  }

  async function uploadRecording() {
    if (!recordingBlob || !token) return;
    setIsUploading(true);
    setUploadStatus("Uploading local recording...");
    try {
      const file = createRecordingFile(recordingBlob);
      const transcript = `${liveTranscript} ${interimTranscript}`.trim();
      const meeting = await uploadMeeting({
        token,
        title: `Live mic test - ${new Date().toLocaleString()}`,
        file
      });
      const nextDetails = {
        ...meetingDetails,
        [meeting.id]: {
          classification: classifyMeeting(meeting, transcript),
          duration,
          transcript,
          source: "Browser microphone",
          fileSize: recordingBlob.size,
          uploadedAt: new Date().toISOString()
        }
      };
      setMeetingDetails(nextDetails);
      saveMeetingDetails(nextDetails);
      setUploadStatus(`Uploaded ${meeting.original_filename} as ${meeting.status}.`);
      setActiveTab("history");
      setSelectedMeetingId(meeting.id);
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
          {!token ? (
            <button className="button primary compact" onClick={() => setShowAuthModal(true)}>
              Start demo
            </button>
          ) : null}
          <a className="button ghost compact" href="#top">
            <ArrowLeft size={16} />
            Landing
          </a>
        </div>
      </header>

      <main className="app-main">
        <section className="lab-hero compact-hero">
          <div>
            <span className="kicker">Realtime test bench</span>
            <h1>Record, upload, and review every saved meeting.</h1>
            <p>
              The account setup now appears only when needed. After that, recording and history
              stay focused on the meeting work itself.
            </p>
          </div>
          <div className="lab-status-card">
            <span>API</span>
            <strong>{API_BASE_URL}</strong>
            <small>{authStatus}</small>
          </div>
        </section>

        <div className="lab-tabs" role="tablist" aria-label="MeetMind app sections">
          <button className={activeTab === "record" ? "active" : ""} onClick={() => setActiveTab("record")}>
            <Radio size={16} />
            Record
          </button>
          <button className={activeTab === "history" ? "active" : ""} onClick={() => setActiveTab("history")}>
            <History size={16} />
            History
            <span>{meetings.length}</span>
          </button>
        </div>

        {activeTab === "record" ? (
          <section className="record-workspace">
            <article className="lab-panel recorder-panel refined">
              <div className="panel-heading">
                <Mic size={20} />
                <div>
                  <h2>Microphone recorder</h2>
                  <p>{speechSupported ? "Live transcript preview is available." : "Live preview is not available in this browser."}</p>
                </div>
              </div>

              <div className={isRecording ? "recording-orb active lowered" : "recording-orb lowered"}>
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

            <article className="lab-panel transcript-panel refined">
              <div className="panel-heading">
                <Sparkles size={20} />
                <div>
                  <h2>Live speech preview</h2>
                  <p>Saved into the meeting document for new recordings.</p>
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
          </section>
        ) : (
          <HistoryView
            meetings={meetings}
            meetingDetails={meetingDetails}
            selectedMeeting={selectedMeeting}
            selectedDocument={selectedDocument}
            isRefreshing={isRefreshing}
            onRefresh={() => refreshMeetings()}
            onSelect={setSelectedMeetingId}
            token={token}
          />
        )}
      </main>

      {showAuthModal ? (
        <AuthModal
          email={email}
          password={password}
          authStatus={authStatus}
          isAuthLoading={isAuthLoading}
          onEmail={setEmail}
          onPassword={setPassword}
          onClose={() => setShowAuthModal(false)}
          onSubmit={useDemoAccount}
        />
      ) : null}
    </div>
  );
}

function HistoryView({
  meetings,
  meetingDetails,
  selectedMeeting,
  selectedDocument,
  isRefreshing,
  onRefresh,
  onSelect,
  token
}) {
  return (
    <section className="history-workspace">
      <article className="lab-panel history-list-panel">
        <div className="panel-heading spread">
          <div className="panel-heading">
            <History size={20} />
            <div>
              <h2>Previous recordings</h2>
              <p>Every backend upload for this local account appears here.</p>
            </div>
          </div>
          <button className="icon-button" onClick={onRefresh} disabled={!token || isRefreshing}>
            <RefreshCcw className={isRefreshing ? "spin" : ""} size={17} />
          </button>
        </div>

        <div className="meeting-list rich">
          {meetings.length ? (
            meetings.map((meeting) => {
              const details = meetingDetails[meeting.id];
              const classification = details?.classification ?? classifyMeeting(meeting, details?.transcript);
              return (
                <button
                  className={selectedMeeting?.id === meeting.id ? "meeting-row selected" : "meeting-row"}
                  key={meeting.id}
                  onClick={() => onSelect(meeting.id)}
                >
                  <span className="meeting-icon">
                    <FileAudio size={18} />
                  </span>
                  <span>
                    <strong>{meeting.title}</strong>
                    <small>{formatDate(meeting.created_at)}</small>
                  </span>
                  <span className="meeting-meta">{meeting.status}</span>
                  <span className="kebab-wrap">
                    <MoreVertical size={18} />
                    <span className="classifier-tooltip">
                      <Tag size={13} />
                      {classification}
                    </span>
                  </span>
                </button>
              );
            })
          ) : (
            <p className="panel-note">No uploads yet. Record, stop, upload, then come back here.</p>
          )}
        </div>
      </article>

      <article className="lab-panel document-panel">
        {selectedDocument ? (
          <>
            <div className="document-header">
              <span className="document-badge">
                <FileText size={15} />
                {selectedDocument.classification}
              </span>
              <h2>{selectedDocument.title}</h2>
              <p>{selectedDocument.summary}</p>
            </div>

            <div className="document-facts">
              {selectedDocument.facts.map(([label, value]) => (
                <div key={label}>
                  <span>{label}</span>
                  <strong>{value}</strong>
                </div>
              ))}
            </div>

            <div className="document-section">
              <h3>
                <CheckCircle2 size={17} />
                Action items
              </h3>
              {selectedDocument.actionItems.map((item) => (
                <p key={item}>{item}</p>
              ))}
            </div>

            <div className="document-section">
              <h3>
                <FileText size={17} />
                Transcript / notes
              </h3>
              <div className="document-transcript">{selectedDocument.transcript}</div>
            </div>
          </>
        ) : (
          <div className="empty-document">
            <CalendarDays size={26} />
            <h2>No meeting selected</h2>
            <p>Your detailed meeting document will appear here after a recording is uploaded.</p>
          </div>
        )}
      </article>
    </section>
  );
}

function AuthModal({ email, password, authStatus, isAuthLoading, onEmail, onPassword, onClose, onSubmit }) {
  return (
    <div className="modal-backdrop" role="presentation">
      <div className="auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-title">
        <button className="modal-close" onClick={onClose} aria-label="Close login">
          <X size={18} />
        </button>
        <div className="panel-heading">
          <ShieldCheck size={22} />
          <div>
            <h2 id="auth-title">Start demo</h2>
            <p>Create or reuse a local-only account in SQLite. No cloud account, no billing.</p>
          </div>
        </div>
        <label>
          Email
          <input value={email} onChange={(event) => onEmail(event.target.value)} />
        </label>
        <label>
          Password
          <input
            type="password"
            value={password}
            onChange={(event) => onPassword(event.target.value)}
          />
        </label>
        <button className="button primary full" onClick={onSubmit} disabled={isAuthLoading}>
          {isAuthLoading ? <Loader2 className="spin" size={17} /> : <CheckCircle2 size={17} />}
          Start local demo
        </button>
        <p className="panel-note">{authStatus}</p>
      </div>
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
