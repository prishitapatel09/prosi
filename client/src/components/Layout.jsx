import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Navbar,
  NavbarBrand,
  NavbarToggler,
  Collapse,
  Nav,
  NavItem,
  NavLink,
  Badge,
  Container,
  UncontrolledDropdown,
  DropdownToggle,
  DropdownMenu,
  DropdownItem,
} from 'reactstrap';
import { useAuth } from '../AuthContext';

export default function Layout({ children }) {
  const [isOpen, setIsOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const active = (path) => location.pathname === path || location.pathname.startsWith(path + '/');

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-vh-100 d-flex flex-column bg-light">
      <Navbar color="dark" dark expand="md" className="shadow-sm">
        <Container fluid>
          <NavbarBrand tag={Link} to="/" className="fw-bold">
            Prosi Store
          </NavbarBrand>
          <NavbarToggler onClick={() => setIsOpen(!isOpen)} />
          <Collapse isOpen={isOpen} navbar>
            <Nav className="me-auto" navbar>
              <NavItem>
                <NavLink tag={Link} to="/products" active={active('/products')}>
                  Products
                </NavLink>
              </NavItem>
              {user && (
                <>
                  <NavItem>
                    <NavLink tag={Link} to="/cart" active={active('/cart')}>
                      Cart
                    </NavLink>
                  </NavItem>
                  <NavItem>
                    <NavLink tag={Link} to="/orders" active={active('/orders')}>
                      Orders
                    </NavLink>
                  </NavItem>
                  <NavItem>
                    <NavLink tag={Link} to="/notifications" active={active('/notifications')}>
                      Notifications
                    </NavLink>
                  </NavItem>
                  {user.role === 'admin' && (
                    <>
                      <UncontrolledDropdown nav inNavbar>
                        <DropdownToggle nav caret className="text-warning">
                          Admin
                        </DropdownToggle>
                        <DropdownMenu>
                          <DropdownItem tag={Link} to="/admin/products">
                            Manage Products
                          </DropdownItem>
                          <DropdownItem tag={Link} to="/admin/inventory">
                            Inventory
                          </DropdownItem>
                        </DropdownMenu>
                      </UncontrolledDropdown>
                      <UncontrolledDropdown nav inNavbar>
                        <DropdownToggle nav caret className="text-info">
                          Testing
                        </DropdownToggle>
                        <DropdownMenu>
                          <DropdownItem tag={Link} to="/admin/dashboard">
                            System Dashboard
                          </DropdownItem>
                          <DropdownItem tag={Link} to="/admin/cron-jobs">
                            Cron Jobs
                          </DropdownItem>
                          <DropdownItem tag={Link} to="/admin/notifications-test">
                            Push Notifications
                          </DropdownItem>
                          <DropdownItem divider />
                          <DropdownItem tag={Link} to="/admin/ab-tests">
                            A/B Testing
                          </DropdownItem>
                        </DropdownMenu>
                      </UncontrolledDropdown>
                    </>
                  )}
                </>
              )}
            </Nav>
            <Nav navbar>
              {user ? (
                <UncontrolledDropdown nav inNavbar>
                  <DropdownToggle nav caret>
                    {user.name}{' '}
                    <Badge color={user.role === 'admin' ? 'warning' : 'info'} pill>
                      {user.role}
                    </Badge>
                  </DropdownToggle>
                  <DropdownMenu end>
                    <DropdownItem header>{user.email}</DropdownItem>
                    <DropdownItem divider />
                    <DropdownItem onClick={handleLogout}>Logout</DropdownItem>
                  </DropdownMenu>
                </UncontrolledDropdown>
              ) : (
                <>
                  <NavItem>
                    <NavLink tag={Link} to="/login">
                      Login
                    </NavLink>
                  </NavItem>
                  <NavItem>
                    <NavLink tag={Link} to="/register">
                      Register
                    </NavLink>
                  </NavItem>
                </>
              )}
            </Nav>
          </Collapse>
        </Container>
      </Navbar>

      <Container fluid className="py-4 flex-grow-1 px-4">
        {children}
      </Container>

      <footer className="bg-dark text-light text-center py-3 mt-auto">
        <small>Prosi E-Commerce &mdash; Testing Dashboard</small>
      </footer>
    </div>
  );
}
