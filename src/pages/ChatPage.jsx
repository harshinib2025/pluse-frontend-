import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUp, Check, Circle, MessageCircle, Send, Users } from 'lucide-react';
import api, { getErrorMessage } from '../api';
import { useAuth } from '../contexts/AuthContext';
import { useRealtime } from '../contexts/RealtimeContext';
import { EmptyState, ErrorBanner, Loading, PageHeading } from '../components/Primitives';

export default function ChatPage() {
  const { user } = useAuth();
  const { socket, onlineUsers } = useRealtime();
  const [contacts, setContacts] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [messages, setMessages] = useState([]);
  const [body, setBody] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    api.get('/tasks').then(({ data }) => {
      const contactMap = new Map();
      data.tasks.forEach((task) => {
        [task.assignedTo, task.createdBy].forEach((person) => {
          if (person && person._id !== user?._id) contactMap.set(person._id, person);
        });
      });
      const people = [...contactMap.values()].sort((a, b) => a.name.localeCompare(b.name));
      setContacts(people);
      setSelectedId(people[0]?._id || '');
    }).catch((err) => setError(getErrorMessage(err))).finally(() => setLoading(false));
  }, [user]);

  const loadMessages = useCallback(async () => {
    if (!selectedId) { setMessages([]); return; }
    try {
      const { data } = await api.get(`/collaboration/messages/${selectedId}`);
      setMessages(data.messages);
      setError('');
    } catch (err) { setError(getErrorMessage(err)); }
  }, [selectedId]);
  useEffect(() => { loadMessages(); }, [loadMessages]);
  useEffect(() => {
    if (!socket) return undefined;
    const handleMessage = (message) => {
      const senderId = message.sender?._id || message.sender;
      const recipientId = message.recipient?._id || message.recipient;
      if (senderId === selectedId || recipientId === selectedId) setMessages((current) => current.some((item) => item._id === message._id) ? current : [...current, message]);
    };
    socket.on('message:new', handleMessage);
    return () => socket.off('message:new', handleMessage);
  }, [socket, selectedId]);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const selected = useMemo(() => contacts.find((contact) => contact._id === selectedId), [contacts, selectedId]);

  function send(event) {
    event.preventDefault();
    const message = body.trim();
    if (!message || !selectedId || !socket || sending) return;
    setSending(true);
    socket.emit('message:send', { recipientId: selectedId, body: message }, (response) => {
      setSending(false);
      if (response?.error) setError(response.error);
      else { setBody(''); setError(''); }
    });
  }

  if (loading) return <Loading label="Loading your conversations" />;
  return <>
    <PageHeading eyebrow="REAL-TIME COLLABORATION" title="Messages" description="Quick, private conversations with people in your work circle." />
    <ErrorBanner message={error} />
    <section className="content-card chat-window">
      <aside className="chat-people">
        <div className="chat-list-title"><span>CONVERSATIONS</span><Users size={15} /></div>
        {contacts.length ? contacts.map((contact) => <button key={contact._id} className={`contact-row ${selectedId === contact._id ? 'selected' : ''}`} onClick={() => setSelectedId(contact._id)}>
          <span className="avatar">{contact.name.slice(0, 1)}</span><span className="contact-copy"><strong>{contact.name}</strong><small>{contact.role || 'Workspace member'}</small></span><i className={`presence-dot ${onlineUsers.includes(contact._id) ? 'online' : ''}`} />
        </button>) : <div className="chat-no-contacts">Teammates appear here when you share a task.</div>}
      </aside>
      <div className="chat-conversation">
        {selected ? <>
          <div className="conversation-header"><span className="avatar">{selected.name.slice(0, 1)}</span><div><strong>{selected.name}</strong><small><Circle size={7} fill="currentColor" />{onlineUsers.includes(selectedId) ? 'Online now' : 'Offline'}</small></div></div>
          <div className="message-list">
            {messages.length ? messages.map((message, index) => {
              const isMine = (message.sender?._id || message.sender) === user?._id;
              const previous = messages[index - 1];
              const showDay = !previous || new Date(message.createdAt).toDateString() !== new Date(previous.createdAt).toDateString();
              return <div key={message._id}>
                {showDay && <div className="chat-day-divider"><span>{new Date(message.createdAt).toLocaleDateString(undefined, { month: 'long', day: 'numeric' })}</span></div>}
                <div className={`message-row ${isMine ? 'mine' : ''}`}><div className="message-bubble">{message.body}<small>{new Date(message.createdAt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}{isMine && <Check size={12} />}</small></div></div>
              </div>;
            }) : <EmptyState icon={MessageCircle} title="Say hello" description={`Start a conversation with ${selected.name}.`} />}
            <div ref={bottomRef} />
          </div>
          <form className="message-form" onSubmit={send}><input value={body} onChange={(e) => setBody(e.target.value)} maxLength={2000} placeholder={`Message ${selected.name}…`} /><button className="send-button" disabled={!body.trim() || sending} aria-label="Send message"><ArrowUp size={18} /></button><small>↵ to send</small></form>
        </> : <EmptyState icon={MessageCircle} title="Your team, one message away" description="Choose a teammate from your task collaborators to start a conversation." />}
      </div>
    </section>
  </>;
}
