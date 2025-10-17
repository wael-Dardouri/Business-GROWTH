import React, { useEffect, useState } from 'react';
import { Modal, Button, Form, Alert, Spinner } from 'react-bootstrap';

const defaultProduct = {
  name: '',
  sku: '',
  category: '',
  purchasePrice: '',
  salePrice: '',
  stock: '',
  unit: 'pcs',
  vatRate: '',
  isActive: true,
};

export default function ProductModal({ show, onHide, onSubmit, initialProduct, loading }) {
  const [form, setForm] = useState(defaultProduct);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialProduct) {
      setForm({
        name: initialProduct.name || '',
        sku: initialProduct.sku || '',
        category: initialProduct.category || '',
        purchasePrice: initialProduct.purchasePrice ?? '',
        salePrice: initialProduct.salePrice ?? '',
        stock: initialProduct.stock ?? '',
        unit: initialProduct.unit || 'pcs',
        vatRate: initialProduct.vatRate ?? '',
        isActive: initialProduct.isActive !== false,
      });
    } else {
      setForm(defaultProduct);
    }
  }, [initialProduct, show]);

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
    if (form.salePrice === '') {
      setError('Le prix de vente est requis.');
      return;
    }

    try {
      await onSubmit({
        ...form,
        purchasePrice: Number(form.purchasePrice || 0),
        salePrice: Number(form.salePrice || 0),
        stock: Number(form.stock || 0),
        vatRate: Number(form.vatRate || 0),
      });
    } catch (err) {
      setError(err.message || 'Impossible denregistrer le produit');
    }
  };

  return (
    <Modal show={show} onHide={onHide} backdrop="static" size="lg">
      <Form onSubmit={handleSubmit}>
        <Modal.Header closeButton>
          <Modal.Title>{initialProduct ? 'Modifier le produit' : 'Nouveau produit'}</Modal.Title>
        </Modal.Header>
        <Modal.Body className="d-grid gap-3">
          {error ? <Alert variant="danger">{error}</Alert> : null}

          <div className="row g-3">
            <div className="col-md-6">
              <Form.Group controlId="productName">
                <Form.Label>Nom</Form.Label>
                <Form.Control
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  required
                />
              </Form.Group>
            </div>
            <div className="col-md-3">
              <Form.Group controlId="productSku">
                <Form.Label>SKU</Form.Label>
                <Form.Control
                  name="sku"
                  value={form.sku}
                  onChange={handleChange}
                />
              </Form.Group>
            </div>
            <div className="col-md-3">
              <Form.Group controlId="productCategory">
                <Form.Label>Categorie</Form.Label>
                <Form.Control
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                />
              </Form.Group>
            </div>
          </div>

          <div className="row g-3">
            <div className="col-md-3">
              <Form.Group controlId="productPurchasePrice">
                <Form.Label>Prix achat</Form.Label>
                <Form.Control
                  type="number"
                  min="0"
                  step="0.01"
                  name="purchasePrice"
                  value={form.purchasePrice}
                  onChange={handleChange}
                />
              </Form.Group>
            </div>
            <div className="col-md-3">
              <Form.Group controlId="productSalePrice">
                <Form.Label>Prix vente</Form.Label>
                <Form.Control
                  type="number"
                  min="0"
                  step="0.01"
                  name="salePrice"
                  value={form.salePrice}
                  onChange={handleChange}
                  required
                />
              </Form.Group>
            </div>
            <div className="col-md-3">
              <Form.Group controlId="productStock">
                <Form.Label>Stock</Form.Label>
                <Form.Control
                  type="number"
                  min="0"
                  name="stock"
                  value={form.stock}
                  onChange={handleChange}
                />
              </Form.Group>
            </div>
            <div className="col-md-3">
              <Form.Group controlId="productUnit">
                <Form.Label>Unite</Form.Label>
                <Form.Control
                  name="unit"
                  value={form.unit}
                  onChange={handleChange}
                />
              </Form.Group>
            </div>
          </div>

          <div className="row g-3">
            <div className="col-md-3">
              <Form.Group controlId="productVat">
                <Form.Label>TVA (%)</Form.Label>
                <Form.Control
                  type="number"
                  min="0"
                  max="100"
                  step="0.5"
                  name="vatRate"
                  value={form.vatRate}
                  onChange={handleChange}
                />
              </Form.Group>
            </div>
            <div className="col-md-3 d-flex align-items-end">
              <Form.Check
                type="switch"
                id="productActive"
                label="Actif"
                name="isActive"
                checked={form.isActive}
                onChange={handleChange}
              />
            </div>
          </div>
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
