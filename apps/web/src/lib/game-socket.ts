import {
  PROTOCOL_VERSION,
  type ClientToServerEvents,
  type ServerToClientEvents,
} from '@quick-quiz/game';
import { io, type Socket } from 'socket.io-client';
import type { ClientErrorCode } from './error-messages.ts';

export type GameSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

/** A socket to this site's game server; connect it with `connectSocket`. */
export function createGameSocket(): GameSocket {
  return io({ autoConnect: false, auth: { protocolVersion: PROTOCOL_VERSION } });
}

/** Connects (if needed) and resolves once connected, or rejects with a ClientErrorCode. */
export function connectSocket(socket: GameSocket, timeoutMs = 8000): Promise<void> {
  if (socket.connected) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      cleanup();
      reject(new Error('offline' satisfies ClientErrorCode));
    }, timeoutMs);
    const onConnect = () => {
      cleanup();
      resolve();
    };
    const onError = (error: Error) => {
      if (error.message === 'protocol-mismatch') {
        cleanup();
        socket.disconnect();
        reject(new Error('protocol-mismatch' satisfies ClientErrorCode));
      }
      // Otherwise Socket.IO keeps retrying until the timeout.
    };
    const cleanup = () => {
      clearTimeout(timer);
      socket.off('connect', onConnect);
      socket.off('connect_error', onError);
    };
    socket.on('connect', onConnect);
    socket.on('connect_error', onError);
    socket.connect();
  });
}
