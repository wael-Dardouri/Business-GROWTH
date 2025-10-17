import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { Toast, ToastContainer } from 'react-bootstrap';

const ToastCtx = createContext({
  toasts: [],
  pushToast: () => {},
  clearToast: () => {},
});

let toastIdCounter = 0;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const pushToast = useCallback((toast) => {
    toastIdCounter += 1;
    const id = toastIdCounter;
    const next = {
      id,
      title: toast.title || 'Notification',
      message: toast.message || '',
      variant: toast.variant || 'info',
      autohide: toast.autohide !== false,
      delay: toast.delay ?? 4000,
    };
    setToasts((prev) => [...prev, next]);
    return id;
  }, []);

  const clearToast = useCallback((id) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const value = useMemo(
    () => ({
      toasts,
      pushToast,
      clearToast,
    }),
    [toasts, pushToast, clearToast]
  );

  return (
    <ToastCtx.Provider value={value}>
      {children}
      <ToastContainer position="bottom-end" className="p-3">
        {toasts.map((toast) => (
          <Toast
            key={toast.id}
            bg={toast.variant}
            onClose={() => clearToast(toast.id)}
            autohide={toast.autohide}
            delay={toast.delay}
          >
            <Toast.Header closeButton>
              <strong className="me-auto">{toast.title}</strong>
            </Toast.Header>
            <Toast.Body className="text-white">{toast.message}</Toast.Body>
          </Toast>
        ))}
      </ToastContainer>
    </ToastCtx.Provider>
  );
}

export const useToasts = () => useContext(ToastCtx);
