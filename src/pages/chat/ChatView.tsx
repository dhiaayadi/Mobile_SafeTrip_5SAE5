import React, { useState, useRef, useEffect } from 'react';
import type { ChatMessage } from '../../types';
import './ChatView.css';

export const ChatView: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'msg-0',
      senderId: 'sys-1',
      senderName: 'Système',
      senderRole: 'system',
      content: 'Réservation #HC-2026-8942 confirmée pour aujourd’hui à 14h30',
      timestamp: '13:50',
      type: 'system',
      isRead: true,
    },
    {
      id: 'msg-1',
      senderId: 'prov-202',
      senderName: 'Marc Dupont',
      senderRole: 'provider',
      content: 'Bonjour Thomas ! Je viens de charger le matériel de plomberie. Je serai là vers 14h30 comme prévu.',
      timestamp: '14:10',
      type: 'text',
      isRead: true,
    },
    {
      id: 'msg-2',
      senderId: 'client-101',
      senderName: 'Thomas Martin',
      senderRole: 'client',
      content: 'Bonjour Marc, parfait merci ! Avez-vous besoin d’instructions pour accéder à la résidence ?',
      timestamp: '14:12',
      type: 'text',
      isRead: true,
    },
    {
      id: 'msg-3',
      senderId: 'prov-202',
      senderName: 'Marc Dupont',
      senderRole: 'provider',
      content: 'Oui volontiers ! Y a-t-il un digicode ou une place où stationner le fourgon utilitaire ?',
      timestamp: '14:14',
      type: 'text',
      isRead: true,
    },
    {
      id: 'msg-4',
      senderId: 'sys-2',
      senderName: 'Système',
      senderRole: 'system',
      content: 'Le prestataire Marc Dupont est en route (Arrivée estimée dans 12 min)',
      timestamp: '14:18',
      type: 'system',
      isRead: true,
    },
    {
      id: 'msg-5',
      senderId: 'client-101',
      senderName: 'Thomas Martin',
      senderRole: 'client',
      content: 'Voici une photo du raccord sous l’évier pour que vous voyiez le type de fuite avant d’arriver :',
      timestamp: '14:19',
      type: 'image',
      imageUrl: 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=600&q=80',
      isRead: true,
    },
    {
      id: 'msg-6',
      senderId: 'client-101',
      senderName: 'Thomas Martin',
      senderRole: 'client',
      content: 'Le digicode du portail est 4589B, bâtiment B au 2ème étage à droite.',
      timestamp: '14:20',
      type: 'text',
      isRead: true,
    },
    {
      id: 'msg-7',
      senderId: 'prov-202',
      senderName: 'Marc Dupont',
      senderRole: 'provider',
      content: 'Bien reçu, c’est très clair. J’ai le joint et le siphon adapté dans ma camionnette. À tout de suite !',
      timestamp: '14:21',
      type: 'text',
      isRead: true,
    },
  ]);

  const [inputMessage, setInputMessage] = useState<string>('');
  const [isTyping, setIsTyping] = useState<boolean>(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const handleSendMessage = () => {
    if (!inputMessage.trim()) return;

    const newMessage: ChatMessage = {
      id: `msg-${Date.now()}`,
      senderId: 'client-101',
      senderName: 'Thomas Martin',
      senderRole: 'client',
      content: inputMessage.trim(),
      timestamp: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
      type: 'text',
      isRead: false,
    };

    setMessages((prev) => [...prev, newMessage]);
    setInputMessage('');

    // Simulate provider typing and auto-reply
    setTimeout(() => {
      setIsTyping(true);
      setTimeout(() => {
        setIsTyping(false);
        const replyMessage: ChatMessage = {
          id: `msg-${Date.now() + 1}`,
          senderId: 'prov-202',
          senderName: 'Marc Dupont',
          senderRole: 'provider',
          content: 'Bien noté ! Je termine mon trajet.',
          timestamp: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
          type: 'text',
          isRead: true,
        };
        setMessages((prev) => [...prev, replyMessage]);
      }, 2500);
    }, 1000);
  };

  const handleSendPhoto = () => {
    const photoMessage: ChatMessage = {
      id: `msg-${Date.now()}`,
      senderId: 'client-101',
      senderName: 'Thomas Martin',
      senderRole: 'client',
      content: 'Photo complémentaire de l’installation :',
      imageUrl: 'https://images.unsplash.com/photo-1585704032915-c3400ca199e7?auto=format&fit=crop&w=600&q=80',
      timestamp: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
      type: 'image',
      isRead: false,
    };
    setMessages((prev) => [...prev, photoMessage]);
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSendMessage();
    }
  };

  const quickReplies = [
    'Le code est 4589B',
    'Sonnez au 2ème étage',
    'Je vous attends devant l’immeuble',
    'Prenez votre temps',
    'Merci beaucoup !',
  ];

  return (
    <div className="chat-view-container">
      <div className="chat-card">
        {/* Chat Header */}
        <div className="chat-header">
          <div className="chat-provider-info">
            <div className="chat-avatar-wrapper">
              <img
                src="https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=150&q=80"
                alt="Marc Dupont"
                className="chat-avatar"
              />
              <span className="chat-status-dot" title="En ligne"></span>
            </div>
            <div className="chat-details-text">
              <h3>Marc Dupont</h3>
              <div className="chat-subtitle">
                <span>Plombier Chauffagiste</span>
                <span>•</span>
                <span className="chat-booking-tag">Réf #HC-2026-8942</span>
              </div>
            </div>
          </div>

          <div className="chat-header-actions">
            <button
              className="chat-action-btn"
              onClick={() => alert('Appel masqué vers Marc Dupont')}
              title="Appel téléphonique"
            >
              📞 Appeler
            </button>
            <button
              className="chat-action-btn primary"
              onClick={() => alert('Redirection vers le suivi de trajet...')}
            >
              📍 Voir le trajet
            </button>
          </div>
        </div>

        {/* Messages List Area */}
        <div className="chat-messages-container">
          {messages.map((msg) => {
            if (msg.type === 'system') {
              return (
                <div key={msg.id} className="chat-system-message">
                  <div className="chat-system-badge">
                    <span>ℹ️</span> {msg.content} • {msg.timestamp}
                  </div>
                </div>
              );
            }

            const isSentByClient = msg.senderRole === 'client';

            return (
              <div
                key={msg.id}
                className={`chat-message-row ${isSentByClient ? 'sent' : 'received'}`}
              >
                {!isSentByClient && (
                  <img
                    src="https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=150&q=80"
                    alt="Marc"
                    className="message-sender-avatar"
                  />
                )}

                <div className="message-content-wrapper">
                  <div className="message-bubble">
                    {msg.content}

                    {msg.type === 'image' && msg.imageUrl && (
                      <div className="chat-photo-attachment">
                        <img src={msg.imageUrl} alt="Pièce jointe" />
                      </div>
                    )}
                  </div>

                  <div className="message-metadata">
                    <span>{msg.timestamp}</span>
                    {isSentByClient && (
                      <span className="read-checkmarks">{msg.isRead ? '✓✓' : '✓'}</span>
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
                src="https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=150&q=80"
                alt="Marc"
                className="message-sender-avatar"
              />
              <div className="typing-bubble">
                <div className="typing-dot"></div>
                <div className="typing-dot"></div>
                <div className="typing-dot"></div>
              </div>
              <span className="typing-text">Marc est en train d'écrire...</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Quick Replies Bar */}
        <div className="chat-quick-replies">
          {quickReplies.map((reply, i) => (
            <button
              key={i}
              className="quick-reply-pill"
              onClick={() => {
                setInputMessage(reply);
              }}
            >
              {reply}
            </button>
          ))}
        </div>

        {/* Message Input Bar */}
        <div className="chat-input-bar">
          <button
            className="chat-attach-btn"
            title="Joindre une photo"
            onClick={handleSendPhoto}
          >
            📷
          </button>
          <input
            type="text"
            className="chat-text-input"
            placeholder="Écrivez votre message..."
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyDown={handleKeyPress}
          />
          <button
            className="chat-send-btn"
            disabled={!inputMessage.trim()}
            onClick={handleSendMessage}
            title="Envoyer"
          >
            ➤
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChatView;
