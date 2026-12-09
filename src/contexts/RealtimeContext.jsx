import { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const RealtimeContext = createContext(null);

export function RealtimeProvider({ children }) {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    if (!user) {
      setSocket(null);
      setOnlineUsers([]);
      setUnread(0);
      return undefined;
    }
    const connection = io(import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000', {
      withCredentials: true,
      transports: ['websocket', 'polling']
    });
    connection.on('presence:online', setOnlineUsers);
    connection.on('notification:new', () => setUnread((count) => count + 1));
    setSocket(connection);
    return () => connection.disconnect();
  }, [user]);

  return (
    <RealtimeContext.Provider value={{ socket, onlineUsers, unread, setUnread }}>
      {children}
    </RealtimeContext.Provider>
  );
}

export function useRealtime() {
  return useContext(RealtimeContext);
}
