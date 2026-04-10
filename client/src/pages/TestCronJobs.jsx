import { useState, useEffect } from 'react';
import {
  Row,
  Col,
  Card,
  CardBody,
  CardTitle,
  CardText,
  Button,
  Alert,
  Spinner,
  Badge,
  Input,
  FormGroup,
  Label,
  Table,
} from 'reactstrap';
import api from '../api';

export default function TestCronJobs() {
  const [products, setProducts] = useState([]);
  const [users, setUsers] = useState([]);
  const [feedback, setFeedback] = useState({ msg: '', color: '' });
  const [running, setRunning] = useState('');
  const [lowStockProduct, setLowStockProduct] = useState('');
  const [lowStockQty, setLowStockQty] = useState(3);
  const [abandonUser, setAbandonUser] = useState('');

  useEffect(() => {
    api.get('/products').then((res) => {
      const prods = res.data.data?.products || res.data.data || [];
      setProducts(prods);
      if (prods.length > 0) setLowStockProduct(prods[0]._id);
    });
    api.get('/admin/test/users').then((res) => {
      const u = res.data.data || [];
      setUsers(u);
      const customer = u.find((x) => x.role === 'customer');
      if (customer) setAbandonUser(customer._id);
    });
  }, []);

  const show = (msg, color = 'success') => {
    setFeedback({ msg, color });
    setTimeout(() => setFeedback({ msg: '', color: '' }), 5000);
  };

  const triggerCartRecovery = async () => {
    setRunning('cart-recovery');
    try {
      const res = await api.post('/admin/test/trigger/cart-recovery');
      show(`Cart Recovery completed — ${res.data.message}`, 'success');
    } catch (err) {
      show(err.response?.data?.message || 'Failed', 'danger');
    } finally {
      setRunning('');
    }
  };

  const triggerInventoryCheck = async () => {
    setRunning('inventory-check');
    try {
      const res = await api.post('/admin/test/trigger/inventory-check');
      show(res.data.message, 'success');
    } catch (err) {
      show(err.response?.data?.message || 'Failed', 'danger');
    } finally {
      setRunning('');
    }
  };

  const setupLowStock = async () => {
    if (!lowStockProduct) return;
    setRunning('low-stock-setup');
    try {
      const res = await api.post('/admin/test/scenario/low-stock', {
        productId: lowStockProduct,
        quantity: Number(lowStockQty),
      });
      show(res.data.message, 'success');
    } catch (err) {
      show(err.response?.data?.message || 'Setup failed', 'danger');
    } finally {
      setRunning('');
    }
  };

  const setupAbandonCart = async () => {
    setRunning('abandon-setup');
    try {
      const res = await api.post('/admin/test/scenario/abandon-cart', {
        userId: abandonUser || undefined,
      });
      show(res.data.message, 'success');
    } catch (err) {
      show(err.response?.data?.message || 'Setup failed', 'danger');
    } finally {
      setRunning('');
    }
  };

  return (
    <>
      <h2 className="mb-2">Event-Driven Architecture Testing</h2>
      <p className="text-muted mb-4">
        Most notifications are now event-driven (instant). Only cart recovery remains as a cron job.
      </p>

      {feedback.msg && <Alert color={feedback.color}>{feedback.msg}</Alert>}

      <Alert color="info" className="mb-4">
        <strong>Architecture Change:</strong> Flash sale alerts and inventory check crons have been
        removed. Notifications now fire <strong>instantly</strong> via events when you:
        update a product price, create a flash sale, restock inventory, place an order, etc.
        Only <strong>cart recovery</strong> stays as a cron (it needs periodic scanning for inactive carts).
      </Alert>

      <h4 className="mb-3">Event-Driven Notifications (Instant)</h4>
      <Card className="shadow-sm mb-4">
        <CardBody>
          <Table size="sm" bordered responsive>
            <thead className="table-dark">
              <tr>
                <th>Action</th>
                <th>Event Emitted</th>
                <th>Notification</th>
                <th>How to Test</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Change product price</td>
                <td><code>product.priceChanged</code></td>
                <td><Badge color="success">promotional</Badge> to all users</td>
                <td>Go to Admin &gt; Products &gt; Edit &gt; change price</td>
              </tr>
              <tr>
                <td>Create a flash sale</td>
                <td><code>product.flashSale.started</code></td>
                <td><Badge color="danger">flash_sale</Badge> to all users</td>
                <td>Go to Admin &gt; Products &gt; Put on Sale</td>
              </tr>
              <tr>
                <td>Add new product</td>
                <td><code>product.created</code></td>
                <td><Badge color="success">promotional</Badge> to all users</td>
                <td>Go to Admin &gt; Products &gt; + New Product</td>
              </tr>
              <tr>
                <td>Rename product</td>
                <td><code>product.renamed</code></td>
                <td><Badge color="secondary">system</Badge> to all users</td>
                <td>Go to Admin &gt; Products &gt; Edit &gt; change name</td>
              </tr>
              <tr>
                <td>Restock from 0</td>
                <td><code>product.backInStock</code></td>
                <td><Badge color="success">promotional</Badge> to all users</td>
                <td>Set stock to 0, then restock via Inventory page</td>
              </tr>
              <tr>
                <td>Restock inventory</td>
                <td><code>inventory.restocked</code></td>
                <td><Badge color="dark">low_stock</Badge> to admins</td>
                <td>Go to Admin &gt; Inventory &gt; Restock</td>
              </tr>
              <tr>
                <td>Stock falls below threshold</td>
                <td><code>inventory.lowStock</code></td>
                <td><Badge color="dark">low_stock</Badge> to admins</td>
                <td>Use &quot;Force Low Stock&quot; below, or checkout reduces stock</td>
              </tr>
              <tr>
                <td>Place order</td>
                <td><code>order.placed</code></td>
                <td><Badge color="info">order_update</Badge> to buyer</td>
                <td>Add to cart &gt; checkout</td>
              </tr>
              <tr>
                <td>Update order status</td>
                <td><code>order.statusChanged</code></td>
                <td><Badge color="info">order_update</Badge> to buyer</td>
                <td>Go to Orders &gt; View &gt; Mark confirmed/shipped</td>
              </tr>
              <tr>
                <td>Cancel order</td>
                <td><code>order.cancelled</code></td>
                <td><Badge color="info">order_update</Badge> to buyer</td>
                <td>Go to Orders &gt; View &gt; Cancel</td>
              </tr>
            </tbody>
          </Table>
        </CardBody>
      </Card>

      <h4 className="mb-3">Remaining Cron Job + Test Scenarios</h4>
      <Row className="g-3 mb-4">
        <Col md={4}>
          <Card className="h-100 shadow-sm border-warning">
            <CardBody>
              <CardTitle tag="h5">
                Cart Recovery <Badge color="warning">cron: every 15 min</Badge>
              </CardTitle>
              <CardText className="small text-muted">
                The only remaining cron. Scans for carts inactive &gt;1 hour, marks them abandoned,
                sends escalating recovery notifications, cleans up expired carts.
              </CardText>
              <Button
                color="warning"
                onClick={triggerCartRecovery}
                disabled={!!running}
              >
                {running === 'cart-recovery' ? <Spinner size="sm" /> : 'Run Cart Recovery'}
              </Button>
            </CardBody>
          </Card>
        </Col>

        <Col md={4}>
          <Card className="shadow-sm h-100">
            <CardBody>
              <CardTitle tag="h5">Abandon a Cart</CardTitle>
              <CardText className="small text-muted">
                Backdates a user&apos;s cart to trigger cart recovery.
              </CardText>
              <FormGroup>
                <Label className="small fw-bold">User</Label>
                <Input
                  type="select"
                  bsSize="sm"
                  value={abandonUser}
                  onChange={(e) => setAbandonUser(e.target.value)}
                >
                  {users.map((u) => (
                    <option key={u._id} value={u._id}>
                      {u.name} ({u.email}) — {u.role}
                    </option>
                  ))}
                </Input>
              </FormGroup>
              <Alert color="info" className="py-2 small">
                User needs items in their cart first.
              </Alert>
              <Button
                color="warning"
                size="sm"
                block
                onClick={setupAbandonCart}
                disabled={!!running}
              >
                {running === 'abandon-setup' ? <Spinner size="sm" /> : 'Abandon Cart'}
              </Button>
            </CardBody>
          </Card>
        </Col>

        <Col md={4}>
          <Card className="shadow-sm h-100">
            <CardBody>
              <CardTitle tag="h5">Force Low Stock</CardTitle>
              <CardText className="small text-muted">
                Set stock below threshold — emits <code>inventory.lowStock</code> event instantly.
              </CardText>
              <FormGroup>
                <Label className="small fw-bold">Product</Label>
                <Input
                  type="select"
                  bsSize="sm"
                  value={lowStockProduct}
                  onChange={(e) => setLowStockProduct(e.target.value)}
                >
                  {products.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name} (stock: {p.stock?.quantity}, threshold: {p.stock?.lowThreshold})
                    </option>
                  ))}
                </Input>
              </FormGroup>
              <FormGroup>
                <Label className="small fw-bold">Set stock to</Label>
                <Input
                  type="number"
                  bsSize="sm"
                  min="0"
                  value={lowStockQty}
                  onChange={(e) => setLowStockQty(e.target.value)}
                />
              </FormGroup>
              <Button
                color="dark"
                size="sm"
                block
                onClick={setupLowStock}
                disabled={!!running}
              >
                {running === 'low-stock-setup' ? <Spinner size="sm" /> : 'Set Low Stock'}
              </Button>
            </CardBody>
          </Card>
        </Col>
      </Row>

      <Card className="shadow-sm mb-4">
        <CardBody>
          <CardTitle tag="h5">Emit Inventory Check (manual)</CardTitle>
          <CardText className="small text-muted">
            Scans for all low-stock products and emits an <code>inventory.lowStock</code> event
            for each one. This is the event-driven replacement for the old inventory check cron.
          </CardText>
          <Button
            color="dark"
            size="sm"
            onClick={triggerInventoryCheck}
            disabled={!!running}
          >
            {running === 'inventory-check' ? <Spinner size="sm" /> : 'Run Inventory Check (event-driven)'}
          </Button>
        </CardBody>
      </Card>
    </>
  );
}
