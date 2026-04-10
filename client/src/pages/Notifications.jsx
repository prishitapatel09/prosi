import { useState, useEffect } from 'react';
import {
  ListGroup,
  ListGroupItem,
  Badge,
  Button,
  Spinner,
  Alert,
  Card,
  CardBody,
  CardTitle,
} from 'reactstrap';
import api from '../api';

const typeColors = {
  cart_recovery: 'warning',
  flash_sale: 'danger',
  order_update: 'info',
  low_stock: 'dark',
  promotional: 'success',
  system: 'secondary',
};

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchNotifications = async () => {
    try {
      const [notRes, countRes] = await Promise.all([
        api.get('/notifications'),
        api.get('/notifications/unread-count'),
      ]);
      setNotifications(
        notRes.data.data?.notifications || notRes.data.data || []
      );
      setUnreadCount(countRes.data.data?.count ?? 0);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load notifications');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const markRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      fetchNotifications();
    } catch {
      // ignore
    }
  };

  const markAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      fetchNotifications();
    } catch {
      // ignore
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
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2>
          Notifications{' '}
          {unreadCount > 0 && <Badge color="danger">{unreadCount} unread</Badge>}
        </h2>
        {unreadCount > 0 && (
          <Button color="outline-primary" size="sm" onClick={markAllRead}>
            Mark All Read
          </Button>
        )}
      </div>

      {error && <Alert color="danger">{error}</Alert>}

      {notifications.length === 0 ? (
        <Alert color="secondary">No notifications.</Alert>
      ) : (
        <Card className="shadow-sm">
          <ListGroup flush>
            {notifications.map((n) => (
              <ListGroupItem
                key={n._id}
                className={`d-flex justify-content-between align-items-start ${
                  !n.readAt ? 'bg-light border-start border-primary border-3' : ''
                }`}
              >
                <div>
                  <div className="d-flex align-items-center gap-2 mb-1">
                    <Badge color={typeColors[n.type] || 'secondary'} pill>
                      {n.type?.replace(/_/g, ' ')}
                    </Badge>
                    <strong>{n.title}</strong>
                  </div>
                  <p className="mb-1 text-muted">{n.body}</p>
                  <small className="text-muted">
                    {new Date(n.createdAt).toLocaleString()}
                  </small>
                </div>
                {!n.readAt && (
                  <Button
                    color="outline-success"
                    size="sm"
                    onClick={() => markRead(n._id)}
                  >
                    Read
                  </Button>
                )}
              </ListGroupItem>
            ))}
          </ListGroup>
        </Card>
      )}
    </>
  );
}
