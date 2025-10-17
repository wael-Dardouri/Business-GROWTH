import React, { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  Button,
  Form,
  Row,
  Col,
  Table,
  InputGroup,
  Spinner,
  Alert,
} from 'react-bootstrap';

const VAT_RATES = [0, 7, 13, 19];
const FODEC_OPTIONS = [0, 1];
const WITHHOLDING_OPTIONS = [0, 1.5];
const STAMP_OPTIONS = [0, 0.6];

const baseInvoice = {
  client: {
    name: '',
    email: '',
    phone: '',
    address: '',
    taxId: '',
  },
  dueDate: '',
  items: [
    {
      productId: '',
      description: '',
      qty: 1,
      unitPrice: 0,
      vatRate: VAT_RATES[VAT_RATES.length - 1],
    },
  ],
  notes: '',
  fodecRate: FODEC_OPTIONS[0],
  withholdingRate: WITHHOLDING_OPTIONS[0],
  stampDuty: STAMP_OPTIONS[1],
};

function computeItemsTotals(items = []) {
  let subtotal = 0;
  let totalTax = 0;
  const formatted = items.map((item) => {
    const qty = Number(item.qty) || 0;
    const unitPrice = Number(item.unitPrice) || 0;
    const vatRate = Number(item.vatRate) || 0;
    const base = qty * unitPrice;
    const tax = base * (vatRate / 100);
    subtotal += base;
    totalTax += tax;
    return {
      ...item,
      total: Math.round((base + tax) * 100) / 100,
    };
  });

  subtotal = Math.round(subtotal * 100) / 100;
  totalTax = Math.round(totalTax * 100) / 100;
  const total = Math.round((subtotal + totalTax) * 100) / 100;
  return { items: formatted, subtotal, totalTax, total };
}

