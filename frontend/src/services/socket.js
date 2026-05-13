import { io } from 'socket.io-client';

let socketInstance;
let activeToken;

export const connectSocket = (token) => {
  if (socketInstance && activeToken === token) {
    return socketInstance;
  }

  if (socketInstance && activeToken !== token) {
    socketInstance.disconnect();
    socketInstance = null;
  }

  socketInstance = io(import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000', {
    auth: {
      token
    },
    transports: ['websocket', 'polling'],
    reconnectionAttempts: 5
  });
  activeToken = token;

  return socketInstance;
};

export const disconnectSocket = () => {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }

  activeToken = null;
};
