import React, { useMemo } from 'react';
import {
  Modal,
  Button,
  Badge,
  Table,
  Row,
  Col,
  ListGroup,
  Spinner,
} from 'react-bootstrap';

const statusVariants = {
  draft: 'secondary',
  sent: 'info',
  paid: 'success',
  overdue: 'danger',
};

export default function InvoiceDetailsModal({
  show,
  onHide,
  invoice,
  onPay,
  onRemind,
  onStatusChange,
  onExport,
  statusLoading = false,
  remindLoading = false,
  paymentLoading = false,
}) {
  const totals = useMemo(() => {
    if (!invoice) {
      return {
        subtotal: '0.00',
        totalTax: '0.00',
        total: '0.00',
        fodecAmount: '0.00',
        withholdingAmount: '0.00',
        stampDuty: '0.00',
        netPayable: '0.00',
      };
    }
    return {
      subtotal: Number(invoice.subtotal || 0).toFixed(2),
      totalTax: Number(invoice.totalTax || 0).toFixed(2),
      total: Number(invoice.total || 0).toFixed(2),
      fodecAmount: Number(invoice.fodecAmount || 0).toFixed(2),
      withholdingAmount: Number(invoice.withholdingAmount || 0).toFixed(2),
      stampDuty: Number(invoice.stampDuty || 0).toFixed(2),
      netPayable: Number(invoice.netPayable || invoice.total || 0).toFixed(2),
    };
  }, [invoice]);

  return (
    <Modal show={show} onHide={onHide} size="lg" centered scrollable>
      <Modal.Header closeButton>
        <Modal.Title>Details facture</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {!invoice ? (
          <div className="d-flex justify-content-center py-4">
            <Spinner animation="border" />
          </div>
        ) : (
          <>
            <Row className="mb-4">
              <Col md={6}>
                <h5 className="mb-1">Facture {invoice.number}</h5>
                <p className="mb-1">
                  Echeance :{' '}
                  {invoice.dueDate ? new Date(invoice.dueDate).toLocaleDateString() : '-'}
                </p>
                <p className="mb-1">Cree le : {new Date(invoice.createdAt).toLocaleDateString()}</p>
                <Badge bg={statusVariants[invoice.status] || 'secondary'}>
                  {invoice.status?.toUpperCase()}
                </Badge>
              </Col>
              <Col md={6}>
                <h6>Client</h6>
                <p className="mb-1 fw-semibold">{invoice.client?.name}</p>
                <p className="mb-1">{invoice.client?.email}</p>
                <p className="mb-1">{invoice.client?.phone}</p>
                <p className="mb-1">{invoice.client?.address}</p>
                <p className="mb-1">
                  <small>{invoice.client?.taxId}</small>
                </p>
              </Col>
            </Row>

            <Table bordered hover responsive className="align-middle">
              <thead>
                <tr>
                  <th>Description</th>
                  <th>Quantite</th>
                  <th>Prix unit.</th>
                  <th>TVA</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {invoice.items?.map((item, idx) => (
                  <tr key={idx}>
                    <td>{item.description}</td>
                    <td>{item.qty}</td>
                    <td>{Number(item.unitPrice || 0).toFixed(2)} TND</td>
                    <td>{Number(item.vatRate || 0).toFixed(2)} %</td>
                    <td>{Number(item.total || 0).toFixed(2)} TND</td>
                  </tr>
                ))}
              </tbody>
            </Table>

            {invoice.vatSummary?.length ? (
              <Row className="mb-3">
                <Col md={6}>
                  <h6>Resume TVA</h6>
                  <Table bordered size="sm">
                    <thead>
                      <tr>
                        <th>Taux</th>
                        <th>Base</th>
                        <th>Montant TVA</th>
                      </tr>
                    </thead>
                    <tbody>
                      {invoice.vatSummary.map((entry, idx) => (
                        <tr key={idx}>
                          <td>{Number(entry.rate || 0).toFixed(2)} %</td>
                          <td>{Number(entry.base || 0).toFixed(2)} TND</td>
                          <td>{Number(entry.tax || 0).toFixed(2)} TND</td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </Col>
              </Row>
            ) : null}

            <Row className="mb-3">
              <Col md={{ span: 4, offset: 8 }}>
                <div className="d-flex justify-content-between">
                  <span>Sous-total</span>
                  <strong>{totals.subtotal} TND</strong>
                </div>
                <div className="d-flex justify-content-between">
                  <span>TVA</span>
                  <strong>{totals.totalTax} TND</strong>
                </div>
                <div className="d-flex justify-content-between">
                  <span>FODEC ({invoice?.fodecRate || 0}%)</span>
                  <strong>{totals.fodecAmount} TND</strong>
                </div>
                <div className="d-flex justify-content-between">
                  <span>Retenue a la source ({invoice?.withholdingRate || 0}%)</span>
                  <strong>-{totals.withholdingAmount} TND</strong>
                </div>
                <div className="d-flex justify-content-between">
                  <span>Timbre</span>
                  <strong>{totals.stampDuty} TND</strong>
                </div>
                <div className="d-flex justify-content-between fs-5 mt-2">
                  <span>Total TTC</span>
                  <strong>{totals.total} TND</strong>
                </div>
                <div className="d-flex justify-content-between fs-5">
                  <span>Net a payer</span>
                  <strong>{totals.netPayable} TND</strong>
                </div>
              </Col>
            </Row>

            <Row>
              <Col md={6}>
                <h6>Paiements</h6>
                {invoice.payments?.length ? (
                  <ListGroup>
                    {invoice.payments.map((payment, idx) => (
                      <ListGroup.Item key={idx}>
                        <div className="d-flex justify-content-between">
                          <span>
                            {new Date(payment.date).toLocaleDateString()} - {payment.method}
                          </span>
                          <strong>{Number(payment.amount || 0).toFixed(2)} TND</strong>
                        </div>
                        {payment.note ? <small className="text-muted">{payment.note}</small> : null}
                      </ListGroup.Item>
                    ))}
                  </ListGroup>
                ) : (
                  <p className="text-muted mb-0">Aucun paiement.</p>
                )}
              </Col>
              <Col md={6}>
                <h6>Notes</h6>
                <p className="text-muted">{invoice.notes || '-'}</p>
              </Col>
            </Row>
          </>
        )}
      </Modal.Body>
      <Modal.Footer className="d-flex flex-wrap gap-2">
        <Button variant="secondary" onClick={onHide}>
          Fermer
        </Button>
        <Button variant="outline-primary" onClick={onExport} disabled={!invoice}>
          Exporter (PDF)
        </Button>
        <Button variant="outline-info" onClick={onRemind} disabled={remindLoading || !invoice}>
          {remindLoading ? 'Envoi...' : 'Envoyer relance'}
        </Button>
        <Button variant="outline-success" onClick={onPay} disabled={paymentLoading || !invoice}>
          {paymentLoading ? 'Paiement...' : 'Enregistrer paiement'}
        </Button>
        <div className="ms-auto d-flex gap-2">
          <FormSelectStatus
            current={invoice?.status}
            onChange={onStatusChange}
            loading={statusLoading}
          />
        </div>
      </Modal.Footer>
    </Modal>
  );
}

function FormSelectStatus({ current, onChange, loading }) {
  const options = [
    { value: 'draft', label: 'Brouillon' },
    { value: 'sent', label: 'Envoyee' },
    { value: 'paid', label: 'Payee' },
    { value: 'overdue', label: 'En retard' },
  ];

  return (
    <select
      className="form-select"
      style={{ minWidth: 160 }}
      value={current || ''}
      onChange={(event) => onChange(event.target.value)}
      disabled={loading}
    >
      <option value="" disabled>
        Modifier statut
      </option>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}

