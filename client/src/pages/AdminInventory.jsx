import { useState, useEffect } from 'react';
import {
  Table,
  Button,
  Spinner,
  Alert,
  Card,
  Badge,
  Input,
  Modal,
  ModalHeader,
  ModalBody,
  ModalFooter,
  FormGroup,
  Label,
} from 'reactstrap';
import api from '../api';

export default function AdminInventory() {
  const [lowStock, setLowStock] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [restockModal, setRestockModal] = useState(null);
  const [restockQty, setRestockQty] = useState(50);

  const fetchData = async () => {
    try {
      const res = await api.get('/inventory/low-stock');
      setLowStock(res.data.data?.products || res.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleRestock = async () => {
    try {
      await api.patch(`/inventory/${restockModal}/restock`, {
        quantity: Number(restockQty),
      });
      setFeedback('Restocked successfully!');
      setRestockModal(null);
      fetchData();
      setTimeout(() => setFeedback(''), 3000);
    } catch (err) {
      setFeedback(err.response?.data?.message || 'Restock failed');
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
      <h2 className="mb-4">Inventory Management</h2>
      {error && <Alert color="danger">{error}</Alert>}
      {feedback && <Alert color="info">{feedback}</Alert>}

      <h5>
        Low Stock Items{' '}
        <Badge color="danger">{lowStock.length}</Badge>
      </h5>

      {lowStock.length === 0 ? (
        <Alert color="success">All products are well-stocked!</Alert>
      ) : (
        <Card className="shadow-sm">
          <Table responsive className="mb-0">
            <thead className="table-dark">
              <tr>
                <th>Product</th>
                <th>SKU</th>
                <th>Current Stock</th>
                <th>Threshold</th>
                <th>Reserved</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {lowStock.map((p) => (
                <tr key={p._id}>
                  <td>{p.name}</td>
                  <td className="font-monospace small">{p.sku}</td>
                  <td className="text-danger fw-bold">{p.stock?.quantity}</td>
                  <td>{p.stock?.lowThreshold}</td>
                  <td>{p.stock?.reserved || 0}</td>
                  <td>
                    <Button
                      size="sm"
                      color="success"
                      onClick={() => {
                        setRestockModal(p._id);
                        setRestockQty(50);
                      }}
                    >
                      Restock
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>
      )}

      <Modal isOpen={!!restockModal} toggle={() => setRestockModal(null)}>
        <ModalHeader toggle={() => setRestockModal(null)}>
          Restock Product
        </ModalHeader>
        <ModalBody>
          <FormGroup>
            <Label>Quantity to add</Label>
            <Input
              type="number"
              min="1"
              value={restockQty}
              onChange={(e) => setRestockQty(e.target.value)}
            />
          </FormGroup>
        </ModalBody>
        <ModalFooter>
          <Button color="success" onClick={handleRestock}>
            Restock
          </Button>
          <Button color="secondary" onClick={() => setRestockModal(null)}>
            Cancel
          </Button>
        </ModalFooter>
      </Modal>
    </>
  );
}
