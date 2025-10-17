import React from 'react';
import { Container, Nav, Navbar, Button, Badge } from 'react-bootstrap';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="page-shell">
      <aside className="sidebar px-3 py-4" style={{ width: 260 }}>
        <NavLink className="sidebar-brand text-decoration-none d-block mb-4" to="/dashboard">
          <span className="brand-monogram">BG</span>
          <div className="brand-copy">
            <span className="brand-title">Business GROWTH</span>
            <small className="brand-tag">Smart business cockpit</small>
          </div>
        </NavLink>
        <Nav className="flex-column gap-2">
          <NavLink className="nav-link" to="/dashboard">
            Dashboard
          </NavLink>
          <NavLink className="nav-link" to="/products">
            Produits
          </NavLink>
          <NavLink className="nav-link" to="/clients">
            Clients
          </NavLink>
          <NavLink className="nav-link" to="/suppliers">
            Fournisseurs
          </NavLink>
          <NavLink className="nav-link" to="/invoices">
            Factures
          </NavLink>
        </Nav>
      </aside>

      <div className="flex-grow-1 d-flex flex-column">
        <Navbar className="topbar py-3">
          <Container fluid>
            <div className="welcome-copy">
              <span className="welcome-text">
                Bienvenue{user ? `, ${user.name}` : ''}
              </span>
              <span className="welcome-subtitle">Pilotage de la croissance commerciale</span>
            </div>
            <div className="d-flex align-items-center gap-3 ms-auto topbar-actions">
              {user && (
                <Badge className="badge-soft">{user.role?.toUpperCase()}</Badge>
              )}
              <Button size="sm" className="btn-ghost-light" onClick={handleLogout}>
                Se deconnecter
              </Button>
            </div>
          </Container>
        </Navbar>

        <Container fluid className="flex-grow-1 page-section">
          <Outlet />
        </Container>
      </div>
    </div>
  );
}

