import { useState, useEffect, useRef } from "react";
import axios from "../../api/axios";
import MarkdownRenderer from "../MarkdownRenderer/MarkdownRenderer";
import "./Chatbot.css";

function Chatbot({ well }) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [trackNote, setTrackNote] = useState("");
  const [messages, setMessages] = useState([]);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef(null);
  const panelRef = useRef(null);
  const toggleRef = useRef(null);

  // Auto-scroll to bottom of messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Handle click outside to close chatbot
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        open &&
        panelRef.current &&
        toggleRef.current &&
        !panelRef.current.contains(e.target) &&
        !toggleRef.current.contains(e.target)
      ) {
        setOpen(false);
      }
    };

    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => {
        document.removeEventListener("mousedown", handleClickOutside);
      };
    }
  }, [open]);

  const handleSend = async (e) => {
    e?.preventDefault();
    const text = input.trim();
    if (!text || sending) return;

    const newUserMessage = { role: "user", content: text };
    setMessages((prev) => [...prev, newUserMessage]);
    setInput("");

    setSending(true);
    try {
      const res = await axios.post("/chat", {
        message: text,
        well,
        trackNote: trackNote || undefined,
      });

      const answer = res.data?.answer || "No answer returned.";
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: answer },
      ]);
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error(err);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Sorry, I could not reach the AI assistant.",
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <button
        ref={toggleRef}
        type="button"
        className="chatbot-toggle"
        onClick={() => setOpen((o) => !o)}
      >
        AI
      </button>

      <div
        ref={panelRef}
        className={`chatbot-panel ${open ? "open" : "closed"}`}
      >
        {open && (
          <>
            <div className="chatbot-header">
              <span>AI assistant</span>
              <button
                type="button"
                onClick={() => setOpen(false)}
              >
                ✕
              </button>
            </div>

          <div className="chatbot-body">
            <div className="chatbot-context">
              <div className="chatbot-context-title">Track note (optional)</div>
              <input
                type="text"
                value={trackNote}
                onChange={(e) => setTrackNote(e.target.value)}
                placeholder="E.g. 'Track 2 with HC1, HC2 in 9000–9500 ft'"
              />
            </div>

            <div className="chatbot-messages">
              {messages.map((m, idx) => (
                // eslint-disable-next-line react/no-array-index-key
                <div
                  key={idx}
                  className={
                    m.role === "user"
                      ? "chatbot-message chatbot-message-user"
                      : "chatbot-message chatbot-message-assistant"
                  }
                >
                  {m.role === "assistant" ? (
                    <MarkdownRenderer content={m.content} />
                  ) : (
                    m.content
                  )}
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            <form
              onSubmit={handleSend}
              className="chatbot-input-row"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about a track, curves, or interpretation…"
                disabled={sending}
              />
              <button
                type="submit"
                disabled={sending}
              >
                Send
              </button>
            </form>
          </div>
          </>
        )}
      </div>
    </>
  );
}

export default Chatbot;
