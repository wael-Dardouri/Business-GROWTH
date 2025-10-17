import React, { useMemo, useState } from 'react';
import { Badge, Button, Card } from 'react-bootstrap';
import DataTable from '../components/ui/DataTable';
import Pagination from '../components/ui/Pagination';
import SearchBar from '../components/ui/SearchBar';
import useList from '../hooks/useList';
import { listClients, createClient, updateClient, deleteClient } from '../services/clients';
import ClientModal from '../components/clients/ClientModal';
import { useToasts } from '../components/ui/ToastContext';
import ConfirmDialog from '../components/ui/ConfirmDialog';

export default function Clients() {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState(null);
  const [saving, setSaving] = useState(false);
  const { pushToast } = useToasts();
  const [confirmClient, setConfirmClient] = useState(null);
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
  } = useList(listClients);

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
    setEditingClient(null);
    setModalOpen(true);
  };

  const openEditModal = (client) => {
    setEditingClient(client);
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
  };

  const handleSubmit = async (payload) => {
    setSaving(true);
    try {
      if (editingClient) {
        await updateClient(editingClient._id, payload);
        pushToast({ variant: 'success', title: 'Client', message: 'Client mis a jour.' });
      } else {
        await createClient(payload);
        pushToast({ variant: 'success', title: 'Client', message: 'Client cree.' });
      }
      setModalOpen(false);
      await refresh();
    } catch (err) {
      pushToast({ variant: 'danger', title: 'Client', message: err.message || 'Echec enregistrement.' });
      throw err;
    } finally {
      setSaving(false);
    }
  };

  const requestDelete = (client) => {
    setConfirmClient(client);
  };

  const handleDelete = async () => {
    if (!confirmClient) return;
    setDeletingId(confirmClient._id);
    try {
      await deleteClient(confirmClient._id);
      pushToast({ variant: 'success', title: 'Client', message: 'Client supprime.' });
      setConfirmClient(null);
      await refresh();
    } catch (err) {
      pushToast({ variant: 'danger', title: 'Client', message: err.message || 'Suppression impossible.' });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <>
      <div className="page-header">
        <h2 className="mb-0">Clients</h2>
        <small>Gestion du portefeuille clients et coordonnees</small>
      </div>

      <Card className="table-card">
        <Card.Body className="d-flex flex-column gap-3">
          <div className="d-flex flex-column flex-md-row justify-content-between gap-3">
            <SearchBar placeholder="Rechercher un client" onSearch={setQuery} />
            <div className="page-actions">
              <Button variant="primary" onClick={openCreateModal}>
                Nouveau client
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
            emptyLabel="Aucun client"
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
            Page {page} / {pages} - {total} clients
          </small>
          <Pagination page={page} pages={pages} onChange={setPage} />
        </Card.Footer>
      </Card>

      <ClientModal
        show={modalOpen}
        onHide={closeModal}
        onSubmit={handleSubmit}
        initialClient={editingClient}
        loading={saving}
      />
      <ConfirmDialog
        show={Boolean(confirmClient)}
        title="Supprimer le client"
        message={confirmClient ? `Confirmer la suppression du client "${confirmClient.name}" ?` : ''}
        onCancel={() => {
          if (!deletingId) setConfirmClient(null);
        }}
        onConfirm={handleDelete}
        loading={Boolean(deletingId)}
      />
    </>
  );
}
