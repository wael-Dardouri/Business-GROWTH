import React, { useEffect, useState } from 'react';
import { Modal, Form, Button, Spinner, Alert } from 'react-bootstrap';

const PAYMENT_METHODS = [
  { value: 'cash', label: 'Especes' },
  { value: 'cheque', label: 'Cheque' },
  { value: 'transfer', label: 'Virement' },
  { value: 'card', label: 'Carte' },
  { value: 'other', label: 'Autre' },
];

const initialForm = { amount: '', method: PAYMENT_METHODS[0].value, date: '', note: '' };

export default function InvoicePaymentModal({ show, onHide, onSubmit, loading = false, remaining = 0 }) {
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!show) {
      setForm(initialForm);
      setError('');
    } else if (remaining > 0) {
      const formatted = Number(remaining).toFixed(3).replace(/0+$/, '').replace(/\.$/, '');
      setForm((prev) => ({ ...prev, amount: formatted }));
    }
  }, [show, remaining]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    const amountValue = Number(form.amount);
    if (!amountValue || amountValue <= 0) {
      setError('Montant invalide.');
      return;
    }

    try {
      await onSubmit({
        amount: amountValue,
        method: form.method,
        date: form.date || undefined,
        note: form.note || undefined,
      });
      setForm(initialForm);
    } catch (err) {
      setError(err.message || 'Echec denregistrement.');
    }
  };

  return (
    <Modal show={show} onHide={onHide} backdrop="static">
      <Form onSubmit={handleSubmit}>
        <Modal.Header closeButton>
          <Modal.Title>Enregistrer un paiement</Modal.Title>
        </Modal.Header>
        <Modal.Body className="d-grid gap-3">
          {error ? <Alert variant="danger">{error}</Alert> : null}
          <p className="text-muted mb-0">
            Montant restant du : <strong>{Number(remaining || 0).toFixed(2)} TND</strong>
          </p>
          <Form.Group controlId="paymentAmount">
            <Form.Label>Montant</Form.Label>
            <Form.Control
              type="number"
              min="0"
              step="0.01"
              name="amount"
              value={form.amount}
              onChange={handleChange}
              required
            />
          </Form.Group>

          <Form.Group controlId="paymentMethod">
            <Form.Label>Methode</Form.Label>
            <Form.Select name="method" value={form.method} onChange={handleChange} required>
              {PAYMENT_METHODS.map((method) => (
                <option key={method.value} value={method.value}>
                  {method.label}
                </option>
              ))}
            </Form.Select>
          </Form.Group>

          <Form.Group controlId="paymentDate">
            <Form.Label>Date</Form.Label>
            <Form.Control
              type="date"
              name="date"
              value={form.date}
              onChange={handleChange}
            />
          </Form.Group>

          <Form.Group controlId="paymentNote">
            <Form.Label>Note</Form.Label>
            <Form.Control
              as="textarea"
              rows={2}
              name="note"
              value={form.note}
              onChange={handleChange}
            />
          </Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={onHide} disabled={loading}>
            Annuler
          </Button>
          <Button type="submit" variant="primary" disabled={loading}>
            {loading ? (
              <>
                <Spinner as="span" animation="border" size="sm" className="me-2" />
                Enregistrement...
              </>
            ) : (
              'Enregistrer'
            )}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
}
