import { useState, useEffect, useCallback } from 'react';
import {
  Container,
  Row,
  Col,
  Card,
  CardHeader,
  CardBody,
  Button,
  Table,
  Badge,
  Modal,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Form,
  FormGroup,
  Label,
  Input,
  Alert,
  Progress,
  Spinner,
} from 'reactstrap';
import api from '../api';

const EVENT_OPTIONS = [
  'product.created',
  'product.priceChanged',
  'product.renamed',
  'product.backInStock',
  'product.flashSale.started',
  'order.placed',
  'order.statusChanged',
  'order.cancelled',
];

const statusColor = { draft: 'secondary', running: 'success', completed: 'primary' };

export default function ABTests() {
  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [resultsOpen, setResultsOpen] = useState(false);
  const [resultsData, setResultsData] = useState(null);
  const [form, setForm] = useState({
    name: '',
    description: '',
    targetEvent: EVENT_OPTIONS[0],
    variants: [
      { id: 'A', weight: 50, config: { title: '', body: '', channel: 'both' } },
      { id: 'B', weight: 50, config: { title: '', body: '', channel: 'both' } },
    ],
  });

  const fetchTests = useCallback(async () => {
    try {
      const { data } = await api.get('/ab-tests');
      setTests(data.data);
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTests();
  }, [fetchTests]);

  const handleCreate = async () => {
    setError('');
    try {
      await api.post('/ab-tests', form);
      setCreateOpen(false);
      setForm({
        name: '',
        description: '',
        targetEvent: EVENT_OPTIONS[0],
        variants: [
          { id: 'A', weight: 50, config: { title: '', body: '', channel: 'both' } },
          { id: 'B', weight: 50, config: { title: '', body: '', channel: 'both' } },
        ],
      });
      fetchTests();
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    }
  };

  const handleStart = async (id) => {
    try {
      await api.patch(`/ab-tests/${id}/start`);
      fetchTests();
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    }
  };

  const handleStop = async (id) => {
    try {
      await api.patch(`/ab-tests/${id}/stop`, {});
      fetchTests();
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    }
  };

  const handleDeclareWinner = async (testId, variantId) => {
    try {
      await api.patch(`/ab-tests/${testId}/stop`, { winnerVariant: variantId });
      fetchTests();
      setResultsOpen(false);
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    }
  };

  const viewResults = async (id) => {
    try {
      const { data } = await api.get(`/ab-tests/${id}/results`);
      setResultsData(data.data);
      setResultsOpen(true);
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    }
  };

  const updateVariant = (idx, field, value) => {
    setForm((prev) => {
      const variants = [...prev.variants];
      if (field === 'weight') {
        variants[idx] = { ...variants[idx], weight: Number(value) };
      } else {
        variants[idx] = {
          ...variants[idx],
          config: { ...variants[idx].config, [field]: value },
        };
      }
      return { ...prev, variants };
    });
  };

  const addVariant = () => {
    const nextId = String.fromCharCode(65 + form.variants.length);
    setForm((prev) => ({
      ...prev,
      variants: [
        ...prev.variants,
        { id: nextId, weight: 50, config: { title: '', body: '', channel: 'both' } },
      ],
    }));
  };

  if (loading) return <div className="text-center py-5"><Spinner /></div>;

  return (
    <Container fluid>
      <Row className="mb-4">
        <Col>
          <h2>A/B Testing Dashboard</h2>
          <p className="text-muted">
            Create experiments to optimize notification content, channels, and timing.
            Template variables: <code>{'{product}'}</code>, <code>{'{price}'}</code>,{' '}
            <code>{'{discount}'}</code>, <code>{'{orderNumber}'}</code>, etc.
          </p>
        </Col>
        <Col xs="auto">
          <Button color="primary" onClick={() => setCreateOpen(true)}>
            + New A/B Test
          </Button>
        </Col>
      </Row>

      {error && <Alert color="danger" toggle={() => setError('')}>{error}</Alert>}

      <Card className="shadow-sm mb-4">
        <CardHeader className="bg-white fw-bold">All Tests</CardHeader>
        <CardBody className="p-0">
          <Table hover responsive className="mb-0">
            <thead className="table-light">
              <tr>
                <th>Name</th>
                <th>Event</th>
                <th>Variants</th>
                <th>Status</th>
                <th>Started</th>
                <th>Winner</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {tests.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center text-muted py-4">
                    No A/B tests yet. Create one to get started.
                  </td>
                </tr>
              )}
              {tests.map((t) => (
                <tr key={t._id}>
                  <td className="fw-bold">{t.name}</td>
                  <td><code>{t.targetEvent}</code></td>
                  <td>{t.variants.map((v) => v.id).join(', ')}</td>
                  <td>
                    <Badge color={statusColor[t.status]}>{t.status}</Badge>
                  </td>
                  <td>{t.startedAt ? new Date(t.startedAt).toLocaleDateString() : '—'}</td>
                  <td>
                    {t.winnerVariant ? (
                      <Badge color="warning">Variant {t.winnerVariant}</Badge>
                    ) : '—'}
                  </td>
                  <td>
                    {t.status === 'draft' && (
                      <Button size="sm" color="success" onClick={() => handleStart(t._id)}>
                        Start
                      </Button>
                    )}
                    {t.status === 'running' && (
                      <>
                        <Button size="sm" color="danger" className="me-1" onClick={() => handleStop(t._id)}>
                          Stop
                        </Button>
                        <Button size="sm" color="info" onClick={() => viewResults(t._id)}>
                          Results
                        </Button>
                      </>
                    )}
                    {t.status === 'completed' && (
                      <Button size="sm" color="info" onClick={() => viewResults(t._id)}>
                        Results
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </CardBody>
      </Card>

      {/* Create Modal */}
      <Modal isOpen={createOpen} toggle={() => setCreateOpen(false)} size="lg">
        <ModalHeader toggle={() => setCreateOpen(false)}>Create A/B Test</ModalHeader>
        <ModalBody>
          <Form>
            <Row>
              <Col md={6}>
                <FormGroup>
                  <Label>Test Name</Label>
                  <Input
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. flash_sale_copy_v2"
                  />
                </FormGroup>
              </Col>
              <Col md={6}>
                <FormGroup>
                  <Label>Target Event</Label>
                  <Input
                    type="select"
                    value={form.targetEvent}
                    onChange={(e) => setForm({ ...form, targetEvent: e.target.value })}
                  >
                    {EVENT_OPTIONS.map((ev) => (
                      <option key={ev} value={ev}>{ev}</option>
                    ))}
                  </Input>
                </FormGroup>
              </Col>
            </Row>
            <FormGroup>
              <Label>Description</Label>
              <Input
                type="textarea"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="What are you testing?"
                rows={2}
              />
            </FormGroup>
            <hr />
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h6 className="mb-0">Variants</h6>
              <Button size="sm" outline onClick={addVariant}>+ Add Variant</Button>
            </div>
            {form.variants.map((v, idx) => (
              <Card key={idx} className="mb-3 border">
                <CardBody>
                  <Row>
                    <Col md={2}>
                      <FormGroup>
                        <Label>ID</Label>
                        <Input value={v.id} disabled />
                      </FormGroup>
                    </Col>
                    <Col md={2}>
                      <FormGroup>
                        <Label>Weight</Label>
                        <Input
                          type="number"
                          min={0}
                          max={100}
                          value={v.weight}
                          onChange={(e) => updateVariant(idx, 'weight', e.target.value)}
                        />
                      </FormGroup>
                    </Col>
                    <Col md={3}>
                      <FormGroup>
                        <Label>Channel</Label>
                        <Input
                          type="select"
                          value={v.config.channel}
                          onChange={(e) => updateVariant(idx, 'channel', e.target.value)}
                        >
                          <option value="both">Both</option>
                          <option value="push">Push Only</option>
                          <option value="in_app">In-App Only</option>
                        </Input>
                      </FormGroup>
                    </Col>
                  </Row>
                  <FormGroup>
                    <Label>Title Template</Label>
                    <Input
                      value={v.config.title}
                      onChange={(e) => updateVariant(idx, 'title', e.target.value)}
                      placeholder="e.g. Hot deal on {product}!"
                    />
                  </FormGroup>
                  <FormGroup>
                    <Label>Body Template</Label>
                    <Input
                      type="textarea"
                      value={v.config.body}
                      onChange={(e) => updateVariant(idx, 'body', e.target.value)}
                      placeholder="e.g. Save {discount}% on {product} — now only ${'{'}price{'}'}"
                      rows={2}
                    />
                  </FormGroup>
                </CardBody>
              </Card>
            ))}
          </Form>
        </ModalBody>
        <ModalFooter>
          <Button color="secondary" onClick={() => setCreateOpen(false)}>Cancel</Button>
          <Button color="primary" onClick={handleCreate}>Create Test</Button>
        </ModalFooter>
      </Modal>

      {/* Results Modal */}
      <Modal isOpen={resultsOpen} toggle={() => setResultsOpen(false)} size="lg">
        <ModalHeader toggle={() => setResultsOpen(false)}>
          Results: {resultsData?.test?.name}
        </ModalHeader>
        <ModalBody>
          {resultsData && (
            <>
              <Row className="mb-3">
                <Col>
                  <Badge color={statusColor[resultsData.test.status]} className="me-2">
                    {resultsData.test.status}
                  </Badge>
                  <code>{resultsData.test.targetEvent}</code>
                  <span className="ms-3 text-muted">
                    {resultsData.totalAssignments} total assignments
                  </span>
                </Col>
              </Row>

              {resultsData.results.map((r) => (
                <Card key={r.variantId} className="mb-3 border">
                  <CardBody>
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <h5 className="mb-0">
                        Variant {r.variantId}
                        {resultsData.test.winnerVariant === r.variantId && (
                          <Badge color="warning" className="ms-2">Winner</Badge>
                        )}
                      </h5>
                      <span className="text-muted">Weight: {r.weight}%</span>
                    </div>

                    {r.config?.title && (
                      <p className="small text-muted mb-1">
                        Title: <em>{r.config.title}</em>
                      </p>
                    )}
                    {r.config?.body && (
                      <p className="small text-muted mb-2">
                        Body: <em>{r.config.body}</em>
                      </p>
                    )}

                    <Row className="text-center mb-2">
                      <Col>
                        <div className="fs-4 fw-bold">{r.metrics.sent}</div>
                        <small className="text-muted">Sent</small>
                      </Col>
                      <Col>
                        <div className="fs-4 fw-bold">{r.metrics.opened}</div>
                        <small className="text-muted">Opened</small>
                      </Col>
                      <Col>
                        <div className="fs-4 fw-bold">{r.metrics.converted}</div>
                        <small className="text-muted">Converted</small>
                      </Col>
                      <Col>
                        <div className="fs-4 fw-bold text-primary">{r.openRate}%</div>
                        <small className="text-muted">Open Rate</small>
                      </Col>
                      <Col>
                        <div className="fs-4 fw-bold text-success">{r.conversionRate}%</div>
                        <small className="text-muted">Conv. Rate</small>
                      </Col>
                    </Row>

                    <div className="mb-1">
                      <small>Open rate</small>
                      <Progress value={parseFloat(r.openRate)} color="primary" className="mb-1" />
                    </div>
                    <div>
                      <small>Conversion rate</small>
                      <Progress value={parseFloat(r.conversionRate)} color="success" />
                    </div>

                    {resultsData.test.status === 'running' && (
                      <Button
                        size="sm"
                        color="warning"
                        className="mt-2"
                        onClick={() => handleDeclareWinner(resultsData.test._id, r.variantId)}
                      >
                        Declare Winner & Stop
                      </Button>
                    )}
                  </CardBody>
                </Card>
              ))}
            </>
          )}
        </ModalBody>
      </Modal>
    </Container>
  );
}
