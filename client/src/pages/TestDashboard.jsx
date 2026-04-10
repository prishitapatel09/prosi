import { useState, useEffect, useCallback } from 'react';
import {
  Row,
  Col,
  Card,
  CardBody,
  CardTitle,
  Badge,
  Spinner,
  Alert,
  Table,
} from 'reactstrap';
import api from '../api';

export default function TestDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchStats = useCallback(async () => {
    try {
      const res = await api.get('/admin/test/stats');
      setStats(res.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load stats');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
    const interval = setInterval(fetchStats, 5000);
    return () => clearInterval(interval);
  }, [fetchStats]);

  if (loading)
    return (
      <div className="text-center py-5">
        <Spinner color="primary" />
      </div>
    );

  if (error) return <Alert color="danger">{error}</Alert>;
  if (!stats) return null;

  return (
    <>
      <h2 className="mb-4">System Dashboard</h2>
      <p className="text-muted mb-4">Auto-refreshes every 5 seconds</p>

      <Row className="g-3 mb-4">
        <Col md={3}>
          <Card className="shadow-sm border-primary">
            <CardBody className="text-center">
              <CardTitle tag="h6" className="text-muted">Users</CardTitle>
              <h2 className="text-primary">{stats.users}</h2>
            </CardBody>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="shadow-sm border-info">
            <CardBody className="text-center">
              <CardTitle tag="h6" className="text-muted">Notifications</CardTitle>
              <h2 className="text-info">{stats.notifications?.total || 0}</h2>
              <small>
                <Badge color="danger" className="me-1">{stats.notifications?.unread || 0} unread</Badge>
              </small>
            </CardBody>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="shadow-sm border-warning">
            <CardBody className="text-center">
              <CardTitle tag="h6" className="text-muted">Carts</CardTitle>
              <h2 className="text-warning">{stats.carts?.total || 0}</h2>
              <small>
                <Badge color="success" className="me-1">{stats.carts?.active || 0} active</Badge>
                <Badge color="danger">{stats.carts?.abandoned || 0} abandoned</Badge>
              </small>
            </CardBody>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="shadow-sm border-danger">
            <CardBody className="text-center">
              <CardTitle tag="h6" className="text-muted">Low Stock</CardTitle>
              <h2 className="text-danger">{stats.inventory?.lowStock || 0}</h2>
              <small>{stats.inventory?.totalProducts || 0} total products</small>
            </CardBody>
          </Card>
        </Col>
      </Row>

      <Row className="g-3 mb-4">
        <Col md={6}>
          <Card className="shadow-sm">
            <CardBody>
              <CardTitle tag="h5">Push Status Breakdown</CardTitle>
              <div className="d-flex gap-3 flex-wrap">
                <div>
                  <Badge color="secondary">Pending</Badge>{' '}
                  <strong>{stats.notifications?.pushStatus?.pending || 0}</strong>
                </div>
                <div>
                  <Badge color="success">Sent</Badge>{' '}
                  <strong>{stats.notifications?.pushStatus?.sent || 0}</strong>
                </div>
                <div>
                  <Badge color="danger">Failed</Badge>{' '}
                  <strong>{stats.notifications?.pushStatus?.failed || 0}</strong>
                </div>
                <div>
                  <Badge color="warning">Skipped</Badge>{' '}
                  <strong>{stats.notifications?.pushStatus?.skipped || 0}</strong>
                </div>
              </div>
            </CardBody>
          </Card>
        </Col>
        <Col md={6}>
          <Card className="shadow-sm">
            <CardBody>
              <CardTitle tag="h5">Inventory Logs</CardTitle>
              <h3>{stats.inventory?.totalLogs || 0}</h3>
              <small className="text-muted">Total inventory change records</small>
            </CardBody>
          </Card>
        </Col>
      </Row>

      <Row className="g-3">
        <Col md={6}>
          <Card className="shadow-sm">
            <CardBody>
              <CardTitle tag="h5">Recent Notifications</CardTitle>
              {stats.recentNotifications?.length === 0 ? (
                <p className="text-muted">No notifications yet — trigger a cron job or send one!</p>
              ) : (
                <Table size="sm" responsive>
                  <thead>
                    <tr>
                      <th>Type</th>
                      <th>Title</th>
                      <th>User</th>
                      <th>Push</th>
                      <th>Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.recentNotifications?.map((n) => (
                      <tr key={n._id}>
                        <td>
                          <Badge
                            color={
                              { cart_recovery: 'warning', flash_sale: 'danger', order_update: 'info', low_stock: 'dark', promotional: 'success', system: 'secondary' }[n.type] || 'secondary'
                            }
                            pill
                            className="small"
                          >
                            {n.type?.replace(/_/g, ' ')}
                          </Badge>
                        </td>
                        <td className="small">{n.title}</td>
                        <td className="small">{n.user?.name || '—'}</td>
                        <td>
                          <Badge
                            color={
                              { pending: 'secondary', sent: 'success', failed: 'danger', skipped: 'warning' }[n.pushStatus] || 'light'
                            }
                            pill
                          >
                            {n.pushStatus}
                          </Badge>
                        </td>
                        <td className="small text-nowrap">
                          {new Date(n.createdAt).toLocaleTimeString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </CardBody>
          </Card>
        </Col>
        <Col md={6}>
          <Card className="shadow-sm">
            <CardBody>
              <CardTitle tag="h5">Recent Inventory Logs</CardTitle>
              {stats.recentLogs?.length === 0 ? (
                <p className="text-muted">No inventory changes yet.</p>
              ) : (
                <Table size="sm" responsive>
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Action</th>
                      <th>Change</th>
                      <th>Qty</th>
                      <th>Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.recentLogs?.map((l) => (
                      <tr key={l._id}>
                        <td className="small">{l.product?.name || '—'}</td>
                        <td>
                          <Badge
                            color={
                              { restock: 'success', sale: 'primary', reserve: 'warning', release: 'info', adjustment: 'secondary' }[l.action] || 'light'
                            }
                            pill
                          >
                            {l.action}
                          </Badge>
                        </td>
                        <td className={l.quantityChange >= 0 ? 'text-success' : 'text-danger'}>
                          {l.quantityChange >= 0 ? '+' : ''}{l.quantityChange}
                        </td>
                        <td>{l.previousQty} → {l.newQty}</td>
                        <td className="small text-nowrap">
                          {new Date(l.createdAt).toLocaleTimeString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </CardBody>
          </Card>
        </Col>
      </Row>
    </>
  );
}
