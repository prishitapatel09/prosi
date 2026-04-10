import { useState, useEffect } from 'react';
import {
  Table,
  Button,
  Spinner,
  Alert,
  Card,
  CardBody,
  Modal,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Form,
  FormGroup,
  Label,
  Input,
  Badge,
  Row,
  Col,
  ButtonGroup,
  Progress,
} from 'reactstrap';
import api from '../api';

function saleStatus(p) {
  if (!p.flashSale?.active) return { label: 'No sale', color: 'secondary' };
  const now = new Date();
  const start = new Date(p.flashSale.startsAt);
  const end = new Date(p.flashSale.endsAt);
  if (now < start) return { label: 'Scheduled', color: 'warning' };
  if (now >= start && now < end) return { label: 'Live', color: 'danger' };
  return { label: 'Expired', color: 'dark' };
}

function timeLeft(dateStr) {
  const diff = new Date(dateStr) - new Date();
  if (diff <= 0) return 'expired';
  const mins = Math.floor(diff / 60000);
  const hrs = Math.floor(mins / 60);
  if (hrs > 0) return `${hrs}h ${mins % 60}m`;
  return `${mins}m`;
}

function discount(original, sale) {
  return Math.round((1 - sale / original) * 100);
}

export default function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  // Product edit modal
  const [editModal, setEditModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    name: '', sku: '', price: '', category: '', description: '',
    stock: { quantity: 0, lowThreshold: 10 },
  });

  // Sale modal
  const [saleModal, setSaleModal] = useState(false);
  const [saleProduct, setSaleProduct] = useState(null);
  const [saleType, setSaleType] = useState('instant');
  const [saleForm, setSaleForm] = useState({
    salePrice: '',
    discountPct: 25,
    startsAt: '',
    endsAt: '',
    duration: 60,
  });

  const fetchProducts = async () => {
    try {
      const res = await api.get('/products');
      setProducts(res.data.data?.products || res.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchProducts(); }, []);

  const show = (msg) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 4000);
  };

  // --- Product CRUD ---
  const openCreate = () => {
    setEditing(null);
    setForm({ name: '', sku: '', price: '', category: '', description: '', stock: { quantity: 0, lowThreshold: 10 } });
    setEditModal(true);
  };

  const openEdit = (p) => {
    setEditing(p._id);
    setForm({
      name: p.name, sku: p.sku, price: p.price, category: p.category,
      description: p.description || '',
      stock: { quantity: p.stock?.quantity || 0, lowThreshold: p.stock?.lowThreshold || 10 },
    });
    setEditModal(true);
  };

  const handleSave = async () => {
    try {
      const stock = { quantity: Number(form.stock.quantity), lowThreshold: Number(form.stock.lowThreshold) };
      if (editing) {
        await api.patch(`/products/${editing}`, { name: form.name, price: Number(form.price), category: form.category, description: form.description, stock });
        show('Product updated — check notifications!');
      } else {
        await api.post('/products', { name: form.name, sku: form.sku, price: Number(form.price), category: form.category, description: form.description, stock });
        show('Product created — check notifications!');
      }
      setEditModal(false);
      fetchProducts();
    } catch (err) {
      const detail = err.response?.data?.details?.join(', ') || '';
      show(err.response?.data?.message + (detail ? `: ${detail}` : '') || 'Failed');
    }
  };

  // --- Sale management ---
  const openSale = (p) => {
    setSaleProduct(p);
    setSaleType('instant');
    const defaultPct = 25;
    const now = new Date();
    const startDefault = new Date(now.getTime() + 5 * 60000).toISOString().slice(0, 16);
    const endDefault = new Date(now.getTime() + 65 * 60000).toISOString().slice(0, 16);
    setSaleForm({
      salePrice: (p.price * (1 - defaultPct / 100)).toFixed(2),
      discountPct: defaultPct,
      startsAt: startDefault,
      endsAt: endDefault,
      duration: 60,
    });
    setSaleModal(true);
  };

  const handleDiscountChange = (pct) => {
    if (!saleProduct) return;
    const val = Math.max(1, Math.min(99, Number(pct)));
    setSaleForm((f) => ({
      ...f,
      discountPct: val,
      salePrice: (saleProduct.price * (1 - val / 100)).toFixed(2),
    }));
  };

  const handleSalePriceChange = (price) => {
    if (!saleProduct) return;
    setSaleForm((f) => ({
      ...f,
      salePrice: price,
      discountPct: Math.round((1 - Number(price) / saleProduct.price) * 100),
    }));
  };

  const handleDurationChange = (mins) => {
    const now = new Date();
    const start = saleType === 'instant'
      ? now
      : new Date(saleForm.startsAt || now);
    const end = new Date(start.getTime() + Number(mins) * 60000);
    setSaleForm((f) => ({
      ...f,
      duration: Number(mins),
      startsAt: saleType === 'instant' ? f.startsAt : f.startsAt,
      endsAt: end.toISOString().slice(0, 16),
    }));
  };

  const handleStartSale = async () => {
    if (!saleProduct) return;
    try {
      const now = new Date();
      let startsAt, endsAt;

      if (saleType === 'instant') {
        startsAt = now.toISOString();
        endsAt = new Date(now.getTime() + saleForm.duration * 60000).toISOString();
      } else {
        startsAt = new Date(saleForm.startsAt).toISOString();
        endsAt = new Date(saleForm.endsAt).toISOString();
      }

      await api.post(`/products/${saleProduct._id}/flash-sale`, {
        salePrice: Number(saleForm.salePrice),
        startsAt,
        endsAt,
      });

      show(saleType === 'instant'
        ? `Sale is LIVE — ${saleProduct.name} now ${saleForm.discountPct}% off! Notifications sent.`
        : `Flash sale scheduled — starts ${timeLeft(startsAt)}. Notifications sent.`
      );
      setSaleModal(false);
      fetchProducts();
    } catch (err) {
      show(err.response?.data?.message || 'Failed to start sale');
    }
  };

  const endSale = async (productId) => {
    try {
      await api.delete(`/products/${productId}/flash-sale`);
      show('Sale ended');
      fetchProducts();
    } catch (err) {
      show(err.response?.data?.message || 'Failed to end sale');
    }
  };

  if (loading) return <div className="text-center py-5"><Spinner color="primary" /></div>;

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2>Manage Products</h2>
        <Button color="success" onClick={openCreate}>+ New Product</Button>
      </div>

      {error && <Alert color="danger">{error}</Alert>}
      {feedback && <Alert color="info">{feedback}</Alert>}

      <Card className="shadow-sm mb-4">
        <Table responsive className="mb-0 align-middle">
          <thead className="table-dark">
            <tr>
              <th>Product</th>
              <th>Price</th>
              <th>Sale</th>
              <th>Stock</th>
              <th>Category</th>
              <th className="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => {
              const s = saleStatus(p);
              const isLive = s.label === 'Live';
              const hasActiveSale = p.flashSale?.active;
              return (
                <tr key={p._id}>
                  <td>
                    <strong>{p.name}</strong>
                    <br />
                    <span className="font-monospace text-muted small">{p.sku}</span>
                  </td>
                  <td>
                    {isLive ? (
                      <>
                        <span className="text-decoration-line-through text-muted">${p.price?.toFixed(2)}</span>
                        <br />
                        <span className="fw-bold text-danger fs-5">${p.flashSale.salePrice?.toFixed(2)}</span>
                        <Badge color="danger" className="ms-1">{discount(p.price, p.flashSale.salePrice)}% OFF</Badge>
                      </>
                    ) : (
                      <span className="fw-bold">${p.price?.toFixed(2)}</span>
                    )}
                  </td>
                  <td>
                    <Badge color={s.color}>{s.label}</Badge>
                    {hasActiveSale && s.label === 'Live' && (
                      <div className="small text-muted mt-1">
                        Ends in {timeLeft(p.flashSale.endsAt)}
                      </div>
                    )}
                    {hasActiveSale && s.label === 'Scheduled' && (
                      <div className="small text-muted mt-1">
                        Starts in {timeLeft(p.flashSale.startsAt)}
                      </div>
                    )}
                  </td>
                  <td>
                    <span className={p.stock?.quantity <= p.stock?.lowThreshold ? 'text-danger fw-bold' : ''}>
                      {p.stock?.quantity}
                    </span>
                    <span className="text-muted small"> / {p.stock?.lowThreshold}</span>
                  </td>
                  <td><Badge color="secondary">{p.category}</Badge></td>
                  <td className="text-end">
                    <ButtonGroup size="sm">
                      <Button color="outline-primary" onClick={() => openEdit(p)}>Edit</Button>
                      {hasActiveSale ? (
                        <Button color="danger" onClick={() => endSale(p._id)}>End Sale</Button>
                      ) : (
                        <Button color="warning" onClick={() => openSale(p)}>Put on Sale</Button>
                      )}
                    </ButtonGroup>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      </Card>

      {/* ---- Edit Product Modal ---- */}
      <Modal isOpen={editModal} toggle={() => setEditModal(false)} size="lg">
        <ModalHeader toggle={() => setEditModal(false)}>
          {editing ? 'Edit Product' : 'New Product'}
        </ModalHeader>
        <ModalBody>
          <Form>
            <Row>
              <Col md={6}>
                <FormGroup>
                  <Label>Name</Label>
                  <Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
                </FormGroup>
              </Col>
              <Col md={3}>
                <FormGroup>
                  <Label>SKU</Label>
                  <Input value={form.sku} onChange={(e) => setForm((f) => ({ ...f, sku: e.target.value }))} disabled={!!editing} />
                </FormGroup>
              </Col>
              <Col md={3}>
                <FormGroup>
                  <Label>Price ($)</Label>
                  <Input type="number" step="0.01" value={form.price} onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))} />
                </FormGroup>
              </Col>
            </Row>
            <Row>
              <Col md={4}>
                <FormGroup>
                  <Label>Category</Label>
                  <Input value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))} />
                </FormGroup>
              </Col>
              <Col md={4}>
                <FormGroup>
                  <Label>Stock Qty</Label>
                  <Input type="number" value={form.stock.quantity} onChange={(e) => setForm((f) => ({ ...f, stock: { ...f.stock, quantity: e.target.value } }))} />
                </FormGroup>
              </Col>
              <Col md={4}>
                <FormGroup>
                  <Label>Low Threshold</Label>
                  <Input type="number" value={form.stock.lowThreshold} onChange={(e) => setForm((f) => ({ ...f, stock: { ...f.stock, lowThreshold: e.target.value } }))} />
                </FormGroup>
              </Col>
            </Row>
            <FormGroup>
              <Label>Description</Label>
              <Input type="textarea" rows="3" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
            </FormGroup>
          </Form>
        </ModalBody>
        <ModalFooter>
          <Button color="primary" onClick={handleSave}>{editing ? 'Update' : 'Create'}</Button>
          <Button color="secondary" onClick={() => setEditModal(false)}>Cancel</Button>
        </ModalFooter>
      </Modal>

      {/* ---- Sale / Discount Modal ---- */}
      <Modal isOpen={saleModal} toggle={() => setSaleModal(false)} size="lg">
        <ModalHeader toggle={() => setSaleModal(false)}>
          Put on Sale — {saleProduct?.name}
        </ModalHeader>
        <ModalBody>
          {saleProduct && (
            <>
              <div className="mb-4 p-3 bg-light rounded">
                <Row className="align-items-center">
                  <Col>
                    <div className="text-muted small">Original Price</div>
                    <div className="fs-4 fw-bold">${saleProduct.price.toFixed(2)}</div>
                  </Col>
                  <Col className="text-center fs-3 text-muted">&rarr;</Col>
                  <Col>
                    <div className="text-muted small">Sale Price</div>
                    <div className="fs-4 fw-bold text-danger">${Number(saleForm.salePrice).toFixed(2)}</div>
                  </Col>
                  <Col>
                    <div className="text-muted small">Discount</div>
                    <div className="fs-4 fw-bold text-success">{saleForm.discountPct}% OFF</div>
                  </Col>
                  <Col>
                    <div className="text-muted small">Customer Saves</div>
                    <div className="fs-4 fw-bold text-info">
                      ${(saleProduct.price - Number(saleForm.salePrice)).toFixed(2)}
                    </div>
                  </Col>
                </Row>
              </div>

              <h6 className="mb-3">Sale Type</h6>
              <ButtonGroup className="mb-4 w-100">
                <Button
                  color={saleType === 'instant' ? 'danger' : 'outline-danger'}
                  onClick={() => setSaleType('instant')}
                >
                  Instant Discount — Starts Now
                </Button>
                <Button
                  color={saleType === 'scheduled' ? 'warning' : 'outline-warning'}
                  onClick={() => setSaleType('scheduled')}
                >
                  Flash Sale — Schedule for Later
                </Button>
              </ButtonGroup>

              <Row>
                <Col md={6}>
                  <FormGroup>
                    <Label className="fw-bold">Discount Percentage</Label>
                    <div className="d-flex align-items-center gap-2">
                      <Input
                        type="range"
                        min="5"
                        max="90"
                        step="5"
                        value={saleForm.discountPct}
                        onChange={(e) => handleDiscountChange(e.target.value)}
                      />
                      <Badge color="success" className="fs-6" style={{ minWidth: 55 }}>
                        {saleForm.discountPct}%
                      </Badge>
                    </div>
                    <div className="d-flex gap-1 mt-2">
                      {[10, 15, 20, 25, 30, 40, 50, 75].map((pct) => (
                        <Button
                          key={pct}
                          size="sm"
                          color={saleForm.discountPct === pct ? 'success' : 'outline-secondary'}
                          onClick={() => handleDiscountChange(pct)}
                        >
                          {pct}%
                        </Button>
                      ))}
                    </div>
                  </FormGroup>
                </Col>
                <Col md={6}>
                  <FormGroup>
                    <Label className="fw-bold">Or set exact sale price ($)</Label>
                    <Input
                      type="number"
                      step="0.01"
                      min="0.01"
                      max={saleProduct.price - 0.01}
                      value={saleForm.salePrice}
                      onChange={(e) => handleSalePriceChange(e.target.value)}
                    />
                  </FormGroup>
                </Col>
              </Row>

              {saleType === 'instant' ? (
                <FormGroup>
                  <Label className="fw-bold">Duration</Label>
                  <div className="d-flex gap-1 flex-wrap">
                    {[
                      { label: '30 min', val: 30 },
                      { label: '1 hour', val: 60 },
                      { label: '2 hours', val: 120 },
                      { label: '6 hours', val: 360 },
                      { label: '12 hours', val: 720 },
                      { label: '24 hours', val: 1440 },
                      { label: '3 days', val: 4320 },
                      { label: '7 days', val: 10080 },
                    ].map((opt) => (
                      <Button
                        key={opt.val}
                        size="sm"
                        color={saleForm.duration === opt.val ? 'primary' : 'outline-secondary'}
                        onClick={() => handleDurationChange(opt.val)}
                      >
                        {opt.label}
                      </Button>
                    ))}
                  </div>
                </FormGroup>
              ) : (
                <Row>
                  <Col md={6}>
                    <FormGroup>
                      <Label className="fw-bold">Starts At</Label>
                      <Input
                        type="datetime-local"
                        value={saleForm.startsAt}
                        onChange={(e) => setSaleForm((f) => ({ ...f, startsAt: e.target.value }))}
                      />
                    </FormGroup>
                  </Col>
                  <Col md={6}>
                    <FormGroup>
                      <Label className="fw-bold">Ends At</Label>
                      <Input
                        type="datetime-local"
                        value={saleForm.endsAt}
                        onChange={(e) => setSaleForm((f) => ({ ...f, endsAt: e.target.value }))}
                      />
                    </FormGroup>
                  </Col>
                </Row>
              )}

              <Alert color={saleType === 'instant' ? 'danger' : 'warning'} className="mt-3 mb-0">
                {saleType === 'instant' ? (
                  <>
                    <strong>Instant Discount:</strong> Sale goes live immediately for{' '}
                    {saleForm.duration >= 1440
                      ? `${Math.round(saleForm.duration / 1440)} day(s)`
                      : saleForm.duration >= 60
                        ? `${Math.round(saleForm.duration / 60)} hour(s)`
                        : `${saleForm.duration} minutes`}.
                    All users will be notified with a <Badge color="danger">flash_sale</Badge> notification.
                  </>
                ) : (
                  <>
                    <strong>Scheduled Flash Sale:</strong> Sale is scheduled and users will be notified now.
                    The cron job will also send a reminder when the sale starts in &lt;5 minutes.
                  </>
                )}
              </Alert>
            </>
          )}
        </ModalBody>
        <ModalFooter>
          <Button
            color={saleType === 'instant' ? 'danger' : 'warning'}
            onClick={handleStartSale}
          >
            {saleType === 'instant' ? 'Start Sale Now' : 'Schedule Flash Sale'}
          </Button>
          <Button color="secondary" onClick={() => setSaleModal(false)}>Cancel</Button>
        </ModalFooter>
      </Modal>
    </>
  );
}
