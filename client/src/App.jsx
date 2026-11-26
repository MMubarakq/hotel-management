import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Rooms from './pages/Rooms';
import Bookings from './pages/Bookings';
import Guests from './pages/Guests';
import Billing from './pages/Billing';

const Layout = ({ children }) => (
  <div className="min-h-screen bg-gray-100">
    <Navbar />
    <div className="flex">
      <Sidebar />
      <main className="flex-1 p-6">{children}</main>
    </div>
  </div>
);

const App = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={
            <ProtectedRoute><Layout><Dashboard /></Layout></ProtectedRoute>
          }/>
          <Route path="/rooms" element={
            <ProtectedRoute><Layout><Rooms /></Layout></ProtectedRoute>
          }/>
          <Route path="/bookings" element={
            <ProtectedRoute><Layout><Bookings /></Layout></ProtectedRoute>
          }/>
          <Route path="/guests" element={
            <ProtectedRoute><Layout><Guests /></Layout></ProtectedRoute>
          }/>
          <Route path="/billing" element={
            <ProtectedRoute><Layout><Billing /></Layout></ProtectedRoute>
          }/>
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;