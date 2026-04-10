import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Table,
  Button,
  Spinner,
  Alert,
  Card,
  CardBody,
  Input,
  Row,
  Col,
  Form,
  FormGroup,
  Label,
  Modal,
  ModalHeader,
  ModalBody,
  ModalFooter,
} from 'reactstrap';
import api from '../api';

export default function Cart() {
  const navigate = useNavigate();
  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [address, setAddress] = useState({
    street: '123 Main St',
    city: 'New York',
    state: 'NY',
    zipCode: '10001',
    country: 'US',
  });
  const [checkingOut, setCheckingOut] = useState(false);

  const fetchCart = async () => {
    try {
      const res = await api.get('/cart');
      setCart(res.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load cart');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCart();
  }, []);

  const updateQty = async (productId, quantity) => {
    try {
      await api.patch(`/cart/items/${productId}`, { quantity });
      fetchCart();
    } catch (err) {
      setFeedback(err.response?.data?.message || 'Failed to update');
    }
  };

  const removeItem = async (productId) => {
    try {
      await api.delete(`/cart/items/${productId}`);
      fetchCart();
    } catch (err) {
      setFeedback(err.response?.data?.message || 'Failed to remove');
    }
  };

  const handleCheckout = async () => {
    setCheckingOut(true);
    try {
      const res = await api.post('/cart/checkout', { shippingAddress: address });
      setCheckoutOpen(false);
      navigate(`/orders`);
    } catch (err) {
      setFeedback(err.response?.data?.message || 'Checkout failed');
    } finally {
      setCheckingOut(false);
    }
  };

  if (loading)
    return (
      <div className="text-center py-5">
        <Spinner color="primary" />
      </div>
    );

  const items = cart?.items || [];
  const total = items.reduce((s, i) => s + i.priceAtAdd * i.quantity, 0);

  return (
    <>
      <h2 className="mb-4">Shopping Cart</h2>
      {error && <Alert color="danger">{error}</Alert>}
      {feedback && <Alert color="info">{feedback}</Alert>}

      {items.length === 0 ? (
        <Alert color="secondary">
          Your cart is empty.{' '}
          <Button color="link" className="p-0" onClick={() => navigate('/products')}>
            Browse products
          </Button>
        </Alert>
      ) : (
        <Row>
          <Col md={8}>
            <Card className="shadow-sm">
              <Table responsive className="mb-0">
                <thead className="table-dark">
                  <tr>
                    <th>Product</th>
                    <th>Price</th>
                    <th style={{ width: 120 }}>Qty</th>
                    <th>Subtotal</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item.product?._id || item.product}>
                      <td>{item.product?.name || item.product}</td>
                      <td>${item.priceAtAdd?.toFixed(2)}</td>
                      <td>
                        <Input
                          type="number"
                          min="1"
                          bsSize="sm"
                          value={item.quantity}
                          onChange={(e) =>
                            updateQty(
                              item.product?._id || item.product,
                              Number(e.target.value)
                            )
                          }
                        />
                      </td>
                      <td className="fw-bold">
                        ${(item.priceAtAdd * item.quantity).toFixed(2)}
                      </td>
                      <td>
                        <Button
                          color="danger"
                          size="sm"
                          outline
                          onClick={() =>
                            removeItem(item.product?._id || item.product)
                          }
                        >
                          Remove
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </Card>
          </Col>
          <Col md={4}>
            <Card className="shadow-sm">
              <CardBody>
                <h5>Order Summary</h5>
                <hr />
                <div className="d-flex justify-content-between mb-3">
                  <span>Items ({items.length})</span>
                  <strong>${total.toFixed(2)}</strong>
                </div>
                <Button
                  color="success"
                  block
                  onClick={() => setCheckoutOpen(true)}
                >
                  Proceed to Checkout
                </Button>
              </CardBody>
            </Card>
          </Col>
        </Row>
      )}

      <Modal isOpen={checkoutOpen} toggle={() => setCheckoutOpen(false)}>
        <ModalHeader toggle={() => setCheckoutOpen(false)}>
          Shipping Address
        </ModalHeader>
        <ModalBody>
          <Form>
            {['street', 'city', 'state', 'zipCode', 'country'].map((field) => (
              <FormGroup key={field}>
                <Label className="text-capitalize">{field}</Label>
                <Input
                  value={address[field]}
                  onChange={(e) =>
                    setAddress((a) => ({ ...a, [field]: e.target.value }))
                  }
                />
              </FormGroup>
            ))}
          </Form>
        </ModalBody>
        <ModalFooter>
          <Button
            color="success"
            onClick={handleCheckout}
            disabled={checkingOut}
          >
            {checkingOut ? 'Placing order...' : `Place Order ($${total.toFixed(2)})`}
          </Button>
          <Button color="secondary" onClick={() => setCheckoutOpen(false)}>
            Cancel
          </Button>
        </ModalFooter>
      </Modal>
    </>
  );
}
