import { useState, useEffect } from 'react';
import {
  Row,
  Col,
  Card,
  CardBody,
  CardTitle,
  Button,
  Alert,
  Spinner,
  Form,
  FormGroup,
  Label,
  Input,
  Badge,
  Table,
} from 'reactstrap';
import api from '../api';
import { useAuth } from '../AuthContext';

const NOTIFICATION_TYPES = [
  'cart_recovery',
  'flash_sale',
  'order_update',
  'low_stock',
  'promotional',
  'system',
];

const CHANNELS = ['both', 'push', 'in_app'];

export default function TestNotifications() {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [feedback, setFeedback] = useState({ msg: '', color: '' });
  const [loading, setLoading] = useState('');

  const [sendForm, setSendForm] = useState({
    userId: '',
    type: 'system',
    title: 'Test Notification',
    body: 'This is a test notification from the admin panel.',
    channel: 'both',
  });

  const [broadcastForm, setBroadcastForm] = useState({
    type: 'promotional',
    title: 'Store Announcement',
    body: 'Check out our latest deals and flash sales!',
    channel: 'both',
    role: '',
  });

  const [fcmToken, setFcmToken] = useState('');
  const [allNotifications, setAllNotifications] = useState([]);

  useEffect(() => {
    api.get('/admin/test/users').then((res) => {
      const u = res.data.data || [];
      setUsers(u);
      const customer = u.find((x) => x.role === 'customer');
      if (customer) setSendForm((f) => ({ ...f, userId: customer._id }));
    });
    fetchAllNotifications();
  }, []);

  const fetchAllNotifications = async () => {
    try {
      const res = await api.get('/admin/test/stats');
      setAllNotifications(res.data.data?.recentNotifications || []);
    } catch {
      // ignore
    }
  };

  const show = (msg, color = 'success') => {
    setFeedback({ msg, color });
    setTimeout(() => setFeedback({ msg: '', color: '' }), 5000);
  };

  const handleSend = async (e) => {
    e.preventDefault();
    setLoading('send');
    try {
      await api.post('/notifications/send', sendForm);
      show('Notification sent to user!');
      fetchAllNotifications();
    } catch (err) {
      show(err.response?.data?.message || 'Send failed', 'danger');
    } finally {
      setLoading('');
    }
  };

  const handleBroadcast = async (e) => {
    e.preventDefault();
    setLoading('broadcast');
    try {
      const payload = { ...broadcastForm };
      if (!payload.role) delete payload.role;
      const res = await api.post('/notifications/broadcast', payload);
      show(`Broadcast sent to ${res.data.data?.sent || 0} users!`);
      fetchAllNotifications();
    } catch (err) {
      show(err.response?.data?.message || 'Broadcast failed', 'danger');
    } finally {
      setLoading('');
    }
  };

  const handleFcmToken = async () => {
    if (!fcmToken.trim()) return;
    setLoading('fcm');
    try {
      await api.put('/users/me/fcm-token', { fcmToken: fcmToken.trim() });
      show('FCM token registered! Push notifications will now be attempted for your account.');
    } catch (err) {
      show(err.response?.data?.message || 'Failed to register token', 'danger');
    } finally {
      setLoading('');
    }
  };

  return (
    <>
      <h2 className="mb-2">Push Notification Testing</h2>
      <p className="text-muted mb-4">
        Send targeted notifications, broadcast to all users, and test the FCM push system.
      </p>

      {feedback.msg && <Alert color={feedback.color}>{feedback.msg}</Alert>}

      <Row className="g-4 mb-4">
        <Col md={6}>
          <Card className="shadow-sm h-100">
            <CardBody>
              <CardTitle tag="h5">Send to User</CardTitle>
              <Form onSubmit={handleSend}>
                <FormGroup>
                  <Label className="small fw-bold">Target User</Label>
                  <Input
                    type="select"
                    bsSize="sm"
                    value={sendForm.userId}
                    onChange={(e) => setSendForm((f) => ({ ...f, userId: e.target.value }))}
                  >
                    {users.map((u) => (
                      <option key={u._id} value={u._id}>
                        {u.name} ({u.email}) — {u.role}
                        {u.fcmTokens?.length > 0 ? ' [has FCM]' : ''}
                      </option>
                    ))}
                  </Input>
                </FormGroup>
                <Row>
                  <Col md={6}>
                    <FormGroup>
                      <Label className="small fw-bold">Type</Label>
                      <Input
                        type="select"
                        bsSize="sm"
                        value={sendForm.type}
                        onChange={(e) => setSendForm((f) => ({ ...f, type: e.target.value }))}
                      >
                        {NOTIFICATION_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t.replace(/_/g, ' ')}
                          </option>
                        ))}
                      </Input>
                    </FormGroup>
                  </Col>
                  <Col md={6}>
                    <FormGroup>
                      <Label className="small fw-bold">Channel</Label>
                      <Input
                        type="select"
                        bsSize="sm"
                        value={sendForm.channel}
                        onChange={(e) => setSendForm((f) => ({ ...f, channel: e.target.value }))}
                      >
                        {CHANNELS.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </Input>
                    </FormGroup>
                  </Col>
                </Row>
                <FormGroup>
                  <Label className="small fw-bold">Title</Label>
                  <Input
                    bsSize="sm"
                    value={sendForm.title}
                    onChange={(e) => setSendForm((f) => ({ ...f, title: e.target.value }))}
                  />
                </FormGroup>
                <FormGroup>
                  <Label className="small fw-bold">Body</Label>
                  <Input
                    type="textarea"
                    rows="2"
                    bsSize="sm"
                    value={sendForm.body}
                    onChange={(e) => setSendForm((f) => ({ ...f, body: e.target.value }))}
                  />
                </FormGroup>
                <Button color="primary" block disabled={!!loading}>
                  {loading === 'send' ? <Spinner size="sm" /> : 'Send Notification'}
                </Button>
              </Form>
            </CardBody>
          </Card>
        </Col>

        <Col md={6}>
          <Card className="shadow-sm h-100">
            <CardBody>
              <CardTitle tag="h5">Broadcast to All</CardTitle>
              <Form onSubmit={handleBroadcast}>
                <Row>
                  <Col md={4}>
                    <FormGroup>
                      <Label className="small fw-bold">Type</Label>
                      <Input
                        type="select"
                        bsSize="sm"
                        value={broadcastForm.type}
                        onChange={(e) =>
                          setBroadcastForm((f) => ({ ...f, type: e.target.value }))
                        }
                      >
                        {NOTIFICATION_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t.replace(/_/g, ' ')}
                          </option>
                        ))}
                      </Input>
                    </FormGroup>
                  </Col>
                  <Col md={4}>
                    <FormGroup>
                      <Label className="small fw-bold">Channel</Label>
                      <Input
                        type="select"
                        bsSize="sm"
                        value={broadcastForm.channel}
                        onChange={(e) =>
                          setBroadcastForm((f) => ({ ...f, channel: e.target.value }))
                        }
                      >
                        {CHANNELS.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </Input>
                    </FormGroup>
                  </Col>
                  <Col md={4}>
                    <FormGroup>
                      <Label className="small fw-bold">Target Role</Label>
                      <Input
                        type="select"
                        bsSize="sm"
                        value={broadcastForm.role}
                        onChange={(e) =>
                          setBroadcastForm((f) => ({ ...f, role: e.target.value }))
                        }
                      >
                        <option value="">All users</option>
                        <option value="customer">Customers only</option>
                        <option value="admin">Admins only</option>
                      </Input>
                    </FormGroup>
                  </Col>
                </Row>
                <FormGroup>
                  <Label className="small fw-bold">Title</Label>
                  <Input
                    bsSize="sm"
                    value={broadcastForm.title}
                    onChange={(e) =>
                      setBroadcastForm((f) => ({ ...f, title: e.target.value }))
                    }
                  />
                </FormGroup>
                <FormGroup>
                  <Label className="small fw-bold">Body</Label>
                  <Input
                    type="textarea"
                    rows="2"
                    bsSize="sm"
                    value={broadcastForm.body}
                    onChange={(e) =>
                      setBroadcastForm((f) => ({ ...f, body: e.target.value }))
                    }
                  />
                </FormGroup>
                <Button color="success" block disabled={!!loading}>
                  {loading === 'broadcast' ? <Spinner size="sm" /> : 'Broadcast'}
                </Button>
              </Form>
            </CardBody>
          </Card>
        </Col>
      </Row>

      <Row className="g-4 mb-4">
        <Col md={6}>
          <Card className="shadow-sm">
            <CardBody>
              <CardTitle tag="h5">Register FCM Token</CardTitle>
              <p className="small text-muted">
                To test actual push notifications via Firebase, paste an FCM device token here.
                Without a valid token, push status will show as &quot;skipped&quot; (in-app still works).
              </p>
              <FormGroup>
                <Label className="small fw-bold">FCM Device Token</Label>
                <Input
                  bsSize="sm"
                  placeholder="Paste your FCM token from Firebase..."
                  value={fcmToken}
                  onChange={(e) => setFcmToken(e.target.value)}
                />
              </FormGroup>
              <Button
                color="info"
                size="sm"
                onClick={handleFcmToken}
                disabled={!!loading || !fcmToken.trim()}
              >
                {loading === 'fcm' ? <Spinner size="sm" /> : 'Register Token'}
              </Button>
              <hr />
              <h6>Current Users&apos; FCM Status</h6>
              <Table size="sm" responsive>
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Role</th>
                    <th>FCM Tokens</th>
                    <th>Push Enabled</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u._id}>
                      <td className="small">{u.name}</td>
                      <td>
                        <Badge color={u.role === 'admin' ? 'warning' : 'info'} pill>
                          {u.role}
                        </Badge>
                      </td>
                      <td>
                        {u.fcmTokens?.length > 0 ? (
                          <Badge color="success">{u.fcmTokens.length} token(s)</Badge>
                        ) : (
                          <Badge color="secondary">None</Badge>
                        )}
                      </td>
                      <td>
                        {u.preferences?.push ? (
                          <Badge color="success">Yes</Badge>
                        ) : (
                          <Badge color="danger">No</Badge>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </CardBody>
          </Card>
        </Col>

        <Col md={6}>
          <Card className="shadow-sm">
            <CardBody>
              <CardTitle tag="h5">
                Recent Notifications{' '}
                <Button
                  color="link"
                  size="sm"
                  onClick={fetchAllNotifications}
                  className="p-0 ms-2"
                >
                  refresh
                </Button>
              </CardTitle>
              {allNotifications.length === 0 ? (
                <p className="text-muted">No notifications yet. Send one above!</p>
              ) : (
                <div style={{ maxHeight: 400, overflowY: 'auto' }}>
                  <Table size="sm" responsive>
                    <thead>
                      <tr>
                        <th>Type</th>
                        <th>Title</th>
                        <th>To</th>
                        <th>Push</th>
                        <th>Channel</th>
                        <th>Time</th>
                      </tr>
                    </thead>
                    <tbody>
                      {allNotifications.map((n) => (
                        <tr key={n._id}>
                          <td>
                            <Badge
                              color={
                                {
                                  cart_recovery: 'warning',
                                  flash_sale: 'danger',
                                  order_update: 'info',
                                  low_stock: 'dark',
                                  promotional: 'success',
                                  system: 'secondary',
                                }[n.type] || 'secondary'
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
                                {
                                  pending: 'secondary',
                                  sent: 'success',
                                  failed: 'danger',
                                  skipped: 'warning',
                                }[n.pushStatus] || 'light'
                              }
                              pill
                            >
                              {n.pushStatus}
                            </Badge>
                          </td>
                          <td className="small">{n.channel}</td>
                          <td className="small text-nowrap">
                            {new Date(n.createdAt).toLocaleTimeString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </div>
              )}
            </CardBody>
          </Card>
        </Col>
      </Row>

      <Card className="shadow-sm">
        <CardBody>
          <CardTitle tag="h5">Push Notification Flow</CardTitle>
          <p className="small text-muted mb-2">
            Here&apos;s how the push notification system works end-to-end:
          </p>
          <ol className="small">
            <li>
              <strong>Notification created</strong> → saved to MongoDB with <Badge color="secondary" pill>pending</Badge> push status
            </li>
            <li>
              <strong>Channel check</strong> → if channel is &quot;in_app&quot;, push is skipped (in-app only)
            </li>
            <li>
              <strong>FCM token check</strong> → if user has no FCM tokens registered, push status → <Badge color="warning" pill>skipped</Badge>
            </li>
            <li>
              <strong>Firebase check</strong> → if Firebase is not configured (no private key), push status → <Badge color="warning" pill>skipped</Badge>
            </li>
            <li>
              <strong>FCM send</strong> → Firebase Admin SDK sends via <code>sendEachForMulticast</code> with retry (2 attempts)
            </li>
            <li>
              <strong>Result</strong> → push status updated to <Badge color="success" pill>sent</Badge> or <Badge color="danger" pill>failed</Badge>
            </li>
          </ol>
          <Alert color="info" className="mb-0 small">
            <strong>Without Firebase credentials:</strong> All push statuses will show as &quot;skipped&quot;.
            In-app notifications still work perfectly. To enable actual FCM pushes, add your Firebase
            service account credentials to the <code>.env</code> file (FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY
            from your &quot;duma&quot; project).
          </Alert>
        </CardBody>
      </Card>
    </>
  );
}
