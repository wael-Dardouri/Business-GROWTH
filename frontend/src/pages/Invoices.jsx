import React, { useEffect, useMemo, useState } from 'react';
import { Badge, Button, Card, Form } from 'react-bootstrap';
import DataTable from '../components/ui/DataTable';
import Pagination from '../components/ui/Pagination';
import SearchBar from '../components/ui/SearchBar';
import useList from '../hooks/useList';
import {
  listInvoices,
  createInvoice,
  getInvoice,
  recordPayment,
  setStatus,
  sendReminder,
} from '../services/invoices';
import { listProducts } from '../services/products';
import { useToasts } from '../components/ui/ToastContext';
import InvoiceCreateModal from '../components/invoices/InvoiceCreateModal';
import InvoiceDetailsModal from '../components/invoices/InvoiceDetailsModal';
import InvoicePaymentModal from '../components/invoices/InvoicePaymentModal';

const statusColors = {
  draft: 'secondary',
  sent: 'info',
  paid: 'success',
  overdue: 'danger',
};

export default function Invoices() {
  const [statusFilter, setStatusFilter] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [productsLoaded, setProductsLoaded] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [savingInvoice, setSavingInvoice] = useState(false);
  const [statusLoading, setStatusLoading] = useState(false);
  const [remindLoading, setRemindLoading] = useState(false);
  const [paymentLoading, setPaymentLoading] = useState(false);

  const { pushToast } = useToasts();

  const {
    items,
    loading,
    page,
    pages,
    total,
    setPage,
    setQuery,
    setFilters,
    refresh,
    error,
  } = useList((params) => listInvoices({ ...params, status: statusFilter || undefined }));

  useEffect(() => {
    if (error) {
      pushToast({
        variant: 'danger',
        title: 'Factures',
        message: error.message || 'Erreur lors du chargement des factures.',
      });
    }
  }, [error, pushToast]);

  const outstandingAmount = useMemo(() => {
    if (!selectedInvoice) return 0;
    const paid =
      selectedInvoice.payments?.reduce(
        (sum, payment) => sum + Number(payment.amount || 0),
        0
      ) || 0;
    const due = Number(selectedInvoice.netPayable || selectedInvoice.total || 0);
    return Math.max(due - paid, 0);
  }, [selectedInvoice]);

  const columns = useMemo(
    () => [
      { title: 'Numero', key: 'number' },
      {
        title: 'Client',
        key: 'client',
        render: (row) => row.client?.name || '-',
      },
      {
        title: 'Total TTC',
        key: 'total',
        render: (row) => `${Number(row.total || 0).toFixed(2)} TND`,
      },
      {
        title: 'Net a payer',
        key: 'netPayable',
        render: (row) => `${Number(row.netPayable || row.total || 0).toFixed(2)} TND`,
      },
      {
        title: 'Statut',
        key: 'status',
        render: (row) => {
          const variant = statusColors[row.status] || 'secondary';
          return <Badge bg={variant}>{row.status?.toUpperCase()}</Badge>;
        },
      },
      {
        title: 'Echeance',
        key: 'dueDate',
        render: (row) => {
          if (!row.dueDate) return '-';
          const due = new Date(row.dueDate);
          const isOverdue = due < new Date() && row.status !== 'paid';
          return (
            <span className={isOverdue ? 'text-danger fw-semibold' : ''}>
              {due.toLocaleDateString()}
            </span>
          );
        },
      },
      {
        title: 'Cree le',
        key: 'createdAt',
        render: (row) => (row.createdAt ? new Date(row.createdAt).toLocaleDateString() : '-'),
      },
    ],
    []
  );

  const handleStatusChange = (event) => {
    const value = event.target.value;
    setStatusFilter(value);
    setFilters({ status: value || undefined });
  };

  const fetchProducts = async () => {
    setLoadingProducts(true);
    try {
      const result = await listProducts({ page: 1, limit: 200, active: true });
      setProducts(result.items || result || []);
      setProductsLoaded(true);
    } catch (err) {
      pushToast({
        variant: 'danger',
        title: 'Produits',
        message: err.message || 'Impossible de charger les produits.',
      });
      throw err;
    } finally {
      setLoadingProducts(false);
    }
  };

  const openCreate = async () => {
    setCreateOpen(true);
    if (!productsLoaded && !loadingProducts) {
      try {
        await fetchProducts();
      } catch {
        // deja notifie
      }
    }
  };

  const closeCreate = () => {
    if (savingInvoice) return;
    setCreateOpen(false);
  };

  const handleCreate = async (payload) => {
    setSavingInvoice(true);
    try {
      const result = await createInvoice(payload);
      const warnings = result?.warnings || [];
      pushToast({
        variant: warnings.length ? 'warning' : 'success',
        title: 'Facture',
        message: warnings.length ? 'Facture creee avec alertes de stock.' : 'Facture creee avec succes.',
      });
      warnings.forEach((message) =>
        pushToast({ variant: 'warning', title: 'Stock', message, delay: 6000 })
      );
      setCreateOpen(false);
      await refresh();
    } catch (err) {
      const message = err.response?.data?.message || err.message || 'Creation impossible.';
      pushToast({ variant: 'danger', title: 'Facture', message });
      throw err;
    } finally {
      setSavingInvoice(false);
    }
  };

  const openDetails = async (invoiceId) => {
    setSelectedInvoice(null);
    setDetailsLoading(true);
    setDetailsOpen(true);
    try {
      const invoice = await getInvoice(invoiceId);
      setSelectedInvoice(invoice);
    } catch (err) {
      const message = err.response?.data?.message || err.message || 'Impossible de charger la facture.';
      pushToast({ variant: 'danger', title: 'Facture', message });
      setDetailsOpen(false);
    } finally {
      setDetailsLoading(false);
    }
  };

  const closeDetails = () => {
    if (statusLoading || remindLoading || paymentLoading) return;
    setDetailsOpen(false);
    setPaymentOpen(false);
    setSelectedInvoice(null);
  };

  const closePayment = () => {
    if (paymentLoading) return;
    setPaymentOpen(false);
  };

  const handlePayment = async (payload) => {
    if (!selectedInvoice) return;
    setPaymentLoading(true);
    try {
      await recordPayment(selectedInvoice._id, payload);
      pushToast({ variant: 'success', title: 'Facture', message: 'Paiement enregistre.' });
      const updated = await getInvoice(selectedInvoice._id);
      setSelectedInvoice(updated);
      setPaymentOpen(false);
      await refresh();
    } catch (err) {
      const message = err.response?.data?.message || err.message || 'Paiement impossible.';
      pushToast({ variant: 'danger', title: 'Facture', message });
      throw err;
    } finally {
      setPaymentLoading(false);
    }
  };

  const handleReminder = async () => {
    if (!selectedInvoice) return;
    setRemindLoading(true);
    try {
      await sendReminder(selectedInvoice._id, { via: 'email' });
      pushToast({ variant: 'success', title: 'Facture', message: 'Relance envoyee.' });
    } catch (err) {
      const message = err.response?.data?.message || err.message || 'Relance impossible.';
      pushToast({ variant: 'danger', title: 'Facture', message });
    } finally {
      setRemindLoading(false);
    }
  };

  const handleStatusUpdate = async (nextStatus) => {
    if (!selectedInvoice || !nextStatus || nextStatus === selectedInvoice.status) return;
    setStatusLoading(true);
    try {
      await setStatus(selectedInvoice._id, { status: nextStatus });
      pushToast({ variant: 'success', title: 'Facture', message: 'Statut mis a jour.' });
      const updated = await getInvoice(selectedInvoice._id);
      setSelectedInvoice(updated);
      await refresh();
    } catch (err) {
      const message = err.response?.data?.message || err.message || 'Mise a jour impossible.';
      pushToast({ variant: 'danger', title: 'Facture', message });
    } finally {
      setStatusLoading(false);
    }
  };

  const handleExport = () => {
    pushToast({ variant: 'info', title: 'Export', message: 'Export PDF bientot disponible.' });
  };

  return (
    <>
      <div className="page-header">
        <h2 className="mb-0">Factures</h2>
        <small>Suivi des factures, paiements et relances</small>
      </div>

      <Card className="table-card">
        <Card.Body className="d-flex flex-column gap-3">
          <div className="d-flex flex-column flex-lg-row gap-3 justify-content-between">
            <SearchBar placeholder="Rechercher une facture" onSearch={setQuery} />
            <div className="page-actions">
              <Form.Select value={statusFilter} onChange={handleStatusChange} style={{ minWidth: 180 }}>
                <option value="">Tous statuts</option>
                <option value="draft">Brouillon</option>
                <option value="sent">Envoyee</option>
                <option value="paid">Payee</option>
                <option value="overdue">En retard</option>
              </Form.Select>
              <Button variant="primary" onClick={openCreate}>
                Nouvelle facture
              </Button>
              <Button variant="outline-secondary" onClick={refresh}>
                Actualiser
              </Button>
            </div>
          </div>

          <DataTable
            columns={columns}
            data={items}
            loading={loading}
            emptyLabel="Aucune facture"
            keyField="_id"
            renderActions={(row) => (
              <div className="d-flex gap-2 justify-content-end">
                <Button size="sm" variant="outline-primary" onClick={() => openDetails(row._id)}>
                  Voir
                </Button>
              </div>
            )}
          />
        </Card.Body>
        <Card.Footer className="bg-white d-flex justify-content-between align-items-center">
          <small className="text-muted">
            Page {page} / {pages} - {total} factures
          </small>
          <Pagination page={page} pages={pages} onChange={setPage} />
        </Card.Footer>
      </Card>

      <InvoiceCreateModal
        show={createOpen}
        onHide={closeCreate}
        onSubmit={handleCreate}
        products={products}
        loadingProducts={loadingProducts}
        loading={savingInvoice}
      />

      <InvoiceDetailsModal
        show={detailsOpen}
        onHide={closeDetails}
        invoice={selectedInvoice}
        onPay={() => setPaymentOpen(true)}
        onRemind={handleReminder}
        onStatusChange={handleStatusUpdate}
        onExport={handleExport}
        statusLoading={statusLoading || detailsLoading}
        remindLoading={remindLoading}
        paymentLoading={paymentLoading}
      />

      <InvoicePaymentModal
        show={paymentOpen}
        onHide={closePayment}
        onSubmit={handlePayment}
        loading={paymentLoading}
        remaining={outstandingAmount}
      />
    </>
  );
}
