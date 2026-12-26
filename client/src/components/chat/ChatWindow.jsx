import React, { useEffect, useRef, useState } from 'react';
import { Button, Form, Badge } from 'react-bootstrap';
import { FaLock, FaPaperPlane, FaPaperclip, FaFilePdf } from 'react-icons/fa';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { useTheme } from '../../context/ThemeContext';
import api from '../../services/api';

export default function ChatWindow({ conversation }) {
  const { user } = useAuth();
  const socket = useSocket();
  const { theme } = useTheme();
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [file, setFile] = useState(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    if (!conversation?._id) return;
    api.get(`/messages/${conversation._id}`).then(({ data }) => {
      setMessages(data.messages || []);
    });

    if (socket) {
      socket.emit('chat:join', conversation._id);
    }
  }, [conversation?._id, socket]);

  useEffect(() => {
    if (!socket) return;
    const onMessage = (msg) => {
      if (msg.conversationId === conversation?._id) {
        setMessages((prev) => (prev.some((m) => m._id === msg._id) ? prev : [...prev, msg]));
      }
    };
    socket.on('chat:message', onMessage);
    return () => socket.off('chat:message', onMessage);
  }, [socket, conversation?._id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim() && !file) return;

    if (file) {
      const formData = new FormData();
      formData.append('text', text);
      formData.append('attachment', file);
      const { data } = await api.post(`/messages/${conversation._id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setMessages((prev) => (prev.some((m) => m._id === data.message._id) ? prev : [...prev, data.message]));
      setFile(null);
      setText('');
      return;
    }

    if (socket?.connected) {
      socket.emit('chat:send', { conversationId: conversation._id, text });
    } else {
      const { data } = await api.post(`/messages/${conversation._id}`, { text });
      setMessages((prev) => [...prev, data.message]);
    }
    setText('');
  };

  if (!conversation) {
    return (
      <div className="dkac-card h-100 d-flex align-items-center justify-content-center text-muted py-5">
        Select a peer or study group to start an AES-256 encrypted chat.
      </div>
    );
  }

  const other =
    conversation.type === 'direct'
      ? conversation.participants?.find((p) => p._id !== user?._id)
      : null;

  const wallpaperClass =
    theme.chatWallpaper === 'grid'
      ? 'chat-wallpaper-grid'
      : theme.chatWallpaper === 'dots'
      ? 'chat-wallpaper-dots'
      : '';

  return (
    <div className="dkac-card d-flex flex-column p-0 overflow-hidden" style={{ height: '72vh' }}>
      <div className="p-3 border-bottom d-flex justify-content-between align-items-center">
        <div>
          <div className="fw-bold">
            {conversation.type === 'direct' ? `@${other?.nickname} (${other?.fullName})` : conversation.name}
          </div>
          <small className="text-muted">
            {conversation.type === 'direct'
              ? `${other?.collegeName} • ${other?.department}`
              : `Study Group • ${conversation.participants?.length} members`}
          </small>
        </div>
        <Badge bg="warning" text="dark" className="px-2 py-1">
          <FaLock className="me-1" /> End-to-End Encrypted
        </Badge>
      </div>

      <div className={`flex-grow-1 overflow-auto p-3 ${wallpaperClass}`}>
        <div className="p-2 rounded bg-info bg-opacity-10 border border-info border-opacity-25 small mb-3 text-center">
          <FaLock className="me-1" /> Messages are encrypted with AES-256-GCM before stored. Student ID,
          phone number, and 2FA keys remain strictly hidden.
        </div>

        {messages.map((m) => {
          const isMe = (m.sender?._id || m.sender) === user?._id;
          return (
            <div key={m._id} className={`d-flex flex-column mb-2 ${isMe ? 'align-items-end' : 'align-items-start'}`}>
              {!isMe && conversation.type === 'group' && (
                <small className="text-muted mb-1">@{m.sender?.nickname}</small>
              )}
              <div
                className={`p-2 px-3 rounded-3 ${isMe ? 'bg-dark text-white' : 'bg-light text-dark border'}`}
                style={{ maxWidth: '75%' }}
              >
                <div>{m.text}</div>
                {m.attachmentUrl && (
                  <a
                    href={m.attachmentUrl}
                    target="_blank"
                    rel="noreferrer"
                    className={`d-inline-flex align-items-center gap-1 mt-1 small ${isMe ? 'text-info' : 'text-primary'}`}
                  >
                    <FaFilePdf /> {m.attachmentName || 'Attachment'}
                  </a>
                )}
              </div>
              <small className="text-muted" style={{ fontSize: '0.7rem' }}>
                {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                {isMe && ' ✓✓'}
              </small>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      <Form onSubmit={handleSend} className="p-2 border-top d-flex align-items-center gap-2">
        <label className="btn btn-outline-secondary btn-sm mb-0" title="Attach file">
          <FaPaperclip />
          <input type="file" hidden onChange={(e) => setFile(e.target.files[0])} />
        </label>
        <Form.Control
          placeholder={file ? `Attached: ${file.name}` : 'Type an encrypted message...'}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <Button type="submit" variant="success">
          <FaPaperPlane />
        </Button>
      </Form>
    </div>
  );
}
