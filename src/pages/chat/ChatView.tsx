import React, { useState, useEffect, useRef, useCallback, useContext } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { AuthContext } from "../../App";
import type { ChatMessage } from "../../types";
import {
  wsChatService,
  chatApi,
  trackingApi,
  type BackendChatMessage,
  type InterventionTracking,
} from "../../services/homecareApi";
import {
  ChatCopilotBar,
  SmartRepliesBar,
} from "../../components/chat/ChatCopilotBar";
import {
  analyzeChatWithGemini,
  type ChatCopilotResult,
} from "../../services/chatCopilotService";
import "./ChatView.css";

// Map backend message to local ChatMessage type
const mapBackendMsg = (msg: BackendChatMessage): ChatMessage => ({
  id: String(msg.id),
  bookingId: String(msg.interventionId),
  senderId: String(msg.senderId),
  senderName: msg.senderName,
  senderRole:
    msg.senderRole === "CLIENT"
      ? "client"
      : msg.senderRole === "PRESTATAIRE"
      ? "prestataire"
      : "system",
  content: msg.content,
  type:
    msg.messageType === "PHOTO_AVANT" || msg.messageType === "PHOTO_APRES"
      ? "image"
      : msg.messageType === "SYSTEM"
      ? "system"
      : "text",
  imageUrl: msg.attachmentUrl ?? undefined,
  timestamp: new Date(msg.sentAt).toLocaleTimeString("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
  }),
  isRead: msg.status === "READ" || msg.status === "DELIVERED",
});

const dedupeMessages = (list: ChatMessage[]): ChatMessage[] => {
  const map = new Map<string, ChatMessage>();
  for (const m of list) {
    if (!map.has(m.id)) {
      map.set(m.id, m);
    }
  }
  return Array.from(map.values());
};

