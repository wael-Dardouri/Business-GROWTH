import React, { useEffect, useState } from 'react';
import { Modal, Button, Form, Alert, Spinner } from 'react-bootstrap';

const defaultClient = {
  name: '',
  email: '',
  phone: '',
  address: '',
  taxId: '',
  isActive: true,
};

export default function ClientModal({ show, onHide, onSubmit, initialClient, loading }) {
  const [form, setForm] = useState(defaultClient);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialClient) {
      setForm({
        name: initialClient.name || '',
        email: initialClient.email || '',
        phone: initialClient.phone || '',
        address: initialClient.address || '',
        taxId: initialClient.taxId || '',
        isActive: initialClient.isActive !== false,
      });
    } else {
      setForm(defaultClient);
    }
  }, [initialClient, show]);

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    if (!form.name.trim()) {
      setError('Le nom est requis.');
      return;
    }

    try {
      await onSubmit(form);
    } catch (err) {
      setError(err.message || 'Impossible denregistrer le client');
    }
  };

  return (
    <Modal show={show} onHide={onHide} backdrop="static">
      <Form onSubmit={handleSubmit}>
        <Modal.Header closeButton>
          <Modal.Title>{initialClient ? 'Modifier le client' : 'Nouveau client'}</Modal.Title>
        </Modal.Header>
        <Modal.Body className="d-grid gap-3">
          {error ? <Alert variant="danger">{error}</Alert> : null}
          <Form.Group controlId="clientName">
            <Form.Label>Nom</Form.Label>
            <Form.Control
              name="name"
              value={form.name}
              onChange={handleChange}
              required
            />
          </Form.Group>
          <Form.Group controlId="clientEmail">
            <Form.Label>Email</Form.Label>
            <Form.Control
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
            />
          </Form.Group>
          <Form.Group controlId="clientPhone">
            <Form.Label>Telephone</Form.Label>
            <Form.Control
              name="phone"
              value={form.phone}
              onChange={handleChange}
            />
          </Form.Group>
          <Form.Group controlId="clientAddress">
            <Form.Label>Adresse</Form.Label>
            <Form.Control
              as="textarea"
              rows={2}
              name="address"
              value={form.address}
              onChange={handleChange}
            />
          </Form.Group>
          <Form.Group controlId="clientTax">
            <Form.Label>Matricule fiscal</Form.Label>
            <Form.Control
              name="taxId"
              value={form.taxId}
              onChange={handleChange}
            />
          </Form.Group>
          <Form.Check
            type="switch"
            id="clientActive"
            label="Actif"
            name="isActive"
            checked={form.isActive}
            onChange={handleChange}
          />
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
