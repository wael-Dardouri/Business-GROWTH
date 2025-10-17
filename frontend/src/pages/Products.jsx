import React, { useMemo, useState } from 'react';
import { Badge, Button, Card } from 'react-bootstrap';
import DataTable from '../components/ui/DataTable';
import Pagination from '../components/ui/Pagination';
import SearchBar from '../components/ui/SearchBar';
import useList from '../hooks/useList';
import { listProducts, createProduct, updateProduct, deleteProduct } from '../services/products';
import ProductModal from '../components/products/ProductModal';
import { useToasts } from '../components/ui/ToastContext';
import ConfirmDialog from '../components/ui/ConfirmDialog';

export default function Products() {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [confirmProduct, setConfirmProduct] = useState(null);
  const { pushToast } = useToasts();

  const {
    items,
    loading,
    page,
    pages,
    total,
    setPage,
    setQuery,
    refresh,
  } = useList(listProducts);

  const columns = useMemo(
    () => [
      { title: 'Nom', key: 'name' },
      { title: 'SKU', key: 'sku' },
      {
        title: 'Prix vente',
        key: 'salePrice',
        render: (row) => `${Number(row.salePrice || 0).toFixed(2)} TND`,
      },
      {
        title: 'Stock',
        key: 'stock',
        render: (row) => (
          <Badge bg={row.stock > 0 ? 'success' : 'secondary'}>{row.stock ?? 0}</Badge>
        ),
      },
      {
        title: 'Statut',
        key: 'isActive',
        render: (row) => (
          <Badge bg={row.isActive ? 'primary' : 'secondary'}>
            {row.isActive ? 'Actif' : 'Inactif'}
          </Badge>
        ),
      },
    ],
    []
  );

  const openCreateModal = () => {
    setEditingProduct(null);
    setModalOpen(true);
  };

  const openEditModal = (product) => {
    setEditingProduct(product);
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
  };

  const handleSubmit = async (payload) => {
    setSaving(true);
    try {
      if (editingProduct) {
        await updateProduct(editingProduct._id, payload);
        pushToast({ variant: 'success', title: 'Produit', message: 'Produit mis a jour.' });
      } else {
        await createProduct(payload);
        pushToast({ variant: 'success', title: 'Produit', message: 'Produit cree.' });
      }
      setModalOpen(false);
      await refresh();
    } catch (err) {
      pushToast({ variant: 'danger', title: 'Produit', message: err.message || 'Echec enregistrement.' });
      throw err;
    } finally {
      setSaving(false);
    }
  };

  const requestDelete = (product) => {
    setConfirmProduct(product);
  };

  const handleDelete = async () => {
    if (!confirmProduct) return;
    setDeletingId(confirmProduct._id);
    try {
      await deleteProduct(confirmProduct._id);
      pushToast({ variant: 'success', title: 'Produit', message: 'Produit supprime.' });
      setConfirmProduct(null);
      await refresh();
    } catch (err) {
      pushToast({ variant: 'danger', title: 'Produit', message: err.message || 'Suppression impossible.' });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <>
      <div className="page-header">
        <h2 className="mb-0">Produits</h2>
        <small>Catalogue des articles et gestion des stocks</small>
      </div>

      <Card className="table-card">
        <Card.Body className="d-flex flex-column gap-3">
          <div className="d-flex flex-column flex-md-row justify-content-between gap-3">
            <SearchBar placeholder="Rechercher un produit" onSearch={setQuery} />
            <div className="page-actions">
              <Button variant="primary" onClick={openCreateModal}>
                Nouveau produit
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
            emptyLabel="Aucun produit"
            keyField="_id"
            renderActions={(row) => (
              <div className="d-flex gap-2 justify-content-end">
                <Button size="sm" variant="outline-primary" onClick={() => openEditModal(row)}>
                  Modifier
                </Button>
                <Button
                  size="sm"
                  variant="outline-danger"
                  onClick={() => requestDelete(row)}
                  disabled={deletingId === row._id}
                >
                  {deletingId === row._id ? 'Suppression...' : 'Supprimer'}
                </Button>
              </div>
            )}
          />
        </Card.Body>
        <Card.Footer className="bg-white d-flex justify-content-between align-items-center">
          <small className="text-muted">
            Page {page} / {pages} - {total} produits
          </small>
          <Pagination page={page} pages={pages} onChange={setPage} />
        </Card.Footer>
      </Card>

      <ProductModal
        show={modalOpen}
        onHide={closeModal}
        onSubmit={handleSubmit}
        initialProduct={editingProduct}
        loading={saving}
      />
      <ConfirmDialog
        show={Boolean(confirmProduct)}
        title="Supprimer le produit"
        message={confirmProduct ? `Confirmer la suppression du produit "${confirmProduct.name}" ?` : ''}
        onCancel={() => {
          if (!deletingId) setConfirmProduct(null);
        }}
        onConfirm={handleDelete}
        loading={Boolean(deletingId)}
      />
    </>
  );
}

