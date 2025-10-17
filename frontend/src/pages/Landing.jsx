import React from 'react';
import { Container, Button } from 'react-bootstrap';
import { Link } from 'react-router-dom';

export default function Landing() {
  return (
    <>
      <header className="hero py-5" role="banner" aria-label="Business GROWTH - Gestion commerciale pour PME">
        <Container className="py-5">
          <div className="row align-items-center g-4">
            <div className="col-lg-7">
              <h1 className="display-5 fw-bold mb-3">
                Pilotez votre <span className="text-primary">croissance</span> commerciale
              </h1>
              <p className="lead opacity-75">
                <strong>Business GROWTH</strong> est une application MERN moderne pour les PME tunisiennes : facturation,
                gestion des stocks, suivi clients/fournisseurs et rapports en temps reel.
              </p>
              <nav className="d-flex gap-2 mt-3" aria-label="Appels a l action">
                <Button as={Link} to="/register" size="lg" variant="primary">
                  Creer un compte
                </Button>
                <Button as={Link} to="/login" size="lg" variant="outline-light">
                  Se connecter
                </Button>
              </nav>
              <ul className="mt-4 text-white-50">
                <li>Factures PDF, envoi email et relances automatisees</li>
                <li>Suivi de stock en temps reel, marges et TVA</li>
                <li>Rapports (CA, marge, mensuel, par produit) et previsions</li>
              </ul>
            </div>
            <div className="col-lg-5">
              <div className="hero-illustration p-4 rounded-4 shadow m-0">
                <div className="hero-illustration__pane rounded-3" aria-hidden="true" />
                <div className="small text-muted mt-2 text-center">Dashboard analytique - CA et tendances mensuelles</div>
              </div>
            </div>
          </div>
        </Container>
      </header>

      <main>
        <section className="py-5" aria-labelledby="features-title">
          <Container>
            <h2 id="features-title" className="fw-bold mb-4">
              Fonctionnalites cles
            </h2>
            <div className="row g-4">
              {[
                { title: 'Facturation & devis', description: 'Creez factures, avoirs et BL avec export PDF et envoi email.' },
                { title: 'Stock & produits', description: 'Suivi des entrees/sorties, categories, TVA, marges et alertes.' },
                { title: 'Clients & fournisseurs', description: 'Annuaire complet, historique et coordonnees partagees.' },
                { title: 'Paiements & relances', description: 'Suivi des reglements et relances email ou SMS en un clic.' },
                { title: 'Rapports & indicateurs', description: 'CA mensuel, marge par produit, KPIs et tendances.' },
                { title: 'Securite & roles', description: 'JWT, controle d acces (Admin/Comptable/Commercial) et validations.' },
              ].map((feature) => (
                <div className="col-md-6 col-lg-4" key={feature.title}>
                  <article className="card card-kpi p-4 h-100">
                    <h3 className="h5 mb-2">{feature.title}</h3>
                    <p className="text-muted mb-0">{feature.description}</p>
                  </article>
                </div>
              ))}
            </div>
          </Container>
        </section>

        <section className="py-5 bg-white border-top" aria-label="Appel a l action creation de compte">
          <Container className="text-center">
            <h2 className="fw-bold">Passez a l action</h2>
            <p className="text-muted">Creez votre compte en 1 minute et commencez a facturer des maintenant.</p>
            <Button as={Link} to="/register" size="lg" variant="primary">
              Demarrer gratuitement
            </Button>
            <p className="small text-muted mt-2">
              Besoin d aide ? <a href="mailto:contact@business-growth.tn">contact@business-growth.tn</a>
            </p>
          </Container>
        </section>
      </main>

      <footer className="py-4 text-center text-muted small">
        &copy; {new Date().getFullYear()} Business GROWTH - MERN pour PME tunisiennes
      </footer>
    </>
  );
}
