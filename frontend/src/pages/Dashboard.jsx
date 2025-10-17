import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Badge, Card, Col, ListGroup, Row, Spinner, Table } from 'react-bootstrap';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
  Tooltip,
  XAxis,
  YAxis,
  BarChart,
  Bar,
  Legend,
} from 'recharts';
import { getSalesSummary, getSalesMonthly, getSalesByProduct } from '../services/reports';
import { useToasts } from '../components/ui/ToastContext';

export default function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [summary, setSummary] = useState(null);
  const [monthly, setMonthly] = useState([]);
  const [byProduct, setByProduct] = useState([]);
  const { pushToast } = useToasts();

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const [summaryData, monthlyData, productData] = await Promise.all([
          getSalesSummary(),
          getSalesMonthly(),
          getSalesByProduct(),
        ]);
        if (!mounted) return;
        setSummary(summaryData);
        setMonthly(monthlyData);
        setByProduct(productData.slice(0, 6));
      } catch (err) {
        if (!mounted) return;
        const msg = err.message || 'Impossible de charger les rapports';
        setError(msg);
        pushToast({ variant: 'danger', title: 'Dashboard', message: msg });
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [pushToast]);

  const monthlyChartData = useMemo(
    () =>
      (monthly || []).map((item) => ({
        month: `${item.month.toString().padStart(2, '0')}/${item.year}`,
        total: Number(item.total || 0),
        subtotal: Number(item.subtotal || 0),
        tax: Number(item.totalTax || 0),
      })),
    [monthly]
  );

  const monthlyTable = useMemo(
    () =>
      (monthly || []).map((item) => ({
        id: `${item.year}-${item.month}`,
        label: `${item.month.toString().padStart(2, '0')}/${item.year}`,
        total: Number(item.total || 0).toFixed(2),
        subtotal: Number(item.subtotal || 0).toFixed(2),
        totalTax: Number(item.totalTax || 0).toFixed(2),
        count: item.count || 0,
      })),
    [monthly]
  );

  const productChartData = useMemo(
    () =>
      (byProduct || []).map((item) => ({
        name: item.name || 'Produit',
        revenue: Number(item.revenue || 0),
        margin: Number(item.margin || 0),
      })),
    [byProduct]
  );

  const tiles = useMemo(() => {
    if (!summary) return [];
    return [
      {
        label: 'CA TTC',
        value: `${Number(summary.total || 0).toFixed(2)} TND`,
        sub: 'Somme des factures payees et emises',
        icon: 'CA',
      },
      {
        label: 'Total HT',
        value: `${Number(summary.subtotal || 0).toFixed(2)} TND`,
        sub: 'Chiffre d affaires hors taxes',
        icon: 'HT',
      },
      {
        label: 'TVA collectee',
        value: `${Number(summary.totalTax || 0).toFixed(2)} TND`,
        sub: 'Taxes a reverser',
        icon: 'TVA',
      },
      {
        label: 'Factures en retard',
        value: `${summary.overdueCount || 0}`,
        sub: 'Relances necessaires',
        icon: 'RET',
      },
      {
        label: 'Paiements encaisses',
        value: `${Number(summary.paid || 0).toFixed(2)} TND`,
        sub: 'Total versements clients',
        icon: 'PAY',
      },
      {
        label: 'Periode analyse',
        value: `${new Date(summary.period.from).toLocaleDateString()} - ${new Date(
          summary.period.to
        ).toLocaleDateString()}`,
        sub: 'Periode des agregats',
        icon: 'PER',
      },
    ];
  }, [summary]);

  return (
    <div className="d-flex flex-column gap-4">
      <div className="page-header">
        <h2 className="mb-0">Tableau de bord</h2>
        <small>Vue synthetique des indicateurs de facturation</small>
      </div>

      {loading ? (
        <div className="d-flex justify-content-center py-5">
          <Spinner animation="border" />
        </div>
      ) : null}

      {!loading && error ? <Alert variant="danger">{error}</Alert> : null}

      {!loading && !error && summary ? (
        <>
          <Row className="g-3">
            {tiles.map((tile) => (
              <Col key={tile.label} lg={4} md={6}>
                <Card className="card-kpi h-100">
                  <Card.Body className="d-flex flex-column gap-2">
                    <div className="d-flex align-items-center gap-3">
                      <div className="icon-circle">{tile.icon}</div>
                      <div>
                        <span className="text-muted text-uppercase small fw-semibold">
                          {tile.label}
                        </span>
                        <h4 className="mb-1 mt-1">{tile.value}</h4>
                        <small className="text-muted">{tile.sub}</small>
                      </div>
                    </div>
                  </Card.Body>
                </Card>
              </Col>
            ))}
          </Row>

          <Row className="g-4">
            <Col xl={8}>
              <div className="chart-card h-100">
                <h5>Evolution mensuelle</h5>
                <small className="text-muted">Total TTC vs HT et TVA</small>
                <div style={{ height: 300 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={monthlyChartData} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#0d6efd" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#0d6efd" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(15,23,42,0.08)" />
                      <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                      <YAxis tick={{ fontSize: 12 }} width={70} />
                      <Tooltip formatter={(value) => `${Number(value).toFixed(2)} TND`} />
                      <Legend verticalAlign="top" height={36} />
                      <Area type="monotone" dataKey="total" stroke="#0d6efd" fill="url(#colorTotal)" name="Total TTC" />
                      <Area type="monotone" dataKey="subtotal" stroke="#198754" fill="#19875422" name="Total HT" />
                      <Area type="monotone" dataKey="tax" stroke="#f59f00" fill="#f59f0022" name="TVA" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </Col>
            <Col xl={4}>
              <div className="chart-card h-100">
                <h5>Top produits par marge</h5>
                <small className="text-muted">Revenus et marges sur la Periode</small>
                <div style={{ height: 300 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={productChartData} layout="vertical" margin={{ top: 20, right: 20, left: 5, bottom: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(15,23,42,0.08)" />
                      <XAxis type="number" tickFormatter={(value) => `${Number(value).toFixed(0)} TND`} />
                      <YAxis dataKey="name" type="category" width={120} tick={{ fontSize: 12 }} />
                      <Tooltip formatter={(value) => `${Number(value).toFixed(2)} TND`} />
                      <Legend />
                      <Bar dataKey="revenue" name="CA" fill="#0d6efd" radius={[4, 4, 4, 4]} />
                      <Bar dataKey="margin" name="Marge" fill="#198754" radius={[4, 4, 4, 4]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </Col>
          </Row>

          <Row className="g-4">
            <Col xl={7}>
              <Card className="table-card">
                <Card.Header className="bg-white border-0 fw-semibold">Historique mensuel</Card.Header>
                <Table responsive hover className="mb-0">
                  <thead>
                    <tr>
                      <th>Mois</th>
                      <th>Total TTC</th>
                      <th>HT</th>
                      <th>TVA</th>
                      <th>Factures</th>
                    </tr>
                  </thead>
                  <tbody>
                    {monthlyTable.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="text-center text-muted">
                          Aucun historique
                        </td>
                      </tr>
                    ) : (
                      monthlyTable.map((row) => (
                        <tr key={row.id}>
                          <td>{row.label}</td>
                          <td>{row.total} TND</td>
                          <td>{row.subtotal} TND</td>
                          <td>{row.totalTax} TND</td>
                          <td>{row.count}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </Table>
              </Card>
            </Col>
            <Col xl={5}>
              <Card className="table-card h-100">
                <Card.Header className="bg-white border-0 fw-semibold">Observations rapides</Card.Header>
                <ListGroup variant="flush">
                  <ListGroup.Item className="py-3 d-flex justify-content-between align-items-center">
                    <div>
                      <h6 className="mb-1">TVA a declarer</h6>
                      <small className="text-muted">Somme des montants TVA collectes</small>
                    </div>
                    <Badge bg="warning" text="dark">
                      {Number(summary.totalTax || 0).toFixed(2)} TND
                    </Badge>
                  </ListGroup.Item>
                  <ListGroup.Item className="py-3 d-flex justify-content-between align-items-center">
                    <div>
                      <h6 className="mb-1">Paiements encaisses</h6>
                      <small className="text-muted">Total versements recus</small>
                    </div>
                    <Badge bg="success">
                      {Number(summary.paid || 0).toFixed(2)} TND
                    </Badge>
                  </ListGroup.Item>
                  <ListGroup.Item className="py-3 d-flex justify-content-between align-items-center">
                    <div>
                      <h6 className="mb-1">Factures a relancer</h6>
                      <small className="text-muted">Nombre total de retards</small>
                    </div>
                    <Badge bg="danger">{summary.overdueCount || 0}</Badge>
                  </ListGroup.Item>
                </ListGroup>
              </Card>
            </Col>
          </Row>
        </>
      ) : null}
    </div>
  );
}





