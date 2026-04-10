import { Link } from 'react-router-dom';
import {
  Card,
  CardBody,
  CardTitle,
  CardText,
  Button,
  Row,
  Col,
  Alert,
} from 'reactstrap';
import { useAuth } from '../AuthContext';

export default function Home() {
  const { user } = useAuth();

  return (
    <div className="text-center">
      <h1 className="mb-3">Prosi E-Commerce</h1>
      <p className="lead text-muted mb-5">
        Notification &amp; Inventory System — Testing Dashboard
      </p>

      {!user && (
        <Alert color="info" className="mb-4">
          Login with seed credentials to test all features:
          <br />
          <strong>Admin:</strong> admin@prosi.com / Admin123!@#
          <br />
          <strong>Customer:</strong> jane@example.com / Customer123!
        </Alert>
      )}

      <Row className="g-4">
        <Col md={4}>
          <Card className="h-100 shadow-sm">
            <CardBody>
              <CardTitle tag="h4">Products</CardTitle>
              <CardText>Browse the product catalog and search by name or category.</CardText>
              <Button tag={Link} to="/products" color="primary" outline>
                View Products
              </Button>
            </CardBody>
          </Card>
        </Col>
        <Col md={4}>
          <Card className="h-100 shadow-sm">
            <CardBody>
              <CardTitle tag="h4">Cart &amp; Checkout</CardTitle>
              <CardText>Add items, adjust quantities, and place orders.</CardText>
              <Button tag={Link} to="/cart" color="primary" outline>
                Go to Cart
              </Button>
            </CardBody>
          </Card>
        </Col>
        <Col md={4}>
          <Card className="h-100 shadow-sm">
            <CardBody>
              <CardTitle tag="h4">Orders</CardTitle>
              <CardText>Track your orders and view status history.</CardText>
              <Button tag={Link} to="/orders" color="primary" outline>
                View Orders
              </Button>
            </CardBody>
          </Card>
        </Col>
        <Col md={4}>
          <Card className="h-100 shadow-sm">
            <CardBody>
              <CardTitle tag="h4">Notifications</CardTitle>
              <CardText>View push notifications, flash sale alerts, and cart recovery messages.</CardText>
              <Button tag={Link} to="/notifications" color="primary" outline>
                View Notifications
              </Button>
            </CardBody>
          </Card>
        </Col>
        {user?.role === 'admin' && (
          <>
            <Col md={4}>
              <Card className="h-100 shadow-sm border-warning">
                <CardBody>
                  <CardTitle tag="h4" className="text-warning">
                    Admin: Products
                  </CardTitle>
                  <CardText>Create, edit, and manage products as an admin.</CardText>
                  <Button tag={Link} to="/admin/products" color="warning" outline>
                    Manage Products
                  </Button>
                </CardBody>
              </Card>
            </Col>
            <Col md={4}>
              <Card className="h-100 shadow-sm border-warning">
                <CardBody>
                  <CardTitle tag="h4" className="text-warning">
                    Admin: Inventory
                  </CardTitle>
                  <CardText>View low-stock alerts and restock products.</CardText>
                  <Button tag={Link} to="/admin/inventory" color="warning" outline>
                    Manage Inventory
                  </Button>
                </CardBody>
              </Card>
            </Col>
            <Col xs={12}>
              <hr />
              <h3 className="text-info mb-3">Testing Tools</h3>
            </Col>
            <Col md={4}>
              <Card className="h-100 shadow-sm border-info">
                <CardBody>
                  <CardTitle tag="h4" className="text-info">
                    System Dashboard
                  </CardTitle>
                  <CardText>
                    Live stats: notifications, carts, inventory, push status — auto-refreshes.
                  </CardText>
                  <Button tag={Link} to="/admin/dashboard" color="info" outline>
                    Open Dashboard
                  </Button>
                </CardBody>
              </Card>
            </Col>
            <Col md={4}>
              <Card className="h-100 shadow-sm border-info">
                <CardBody>
                  <CardTitle tag="h4" className="text-info">
                    Cron Jobs
                  </CardTitle>
                  <CardText>
                    Manually trigger cart recovery, flash sale alerts, and inventory checks. Set up test scenarios.
                  </CardText>
                  <Button tag={Link} to="/admin/cron-jobs" color="info" outline>
                    Test Cron Jobs
                  </Button>
                </CardBody>
              </Card>
            </Col>
            <Col md={4}>
              <Card className="h-100 shadow-sm border-info">
                <CardBody>
                  <CardTitle tag="h4" className="text-info">
                    Push Notifications
                  </CardTitle>
                  <CardText>
                    Send targeted notifications, broadcast to users, register FCM tokens, view push status.
                  </CardText>
                  <Button tag={Link} to="/admin/notifications-test" color="info" outline>
                    Test Notifications
                  </Button>
                </CardBody>
              </Card>
            </Col>
          </>
        )}
      </Row>
    </div>
  );
}
