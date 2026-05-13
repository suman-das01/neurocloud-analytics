import { useEffect, useRef } from 'react';
import { useAuth } from '../hooks/useAuth.js';
import { useDashboard } from '../hooks/useDashboard.js';
import { useToast } from '../hooks/useToast.js';
import { connectSocket, disconnectSocket } from '../services/socket.js';

export default function RealtimeBridge() {
  const { token, isAuthenticated } = useAuth();
  const { refreshRealtimeDashboard } = useDashboard();
  const { pushToast } = useToast();
  const hasShownConnectionToast = useRef(false);
  const refreshTimeoutRef = useRef(null);
  const pendingEventRef = useRef(null);

  useEffect(() => {
    if (!isAuthenticated || !token) {
      disconnectSocket();
      hasShownConnectionToast.current = false;
      pendingEventRef.current = null;
      if (refreshTimeoutRef.current) {
        window.clearTimeout(refreshTimeoutRef.current);
        refreshTimeoutRef.current = null;
      }
      return undefined;
    }

    const socket = connectSocket(token);

    const handleConnected = () => {
      if (!hasShownConnectionToast.current) {
        hasShownConnectionToast.current = true;
        pushToast({
          type: 'success',
          title: 'Realtime sync active',
          message: 'Socket.io connection established with the backend.'
        });
      }
    };

    const handleRefresh = (event) => {
      pendingEventRef.current = event;

      if (refreshTimeoutRef.current) {
        return;
      }

      refreshTimeoutRef.current = window.setTimeout(async () => {
        const latestEvent = pendingEventRef.current;
        pendingEventRef.current = null;
        refreshTimeoutRef.current = null;

        await refreshRealtimeDashboard();

        if (!latestEvent?.event?.startsWith('tracking:')) {
          pushToast({
            type: 'info',
            title: 'Dashboard updated',
            message: latestEvent?.message || 'New analytics data arrived from the backend.'
          });
        }
      }, 1200);
    };

    const handleDisconnect = () => {
      hasShownConnectionToast.current = false;
      pendingEventRef.current = null;
      if (refreshTimeoutRef.current) {
        window.clearTimeout(refreshTimeoutRef.current);
        refreshTimeoutRef.current = null;
      }
    };

    socket.on('socket:connected', handleConnected);
    socket.on('dashboard:refresh', handleRefresh);
    socket.on('disconnect', handleDisconnect);

    return () => {
      socket.off('socket:connected', handleConnected);
      socket.off('dashboard:refresh', handleRefresh);
      socket.off('disconnect', handleDisconnect);
      if (refreshTimeoutRef.current) {
        window.clearTimeout(refreshTimeoutRef.current);
        refreshTimeoutRef.current = null;
      }
      disconnectSocket();
    };
  }, [isAuthenticated, token, refreshRealtimeDashboard, pushToast]);

  return null;
}
