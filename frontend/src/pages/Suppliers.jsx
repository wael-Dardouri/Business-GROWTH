import React, { useMemo, useState } from 'react';
import { Badge, Button, Card } from 'react-bootstrap';
import DataTable from '../components/ui/DataTable';
import Pagination from '../components/ui/Pagination';
import SearchBar from '../components/ui/SearchBar';
import useList from '../hooks/useList';
import { listSuppliers, createSupplier, updateSupplier, deleteSupplier } from '../services/suppliers';
import SupplierModal from '../components/suppliers/SupplierModal';
import { useToasts } from '../components/ui/ToastContext';
import ConfirmDialog from '../components/ui/ConfirmDialog';

export default function Suppliers() {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState(null);
  const [saving, setSaving] = useState(false);
  const { pushToast } = useToasts();
  const [confirmSupplier, setConfirmSupplier] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const {
    items,
    loading,
    page,
    pages,
    total,
    setPage,
    setQuery,
    refresh,
  } = useList(listSuppliers);

  const columns = useMemo(
    () => [
      { title: 'Nom', key: 'name' },
      { title: 'Email', key: 'email' },
      { title: 'Telephone', key: 'phone' },
      { title: 'Matricule fiscal', key: 'taxId' },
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
    setEditingSupplier(null);
    setModalOpen(true);
  };

  const openEditModal = (supplier) => {
    setEditingSupplier(supplier);
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
  };

  const handleSubmit = async (payload) => {
    setSaving(true);
    try {
      if (editingSupplier) {
        await updateSupplier(editingSupplier._id, payload);
        pushToast({ variant: 'success', title: 'Fournisseur', message: 'Fournisseur mis a jour.' });
      } else {
        await createSupplier(payload);
        pushToast({ variant: 'success', title: 'Fournisseur', message: 'Fournisseur cree.' });
      }
      setModalOpen(false);
      await refresh();
    } catch (err) {
      pushToast({ variant: 'danger', title: 'Fournisseur', message: err.message || 'Echec enregistrement.' });
      throw err;
    } finally {
      setSaving(false);
    }
  };

  const requestDelete = (supplier) => {
    setConfirmSupplier(supplier);
  };

  const handleDelete = async () => {
    if (!confirmSupplier) return;
    setDeletingId(confirmSupplier._id);
    try {
      await deleteSupplier(confirmSupplier._id);
      pushToast({ variant: 'success', title: 'Fournisseur', message: 'Fournisseur supprime.' });
      setConfirmSupplier(null);
      await refresh();
    } catch (err) {
      pushToast({ variant: 'danger', title: 'Fournisseur', message: err.message || 'Suppression impossible.' });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <>
      <div className="page-header">
        <h2 className="mb-0">Fournisseurs</h2>
        <small>Gestion des partenaires et coordinations achats</small>
      </div>

      <Card className="table-card">
        <Card.Body className="d-flex flex-column gap-3">
          <div className="d-flex flex-column flex-md-row justify-content-between gap-3">
            <SearchBar placeholder="Rechercher un fournisseur" onSearch={setQuery} />
            <div className="page-actions">
              <Button variant="primary" onClick={openCreateModal}>
                Nouveau fournisseur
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
            emptyLabel="Aucun fournisseur"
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
            Page {page} / {pages} - {total} fournisseurs
          </small>
          <Pagination page={page} pages={pages} onChange={setPage} />
        </Card.Footer>
      </Card>

      <SupplierModal
        show={modalOpen}
        onHide={closeModal}
        onSubmit={handleSubmit}
        initialSupplier={editingSupplier}
        loading={saving}
      />
      <ConfirmDialog
        show={Boolean(confirmSupplier)}
        title="Supprimer le fournisseur"
        message={confirmSupplier ? `Confirmer la suppression du fournisseur "${confirmSupplier.name}" ?` : ''}
        onCancel={() => {
          if (!deletingId) setConfirmSupplier(null);
        }}
        onConfirm={handleDelete}
        loading={Boolean(deletingId)}
      />
    </>
  );
}
