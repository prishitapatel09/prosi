import { useState, useEffect } from 'react';
import {
  Table,
  Badge,
  Button,
  Spinner,
  Alert,
  Card,
  Modal,
  ModalHeader,
  ModalBody,
} from 'reactstrap';
import api from '../api';
import { useAuth } from '../AuthContext';

const statusColors = {
  pending: 'warning',
  confirmed: 'info',
  shipped: 'primary',
  delivered: 'success',
  cancelled: 'danger',
};

export default function Orders() {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [feedback, setFeedback] = useState('');

  const fetchOrders = async () => {
    try {
      const res = await api.get('/orders');
      setOrders(res.data.data?.orders || res.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const cancelOrder = async (id) => {
    try {
      await api.post(`/orders/${id}/cancel`);
      setFeedback('Order cancelled');
      fetchOrders();
      setSelected(null);
      setTimeout(() => setFeedback(''), 3000);
    } catch (err) {
      setFeedback(err.response?.data?.message || 'Failed to cancel');
    }
  };

  const updateStatus = async (id, status) => {
    try {
      await api.patch(`/orders/${id}/status`, { status });
      setFeedback(`Status updated to ${status}`);
      fetchOrders();
      setSelected(null);
      setTimeout(() => setFeedback(''), 3000);
    } catch (err) {
      setFeedback(err.response?.data?.message || 'Failed to update');
    }
  };

  if (loading)
    return (
      <div className="text-center py-5">
        <Spinner color="primary" />
      </div>
    );

  return (
    <>
      <h2 className="mb-4">My Orders</h2>
      {error && <Alert color="danger">{error}</Alert>}
      {feedback && <Alert color="info">{feedback}</Alert>}

      {orders.length === 0 ? (
        <Alert color="secondary">No orders yet.</Alert>
      ) : (
        <Card className="shadow-sm">
          <Table responsive className="mb-0">
            <thead className="table-dark">
              <tr>
                <th>Order #</th>
                <th>Items</th>
                <th>Total</th>
                <th>Status</th>
                <th>Date</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o._id}>
                  <td className="font-monospace small">{o.orderNumber}</td>
                  <td>{o.items?.length || 0}</td>
                  <td className="fw-bold">${o.total?.toFixed(2)}</td>
                  <td>
                    <Badge color={statusColors[o.status] || 'secondary'}>
                      {o.status}
                    </Badge>
                  </td>
                  <td>{new Date(o.createdAt).toLocaleDateString()}</td>
                  <td>
                    <Button
                      size="sm"
                      color="outline-primary"
                      onClick={() => setSelected(o)}
                    >
                      View
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>
      )}

      <Modal isOpen={!!selected} toggle={() => setSelected(null)} size="lg">
        {selected && (
          <>
            <ModalHeader toggle={() => setSelected(null)}>
              Order {selected.orderNumber}
            </ModalHeader>
            <ModalBody>
              <p>
                <strong>Status:</strong>{' '}
                <Badge color={statusColors[selected.status]}>
                  {selected.status}
                </Badge>
              </p>
              <p>
                <strong>Shipping:</strong>{' '}
                {selected.shippingAddress
                  ? `${selected.shippingAddress.street}, ${selected.shippingAddress.city}, ${selected.shippingAddress.state} ${selected.shippingAddress.zipCode}`
                  : 'N/A'}
              </p>
              <Table size="sm" bordered>
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Qty</th>
                    <th>Price</th>
                  </tr>
                </thead>
                <tbody>
                  {selected.items?.map((item, i) => (
                    <tr key={i}>
                      <td>{item.name}</td>
                      <td>{item.quantity}</td>
                      <td>${item.price?.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
              <p className="fs-5 fw-bold">Total: ${selected.total?.toFixed(2)}</p>

              <div className="d-flex gap-2">
                {selected.status === 'pending' && (
                  <Button
                    color="danger"
                    size="sm"
                    onClick={() => cancelOrder(selected._id)}
                  >
                    Cancel Order
                  </Button>
                )}
                {user?.role === 'admin' && (
                  <>
                    {['confirmed', 'shipped', 'delivered'].map((s) => (
                      <Button
                        key={s}
                        color={statusColors[s]}
                        size="sm"
                        outline
                        onClick={() => updateStatus(selected._id, s)}
                        disabled={selected.status === s}
                      >
                        Mark {s}
                      </Button>
                    ))}
                  </>
                )}
              </div>

              {selected.statusHistory?.length > 0 && (
                <>
                  <h6 className="mt-3">Status History</h6>
                  <ul className="small">
                    {selected.statusHistory.map((h, i) => (
                      <li key={i}>
                        <Badge color={statusColors[h.status]} className="me-1">
                          {h.status}
                        </Badge>
                        {new Date(h.changedAt).toLocaleString()}
                        {h.note && ` — ${h.note}`}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </ModalBody>
          </>
        )}
      </Modal>
    </>
  );
}
