import { io, Socket } from 'socket.io-client';

function getSocketUrl(): string {
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (host === 'hotelkada.com' || host.endsWith('.hotelkada.com')) {
      return 'https://api.hotelkada.com';
    }
    if (host !== 'localhost' && host !== '127.0.0.1') {
      const envUrl = process.env.NEXT_PUBLIC_SOCKET_URL || process.env.NEXT_PUBLIC_API_URL;
      if (envUrl && !envUrl.includes('scanpayeat-backend.vercel.app')) {
        return envUrl;
      }
      return 'https://api.hotelkada.com';
    }
  }
  return process.env.NEXT_PUBLIC_SOCKET_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001';
}

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) {
    socket = io(getSocketUrl(), {
      transports: ['websocket', 'polling'],
      withCredentials: true,
      autoConnect: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });

    socket.on('connect', () => {
      console.log('⚡ Socket connected:', socket?.id);
    });

    socket.on('connect_error', (err) => {
      console.warn('⚠️ Socket connection error:', err.message);
    });
  }

  return socket;
}

export function joinShopRoom(shopId: number) {
  const s = getSocket();
  if (s.connected) {
    s.emit('join_shop', { shopId });
  } else {
    s.once('connect', () => {
      s.emit('join_shop', { shopId });
    });
  }
}

export function joinOrderRoom(orderId: number) {
  const s = getSocket();
  if (s.connected) {
    s.emit('join_order', { orderId });
  } else {
    s.once('connect', () => {
      s.emit('join_order', { orderId });
    });
  }
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
