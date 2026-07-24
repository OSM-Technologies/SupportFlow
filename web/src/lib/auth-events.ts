type SessionExpiredHandler = () => void;
let sessionExpiredHandler: SessionExpiredHandler | null = null;

export function onSessionExpired(handler: SessionExpiredHandler): () => void {
  sessionExpiredHandler = handler;
  return () => {
    sessionExpiredHandler = null;
  };
}

export function emitSessionExpired(): void {
  sessionExpiredHandler?.();
}
