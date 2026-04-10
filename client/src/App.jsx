import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './AuthContext';
import Layout from './components/Layout';
import PrivateRoute from './components/PrivateRoute';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Products from './pages/Products';
import ProductDetail from './pages/ProductDetail';
import Cart from './pages/Cart';
import Orders from './pages/Orders';
import Notifications from './pages/Notifications';
import AdminProducts from './pages/AdminProducts';
import AdminInventory from './pages/AdminInventory';
import TestDashboard from './pages/TestDashboard';
import TestCronJobs from './pages/TestCronJobs';
import TestNotifications from './pages/TestNotifications';
import ABTests from './pages/ABTests';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Layout>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/products" element={<Products />} />
            <Route path="/products/:id" element={<ProductDetail />} />
            <Route
              path="/cart"
              element={
                <PrivateRoute>
                  <Cart />
                </PrivateRoute>
              }
            />
            <Route
              path="/orders"
              element={
                <PrivateRoute>
                  <Orders />
                </PrivateRoute>
              }
            />
            <Route
              path="/notifications"
              element={
                <PrivateRoute>
                  <Notifications />
                </PrivateRoute>
              }
            />
            <Route
              path="/admin/products"
              element={
                <PrivateRoute>
                  <AdminProducts />
                </PrivateRoute>
              }
            />
            <Route
              path="/admin/inventory"
              element={
                <PrivateRoute>
                  <AdminInventory />
                </PrivateRoute>
              }
            />
            <Route
              path="/admin/dashboard"
              element={
                <PrivateRoute>
                  <TestDashboard />
                </PrivateRoute>
              }
            />
            <Route
              path="/admin/cron-jobs"
              element={
                <PrivateRoute>
                  <TestCronJobs />
                </PrivateRoute>
              }
            />
            <Route
              path="/admin/notifications-test"
              element={
                <PrivateRoute>
                  <TestNotifications />
                </PrivateRoute>
              }
            />
            <Route
              path="/admin/ab-tests"
              element={
                <PrivateRoute>
                  <ABTests />
                </PrivateRoute>
              }
            />
          </Routes>
        </Layout>
      </AuthProvider>
    </BrowserRouter>
  );
}
