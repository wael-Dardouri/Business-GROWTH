import React from 'react';
import { Modal, Button } from 'react-bootstrap';

export default function ConfirmDialog({
  show,
  title = 'Confirmer',
  message = 'Etes-vous sur ?',
  confirmLabel = 'Confirmer',
  confirmVariant = 'danger',
  cancelLabel = 'Annuler',
  onCancel,
  onConfirm,
  loading = false,
}) {
  return (
    <Modal show={show} onHide={onCancel} backdrop="static" centered>
      <Modal.Header closeButton>
        <Modal.Title>{title}</Modal.Title>
      </Modal.Header>
      <Modal.Body>{message}</Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={onCancel} disabled={loading}>
          {cancelLabel}
        </Button>
        <Button variant={confirmVariant} onClick={onConfirm} disabled={loading}>
          {loading ? 'Patientez...' : confirmLabel}
        </Button>
      </Modal.Footer>
    </Modal>
  );
}
