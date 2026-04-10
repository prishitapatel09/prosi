import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Row,
  Col,
  Card,
  CardBody,
  CardTitle,
  CardText,
  Badge,
  Button,
  Spinner,
  Alert,
  Input,
  InputGroup,
  InputGroupText,
} from 'reactstrap';
import api from '../api';
import { useAuth } from '../AuthContext';

export default function Products() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [addingId, setAddingId] = useState(null);
  const [feedback, setFeedback] = useState('');
  const { user } = useAuth();

  useEffect(() => {
    api
      .get('/products')
      .then((res) => setProducts(res.data.data?.products || res.data.data || []))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load products'))
      .finally(() => setLoading(false));
  }, []);

  const addToCart = async (productId) => {
    if (!user) {
      setFeedback('Please login first to add items to cart.');
      return;
    }
    setAddingId(productId);
    try {
      await api.post('/cart/items', { productId, quantity: 1 });
      setFeedback('Added to cart!');
    } catch (err) {
      setFeedback(err.response?.data?.message || 'Failed to add to cart');
    } finally {
      setAddingId(null);
      setTimeout(() => setFeedback(''), 3000);
    }
  };

  const filtered = products.filter(
    (p) =>
      p.name?.toLowerCase().includes(search.toLowerCase()) ||
      p.category?.toLowerCase().includes(search.toLowerCase())
  );

  if (loading)
    return (
      <div className="text-center py-5">
        <Spinner color="primary" />
      </div>
    );

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2>Products</h2>
        <InputGroup style={{ maxWidth: 300 }}>
          <InputGroupText>Search</InputGroupText>
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Name or category..."
          />
        </InputGroup>
      </div>

      {error && <Alert color="danger">{error}</Alert>}
      {feedback && <Alert color="info">{feedback}</Alert>}

      {filtered.length === 0 ? (
        <Alert color="secondary">No products found.</Alert>
      ) : (
        <Row>
          {filtered.map((p) => (
            <Col md={4} lg={3} key={p._id} className="mb-4">
              <Card className="h-100 shadow-sm">
                <CardBody className="d-flex flex-column">
                  <CardTitle tag="h5">{p.name}</CardTitle>
                  <div className="mb-2">
                    <Badge color="secondary" className="me-1">
                      {p.category}
                    </Badge>
                    <Badge color="outline-dark">SKU: {p.sku}</Badge>
                  </div>
                  <CardText className="text-muted small flex-grow-1">
                    {p.description?.substring(0, 100) || 'No description'}
                  </CardText>
                  <div className="mb-2">
                    {p.flashSale?.active ? (
                      <>
                        <span className="text-decoration-line-through text-muted me-2">
                          ${p.price?.toFixed(2)}
                        </span>
                        <span className="fw-bold text-danger fs-5">
                          ${p.flashSale.salePrice?.toFixed(2)}
                        </span>
                        <Badge color="danger" className="ms-2">
                          SALE
                        </Badge>
                      </>
                    ) : (
                      <span className="fw-bold fs-5">${p.price?.toFixed(2)}</span>
                    )}
                  </div>
                  <div className="mb-3">
                    <small
                      className={
                        p.stock?.quantity > p.stock?.lowThreshold
                          ? 'text-success'
                          : 'text-danger'
                      }
                    >
                      {p.stock?.quantity > 0
                        ? `${p.stock.quantity} in stock`
                        : 'Out of stock'}
                    </small>
                  </div>
                  <div className="d-flex gap-2">
                    <Button
                      color="primary"
                      size="sm"
                      onClick={() => addToCart(p._id)}
                      disabled={addingId === p._id || p.stock?.quantity === 0}
                    >
                      {addingId === p._id ? 'Adding...' : 'Add to Cart'}
                    </Button>
                    <Button
                      tag={Link}
                      to={`/products/${p._id}`}
                      color="outline-secondary"
                      size="sm"
                    >
                      Details
                    </Button>
                  </div>
                </CardBody>
              </Card>
            </Col>
          ))}
        </Row>
      )}
    </>
  );
}