export const ChatView: React.FC = () => {
  const { interventionId } = useParams<{ interventionId?: string }>();
  const navigate = useNavigate();
  const { user: currentUser } = useContext(AuthContext);

  // If param is a valid number, parse it; if it is a reference code like HC-2026-XXXX, keep as string; default to 1
  const trimmed = interventionId ? interventionId.trim() : "";
  const parsedNum = Number(trimmed);
  const intId: number | string = !isNaN(parsedNum) && parsedNum > 0 ? parsedNum : (trimmed || 1);

  const isProvider = currentUser?.role === "prestataire";

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState<string>("");
  const [isTyping, setIsTyping] = useState<boolean>(false);
  const [wsConnected, setWsConnected] = useState<boolean>(false);
  const [tracking, setTracking] = useState<InterventionTracking | null>(null);
  const [isSending, setIsSending] = useState(false);

  // Copilot IA state (Gemini-powered mediation & smart assistance)
  const [copilot, setCopilot] = useState<ChatCopilotResult | null>(null);
  const [copilotLoading, setCopilotLoading] = useState<boolean>(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const unsubscribeRef = useRef<(() => void) | null>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  // Load tracking info for header and contact details
  useEffect(() => {
    trackingApi
      .getById(intId)
      .then(setTracking)
      .catch((err) => {
        console.warn("Could not load tracking details for intervention", intId, err);
      });
  }, [intId]);

  // Load chat history from backend REST API
  useEffect(() => {
    chatApi
      .getHistory(intId)
      .then((msgs) => setMessages(dedupeMessages(msgs.map(mapBackendMsg))))
      .catch((err) => {
        console.error("Chat history load failed:", err);
      });
  }, [intId]);

  // Connect WebSocket STOMP for live chat messages
  useEffect(() => {
    let cleanedUp = false;

    wsChatService
      .connect()
      .then(() => {
        if (cleanedUp) return;
        setWsConnected(true);

        // Subscribe to live chat messages for this intervention
        unsubscribeRef.current = wsChatService.onChatMessage(intId, (backendMsg) => {
          setMessages((prev) => dedupeMessages([...prev, mapBackendMsg(backendMsg)]));

          // Show typing / activity indicator briefly if message is from the other party
          const isFromOther = isProvider
            ? backendMsg.senderRole === "CLIENT"
            : backendMsg.senderRole === "PRESTATAIRE";

          if (isFromOther) {
            setIsTyping(true);
            if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
            typingTimerRef.current = setTimeout(() => setIsTyping(false), 900);
          }
        });
      })
      .catch((err) => {
        console.warn("WebSocket chat connection failed, falling back to REST:", err);
        setWsConnected(false);
      });

    return () => {
      cleanedUp = true;
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
        unsubscribeRef.current = null;
      }
    };
  }, [intId, isProvider]);

  // Real-time background sync loop (every 2s): guarantees updates without refreshing
  useEffect(() => {
    const timer = setInterval(() => {
      chatApi
        .getHistory(intId)
        .then((msgs) => {
          setMessages((prev) => {
            const unique = dedupeMessages(msgs.map(mapBackendMsg));
            if (unique.length === prev.length && unique.every((m, i) => prev[i] && prev[i].id === m.id)) {
              return prev;
            }
            return unique;
          });
        })
        .catch(() => {});
    }, 2000);

    return () => clearInterval(timer);
  }, [intId]);

  const handleSendMessage = useCallback(async () => {
    if (!inputMessage.trim() || isSending) return;

    const content = inputMessage.trim();
    setInputMessage("");
    setIsSending(true);

    const senderId = isProvider
      ? (tracking?.providerId ?? 201)
      : (tracking?.clientId ?? 101);

    const myExactName =
      currentUser?.name ||
      [currentUser?.firstName, currentUser?.lastName].filter(Boolean).join(" ").trim() ||
      (isProvider ? "Salma sousou" : "Eya Client");

    const senderName = myExactName;
    const senderRole = isProvider ? "PRESTATAIRE" : "CLIENT";

    const recipientId = isProvider
      ? (tracking?.clientId ?? 101)
      : (tracking?.providerId ?? 201);

    try {
      // Send once via REST API: persists message and triggers WebSocket broadcast to other party
      const sent = await chatApi.sendMessage(intId, {
        senderId,
        senderName,
        senderRole,
        recipientId,
        content,
        messageType: "TEXT",
      });

      if (sent) {
        setMessages((prev) => dedupeMessages([...prev, mapBackendMsg(sent)]));
      }
    } catch (err) {
      console.error("Send message failed:", err);
    } finally {
      setIsSending(false);
    }
  }, [inputMessage, isSending, intId, isProvider, tracking, currentUser]);

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") handleSendMessage();
  };

  // Customized quick replies based on role
  const quickReplies = isProvider
    ? [
        "Bonjour ! Je suis actuellement en route vers votre domicile 🚗",
        "Je suis arrivé devant votre résidence 📍",
        "Avez-vous le code d'accès de l'immeuble svp ?",
        "L'intervention se déroule parfaitement 🔧",
        "Mission terminée avec succès, merci pour votre accueil ! 👍",
      ]
    : [
        "Le code est 4589B, sonnez au 2ème étage 🚪",
        "Je vous attends devant l'immeuble 👋",
        "Prenez votre temps, aucun problème ⏱️",
        "Pouvez-vous me prévenir dès que vous arrivez ?",
        "Merci beaucoup pour l'intervention ! ⭐",
      ];

  // Exact names based on connected account and intervention details
  const myExactName =
    currentUser?.name ||
    [currentUser?.firstName, currentUser?.lastName].filter(Boolean).join(" ").trim() ||
    (isProvider ? "Salma sousou" : "Eya Client");

  const clientExactName = tracking?.clientName || "Eya Client";
  const providerExactName = tracking?.providerName || "Salma sousou";
  const contactName = isProvider ? clientExactName : providerExactName;

  const providerDomain =
    (currentUser as any)?.specialty ||
    (currentUser as any)?.businessName ||
    tracking?.serviceCategory ||
    "Nettoyage";
  const formattedDomain =
    providerDomain.charAt(0).toUpperCase() + providerDomain.slice(1);

  // Analyze messages with Gemini AI Copilot
  const runCopilotAnalysis = useCallback(
    async (forceRefresh = false) => {
      setCopilotLoading(true);
      try {
        const result = await analyzeChatWithGemini({
          messages,
          userRole: isProvider ? "PRESTATAIRE" : "CLIENT",
          userName: myExactName,
          counterpartName: contactName,
          serviceCategory: formattedDomain,
          interventionId: intId,
          forceRefresh,
        });
        if (result) {
          setCopilot(result);
        }
      } catch (err) {
        console.error("Copilot analysis error:", err);
      } finally {
        setCopilotLoading(false);
      }
    },
    [messages, isProvider, myExactName, contactName, formattedDomain, intId]
  );

  // Trigger Gemini Copilot analysis automatically when messages change
  useEffect(() => {
    const timer = setTimeout(() => {
      runCopilotAnalysis(false);
    }, 300);
    return () => clearTimeout(timer);
  }, [messages.length, intId, runCopilotAnalysis]);

  const contactSubtitle = isProvider
    ? `Client • ${tracking?.address ?? "14 rue de stade la marsa, Tunis"}`
    : `${formattedDomain} • ${tracking?.providerPhone ?? "+216 22 789 012"}`;

  const contactAvatar = isProvider
    ? "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80"
    : "https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=150&q=80";

  const bookingRef = tracking?.interventionCode ?? "HC-2026-7939";
  const contactPhone = isProvider
    ? (tracking?.clientPhone ?? "+216 29 745 698")
    : (tracking?.providerPhone ?? "+216 22 789 012");

  return (
    <div className="chat-view-container">
      <div className="chat-card">
        {/* Chat Header */}
        <div className="chat-header">
          <div className="chat-provider-info">
            <div className="chat-avatar-wrapper">
              <img
                src={contactAvatar}
                alt={contactName}
                className="chat-avatar"
              />
              <span
                className="chat-status-dot"
                title={wsConnected ? "En ligne (WebSocket actif)" : "Connexion WebSocket..."}
                style={{ background: wsConnected ? "#22c55e" : "#eab308" }}
              />
            </div>
            <div className="chat-details-text">
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <h3 style={{ margin: 0 }}>{contactName}</h3>
                <span
                  style={{
                    fontSize: "0.72rem",
                    fontWeight: 700,
                    padding: "2px 8px",
                    borderRadius: 999,
                    background: isProvider ? "#dcfce7" : "#dbeafe",
                    color: isProvider ? "#15803d" : "#1d4ed8",
                  }}
                >
                  {isProvider ? `Connecté: ${myExactName} (${formattedDomain})` : `Connecté: ${myExactName}`}
                </span>
              </div>
              <div className="chat-subtitle">
                <span>{contactSubtitle}</span>
                <span>•</span>
                <span className="chat-booking-tag">Réf {bookingRef}</span>
                {wsConnected && (
                  <span
                    style={{
                      fontSize: "0.72rem",
                      color: "#22c55e",
                      fontWeight: 700,
                      marginLeft: 4,
                    }}
                  >
                    ⚡ Temps réel WebSocket
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="chat-header-actions">
            <button
              className="chat-action-btn"
              onClick={() => alert(`Appel direct vers ${contactName} : ${contactPhone}`)}
              title="Appel téléphonique"
            >
              📞 Appeler
            </button>
            <button
              className="chat-action-btn primary"
              onClick={() => navigate(`/tracking/${intId}`)}
            >
              🗺️ Suivi GPS
            </button>
          </div>
        </div>

        {/* IA Copilot Bar (Gemini 3.8 Flash: Résumé express, détection climat/toxicité, conseils de médiation) */}
        <ChatCopilotBar
          copilot={copilot}
          loading={copilotLoading}
          onRefresh={() => runCopilotAnalysis(true)}
          onSelectReply={(text) => setInputMessage(text)}
        />

        {/* Messages List Area */}
        <div className="chat-messages-container">
          {messages.length === 0 && (
            <div className="chat-system-message">
              <div className="chat-system-badge">
                <span>🔒</span> Messagerie sécurisée en direct HomeCare (Module 4). Échanges cryptés et enregistrés.
              </div>
            </div>
          )}

          {messages.map((msg) => {
            if (msg.type === "system" || msg.senderRole === "system") {
              return (
                <div key={msg.id} className="chat-system-message">
                  <div className="chat-system-badge">
                    <span>🤖</span> {msg.content} — {msg.timestamp}
                  </div>
                </div>
              );
            }

            // Determine if message is sent by current user
            const isSentByMe = isProvider
              ? msg.senderRole === "prestataire"
              : msg.senderRole === "client";

            return (
              <div
                key={msg.id}
                className={`chat-message-row ${isSentByMe ? "sent" : "received"}`}
              >
                {!isSentByMe && (
                  <img
                    src={contactAvatar}
                    alt={msg.senderName}
                    className="message-sender-avatar"
                    title={msg.senderName}
                  />
                )}

                <div className="message-content-wrapper">
                  {!isSentByMe && (
                    <span style={{ fontSize: "0.75rem", color: "#64748b", fontWeight: 600, marginBottom: 2 }}>
                      {msg.senderName}
                    </span>
                  )}
                  <div className="message-bubble">
                    {msg.content}

                    {msg.type === "image" && msg.imageUrl && (
                      <div className="chat-photo-attachment">
                        <img
                          src={msg.imageUrl}
                          alt="Pièce jointe"
                          style={{ cursor: "pointer" }}
                          onClick={() => window.open(msg.imageUrl, "_blank")}
                        />
                      </div>
                    )}
                  </div>

                  <div className="message-metadata">
                    <span>{msg.timestamp}</span>
                    {isSentByMe && (
                      <span className="read-checkmarks">
                        {msg.isRead ? "✓✓" : "✓"}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {/* Typing Indicator */}
          {isTyping && (
            <div className="chat-typing-row">
              <img
                src={contactAvatar}
                alt={contactName}
                className="message-sender-avatar"
              />
              <div className="typing-bubble">
                <div className="typing-dot"></div>
                <div className="typing-dot"></div>
                <div className="typing-dot"></div>
              </div>
              <span className="typing-text">{contactName} est en train d'écrire...</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Gemini Contextual Smart Replies */}
        <SmartRepliesBar
          replies={copilot?.smartReplies || []}
          onSelectReply={(text) => setInputMessage(text)}
        />

        {/* Quick Replies Bar */}
        <div className="chat-quick-replies">
          {quickReplies.map((reply, i) => (
            <button
              key={i}
              className="quick-reply-pill"
              onClick={() => setInputMessage(reply)}
            >
              {reply}
            </button>
          ))}
        </div>

        {/* Message Input Bar */}
        <div className="chat-input-bar">
          <button
            className="chat-attach-btn"
            title="Prendre/Voir photos intervention"
            onClick={() => navigate(`/tracking/${intId}`)}
          >
            📷
          </button>
          <input
            type="text"
            className="chat-text-input"
            placeholder={
              wsConnected
                ? `Écrivez votre message en tant que ${isProvider ? "Prestataire" : "Client"} (WebSocket actif)...`
                : "Écrivez votre message..."
            }
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyDown={handleKeyPress}
            disabled={isSending}
          />
          <button
            className="chat-send-btn"
            disabled={!inputMessage.trim() || isSending}
            onClick={handleSendMessage}
            title="Envoyer instantanément"
          >
            ➤
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChatView;