export default function InvoiceCreateModal({
  show,
  onHide,
  onSubmit,
  products = [],
  loadingProducts = false,
  loading = false,
}) {
  const [form, setForm] = useState(baseInvoice);
  const [error, setError] = useState('');

  useEffect(() => {
    if (show) {
      setForm({
        ...baseInvoice,
        dueDate: new Date().toISOString().slice(0, 10),
      });
      setError('');
    }
  }, [show]);

  const productLookup = useMemo(() => {
    const map = new Map();
    products.forEach((product) => map.set(product._id, product));
    return map;
  }, [products]);

  const totals = useMemo(() => computeItemsTotals(form.items), [form.items]);
  const fodecAmount = useMemo(
    () => Math.round((totals.subtotal * (Number(form.fodecRate) || 0) / 100) * 100) / 100,
    [totals.subtotal, form.fodecRate]
  );
  const withholdingAmount = useMemo(
    () => Math.round((totals.subtotal * (Number(form.withholdingRate) || 0) / 100) * 100) / 100,
    [totals.subtotal, form.withholdingRate]
  );
  const stampDutyAmount = useMemo(
    () => Math.round((Number(form.stampDuty) || 0) * 100) / 100,
    [form.stampDuty]
  );
  const netPayable = useMemo(
    () =>
      Math.round((totals.total + fodecAmount + stampDutyAmount - withholdingAmount) * 100) /
      100,
    [totals.total, fodecAmount, stampDutyAmount, withholdingAmount]
  );

  const updateClient = (field, value) => {
    setForm((prev) => ({
      ...prev,
      client: {
        ...prev.client,
        [field]: value,
      },
    }));
  };

  const updateItem = (index, field, value) => {
    setForm((prev) => {
      const next = [...prev.items];
      next[index] = { ...next[index], [field]: value };

      if (field === 'productId') {
        const product = productLookup.get(value);
        if (product) {
          next[index] = {
            ...next[index],
            description: product.name,
            unitPrice: product.salePrice || 0,
            vatRate: product.vatRate || 0,
          };
        }
      }

      return { ...prev, items: next };
    });
  };

  const addItem = () => {
    setForm((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          productId: '',
          description: '',
          qty: 1,
          unitPrice: 0,
          vatRate: VAT_RATES[VAT_RATES.length - 1],
        },
      ],
    }));
  };

  const removeItem = (index) => {
    setForm((prev) => {
      if (prev.items.length === 1) return prev;
      return {
        ...prev,
        items: prev.items.filter((_, idx) => idx !== index),
      };
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (!form.client.name.trim()) {
      setError('Le nom du client est requis.');
      return;
    }

    const { items } = totals;
    if (!items.length) {
      setError('Ajoutez au moins une ligne.');
      return;
    }

    if (items.some((item) => (Number(item.qty) || 0) <= 0)) {
      setError('La quantite doit etre positive.');
      return;
    }

    const payload = {
      client: {
        name: form.client.name.trim(),
        email: form.client.email.trim() || undefined,
        phone: form.client.phone.trim() || undefined,
        address: form.client.address.trim() || undefined,
        taxId: form.client.taxId.trim() || undefined,
      },
      dueDate: form.dueDate ? new Date(form.dueDate).toISOString() : undefined,
      items: items.map((item) => ({
        productId: item.productId || undefined,
        description: item.description,
        qty: Number(item.qty) || 0,
        unitPrice: Number(item.unitPrice) || 0,
        vatRate: Number(item.vatRate) || 0,
      })),
      notes: form.notes?.trim() || undefined,
      fodecRate: Number(form.fodecRate) || 0,
      withholdingRate: Number(form.withholdingRate) || 0,
      stampDuty: stampDutyAmount,
    };

    try {
      await onSubmit(payload);
    } catch (err) {
      setError(err.message || 'Creation impossible.');
    }
  };

  return (
    <Modal show={show} onHide={onHide} size="lg" backdrop="static">
      <Form onSubmit={handleSubmit}>
        <Modal.Header closeButton>
          <Modal.Title>Nouvelle facture</Modal.Title>
        </Modal.Header>
        <Modal.Body className="d-grid gap-3">
          {error ? <Alert variant="danger">{error}</Alert> : null}

          <Row className="g-3">
            <Col md={6}>
              <Form.Group controlId="invoiceClientName">
                <Form.Label>Client</Form.Label>
                <Form.Control
                  value={form.client.name}
                  onChange={(event) => updateClient('name', event.target.value)}
                  required
                />
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group controlId="invoiceClientEmail">
                <Form.Label>Email</Form.Label>
                <Form.Control
                  type="email"
                  value={form.client.email}
                  onChange={(event) => updateClient('email', event.target.value)}
                />
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group controlId="invoiceClientPhone">
                <Form.Label>Telephone</Form.Label>
                <Form.Control
                  value={form.client.phone}
                  onChange={(event) => updateClient('phone', event.target.value)}
                />
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group controlId="invoiceClientTax">
                <Form.Label>Matricule fiscal</Form.Label>
                <Form.Control
                  value={form.client.taxId}
                  onChange={(event) => updateClient('taxId', event.target.value)}
                />
              </Form.Group>
            </Col>
            <Col xs={12}>
              <Form.Group controlId="invoiceClientAddress">
                <Form.Label>Adresse</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={2}
                  value={form.client.address}
                  onChange={(event) => updateClient('address', event.target.value)}
                />
              </Form.Group>
            </Col>
          </Row>

          <Row className="g-3">
            <Col md={4}>
              <Form.Group controlId="invoiceDueDate">
                <Form.Label>Echeance</Form.Label>
                <Form.Control
                  type="date"
                  value={form.dueDate}
                  onChange={(event) => setForm((prev) => ({ ...prev, dueDate: event.target.value }))}
                />
              </Form.Group>
            </Col>
          </Row>

          <Row className="g-3">
            <Col md={4}>
              <Form.Group controlId="invoiceFodec">
                <Form.Label>FODEC (%)</Form.Label>
                <Form.Select
                  value={form.fodecRate}
                  onChange={(event) => setForm((prev) => ({ ...prev, fodecRate: Number(event.target.value) }))}
                >
                  {FODEC_OPTIONS.map((rate) => (
                    <option key={rate} value={rate}>
                      {rate.toFixed(2)} %
                    </option>
                  ))}
                </Form.Select>
                <small className="text-muted">Montant: {fodecAmount.toFixed(2)} TND</small>
              </Form.Group>
            </Col>
            <Col md={4}>
              <Form.Group controlId="invoiceWithholding">
                <Form.Label>Retenue a la source (%)</Form.Label>
                <Form.Select
                  value={form.withholdingRate}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, withholdingRate: Number(event.target.value) }))
                  }
                >
                  {WITHHOLDING_OPTIONS.map((rate) => (
                    <option key={rate} value={rate}>
                      {rate.toFixed(2)} %
                    </option>
                  ))}
                </Form.Select>
                <small className="text-muted">
                  Montant: {withholdingAmount.toFixed(2)} TND
                </small>
              </Form.Group>
            </Col>
            <Col md={4}>
              <Form.Group controlId="invoiceStamp">
                <Form.Label>Timbre fiscal</Form.Label>
                <Form.Select
                  value={form.stampDuty}
                  onChange={(event) => setForm((prev) => ({ ...prev, stampDuty: Number(event.target.value) }))}
                >
                  {STAMP_OPTIONS.map((value) => (
                    <option key={value} value={value}>
                      {value.toFixed(3)} TND
                    </option>
                  ))}
                </Form.Select>
                <small className="text-muted">
                  Montant: {stampDutyAmount.toFixed(2)} TND
                </small>
              </Form.Group>
            </Col>
          </Row>

          <div className="d-flex justify-content-between align-items-center">
            <h5 className="mb-0">Articles</h5>
            <Button size="sm" variant="outline-primary" onClick={addItem}>
              Ajouter une ligne
            </Button>
          </div>

          <Table responsive bordered hover className="align-middle">
            <thead>
              <tr>
                <th style={{ minWidth: 180 }}>Produit</th>
                <th>Description</th>
                <th style={{ width: 90 }}>Quantite</th>
                <th style={{ width: 120 }}>Prix unit.</th>
                <th style={{ width: 90 }}>TVA %</th>
                <th style={{ width: 120 }}>Total</th>
                <th style={{ width: 60 }} />
              </tr>
            </thead>
            <tbody>
              {form.items.map((item, index) => (
                <tr key={index}>
                  <td>
                    <Form.Select
                      value={item.productId}
                      onChange={(event) => updateItem(index, 'productId', event.target.value)}
                      disabled={loadingProducts}
                    >
                      <option value="">-- selectionner --</option>
                      {products.map((product) => (
                        <option key={product._id} value={product._id}>
                          {product.name}
                        </option>
                      ))}
                    </Form.Select>
                  </td>
                  <td>
                    <Form.Control
                      value={item.description}
                      onChange={(event) => updateItem(index, 'description', event.target.value)}
                      required
                    />
                  </td>
                  <td>
                    <Form.Control
                      type="number"
                      min="0"
                      step="1"
                      value={item.qty}
                      onChange={(event) => updateItem(index, 'qty', event.target.value)}
                      required
                    />
                  </td>
                  <td>
                    <InputGroup>
                      <Form.Control
                        type="number"
                        min="0"
                        step="0.01"
                        value={item.unitPrice}
                        onChange={(event) => updateItem(index, 'unitPrice', event.target.value)}
                        required
                      />
                      <InputGroup.Text>TND</InputGroup.Text>
                    </InputGroup>
                  </td>
                  <td>
                    <Form.Select
                      value={item.vatRate}
                      onChange={(event) => updateItem(index, 'vatRate', event.target.value)}
                    >
                      {VAT_RATES.map((rate) => (
                        <option key={rate} value={rate}>
                          {rate.toFixed(2)} %
                        </option>
                      ))}
                    </Form.Select>
                  </td>
                  <td>{computeItemsTotals([item]).total.toFixed(2)} TND</td>
                  <td className="text-end">
                    <Button
                      size="sm"
                      variant="outline-danger"
                      onClick={() => removeItem(index)}
                      disabled={form.items.length === 1}
                    >
                      -
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>

          <Row>
            <Col md={{ span: 4, offset: 8 }}>
              <div className="d-flex justify-content-between">
                <span>Sous-total</span>
                <strong>{totals.subtotal.toFixed(2)} TND</strong>
              </div>
              <div className="d-flex justify-content-between">
                <span>TVA</span>
                <strong>{totals.totalTax.toFixed(2)} TND</strong>
              </div>
              <div className="d-flex justify-content-between fs-5">
                <span>Total</span>
                <strong>{totals.total.toFixed(2)} TND</strong>
              </div>
              <div className="d-flex justify-content-between">
                <span>FODEC</span>
                <strong>{fodecAmount.toFixed(2)} TND</strong>
              </div>
              <div className="d-flex justify-content-between">
                <span>Retenue a la source</span>
                <strong>-{withholdingAmount.toFixed(2)} TND</strong>
              </div>
              <div className="d-flex justify-content-between">
                <span>Timbre</span>
                <strong>{stampDutyAmount.toFixed(2)} TND</strong>
              </div>
              <div className="d-flex justify-content-between fs-5 mt-2">
                <span>Net a payer</span>
                <strong>{netPayable.toFixed(2)} TND</strong>
              </div>
            </Col>
          </Row>

          <Form.Group controlId="invoiceNotes">
            <Form.Label>Note</Form.Label>
            <Form.Control
              as="textarea"
              rows={2}
              value={form.notes}
              onChange={(event) => setForm((prev) => ({ ...prev, notes: event.target.value }))}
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
                Creation...
              </>
            ) : (
              'Creer la facture'
            )}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
}
