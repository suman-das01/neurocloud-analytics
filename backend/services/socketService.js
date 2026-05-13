import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const initializeSocket = (io) => {
  io.use((socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token || socket.handshake.headers.authorization?.split(' ')[1];

      if (!token) {
        return next(new Error('Socket authentication token is required.'));
      }

      const decoded = jwt.verify(token, env.JWT_SECRET);
      socket.userId = decoded.userId;
      next();
    } catch (error) {
      next(new Error('Invalid socket token.'));
    }
  });

  io.on('connection', (socket) => {
    socket.join(socket.userId);
    socket.emit('socket:connected', {
      message: 'Socket connection established successfully.'
    });

    socket.on('dashboard:join', (room) => {
      if (room) {
        socket.join(room);
      }
    });

    socket.on('disconnect', () => {
      socket.leave(socket.userId);
    });
  });
};
