import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Card,
  CardBody,
  Badge,
  Button,
  Spinner,
  Alert,
  Row,
  Col,
  Input,
  Label,
  FormGroup,
} from 'reactstrap';
import api from '../api';
import { useAuth } from '../AuthContext';

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/products/${id}`)
      .then((res) => setProduct(res.data.data))
      .catch((err) => setError(err.response?.data?.message || 'Product not found'))
      .finally(() => setLoading(false));
  }, [id]);

  const addToCart = async () => {
    try {
      await api.post('/cart/items', { productId: id, quantity: qty });
      setFeedback('Added to cart!');
      setTimeout(() => setFeedback(''), 3000);
    } catch (err) {
      setFeedback(err.response?.data?.message || 'Failed');
    }
  };

  if (loading)
    return (
      <div className="text-center py-5">
        <Spinner color="primary" />
      </div>
    );
  if (error) return <Alert color="danger">{error}</Alert>;
  if (!product) return <Alert color="warning">Product not found</Alert>;

  return (
    <>
      <Button color="link" className="mb-3 ps-0" onClick={() => navigate(-1)}>
        &larr; Back
      </Button>
      <Row>
        <Col md={8}>
          <Card className="shadow">
            <CardBody>
              <h2>{product.name}</h2>
              <div className="mb-3">
                <Badge color="secondary" className="me-2">
                  {product.category}
                </Badge>
                <Badge color="outline-dark">SKU: {product.sku}</Badge>
              </div>
              <p className="text-muted">{product.description || 'No description'}</p>
              <hr />
              <Row>
                <Col>
                  <h5>Price</h5>
                  {product.flashSale?.active ? (
                    <>
                      <span className="text-decoration-line-through text-muted me-2 fs-5">
                        ${product.price.toFixed(2)}
                      </span>
                      <span className="fw-bold text-danger fs-4">
                        ${product.flashSale.salePrice?.toFixed(2)}
                      </span>
                      <Badge color="danger" className="ms-2">
                        Flash Sale
                      </Badge>
                    </>
                  ) : (
                    <span className="fw-bold fs-4">${product.price.toFixed(2)}</span>
                  )}
                </Col>
                <Col>
                  <h5>Stock</h5>
                  <p>
                    <strong>{product.stock?.quantity}</strong> available
                    {product.stock?.reserved > 0 && (
                      <span className="text-muted">
                        {' '}
                        ({product.stock.reserved} reserved)
                      </span>
                    )}
                  </p>
                  {product.stock?.quantity <= product.stock?.lowThreshold && (
                    <Badge color="warning">Low Stock</Badge>
                  )}
                </Col>
              </Row>
            </CardBody>
          </Card>
        </Col>
        <Col md={4}>
          <Card className="shadow">
            <CardBody>
              <h5>Add to Cart</h5>
              {feedback && (
                <Alert color="info" className="py-2">
                  {feedback}
                </Alert>
              )}
              {user ? (
                <>
                  <FormGroup>
                    <Label>Quantity</Label>
                    <Input
                      type="number"
                      min="1"
                      max={product.stock?.quantity || 1}
                      value={qty}
                      onChange={(e) => setQty(Number(e.target.value))}
                    />
                  </FormGroup>
                  <Button
                    color="primary"
                    block
                    onClick={addToCart}
                    disabled={product.stock?.quantity === 0}
                  >
                    Add to Cart
                  </Button>
                </>
              ) : (
                <Alert color="warning">Please login to add items to your cart.</Alert>
              )}
            </CardBody>
          </Card>
        </Col>
      </Row>
    </>
  );
}
