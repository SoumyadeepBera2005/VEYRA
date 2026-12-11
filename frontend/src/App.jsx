import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import AppLayout from './layouts/AppLayout';
import Login from './pages/Login';
import Register from './pages/Register';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const AddMedicine = lazy(() => import('./pages/AddMedicine'));
const MedicineList = lazy(() => import('./pages/MedicineList'));
const Schedule = lazy(() => import('./pages/Schedule'));
const History = lazy(() => import('./pages/History'));
const Settings = lazy(() => import('./pages/Settings'));
const Profile = lazy(() => import('./pages/Profile'));
const Appointments = lazy(() => import('./pages/Appointments'));
const Locker = lazy(() => import('./pages/Locker'));

function PageFallback() {
  return (
    <div className="py-12 flex items-center justify-center">
      <div className="w-7 h-7 border-4 border-[#2563EB] border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<PageFallback />}>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            <Route
              element={
                <ProtectedRoute>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/medicines" element={<MedicineList />} />
              <Route path="/medicines/add" element={<AddMedicine />} />
              <Route path="/medicines/:id/edit" element={<AddMedicine />} />
              <Route path="/schedule" element={<Schedule />} />
              <Route path="/history" element={<History />} />
              <Route path="/appointments" element={<Appointments />} />
              <Route path="/locker" element={<Locker />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/profile" element={<Profile />} />
            </Route>

            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}
