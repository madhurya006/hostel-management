import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './auth';
import { Layout } from './components/Layout';
import { Preloader } from './components/ui';
import AccSetting from './pages/AccSetting';
import { AdminLogin, StudentLogin } from './pages/Login';
import Bookings from './pages/admin/Bookings';
import { CourseForm, ManageCourses } from './pages/admin/Courses';
import AdminDashboard from './pages/admin/Dashboard';
import AdminProfile from './pages/admin/Profile';
import { EnquiriesComplaints, LeaveApplications } from './pages/admin/Requests';
import { ManageRooms, RoomForm } from './pages/admin/Rooms';
import { ManageStudents, RegisterStudent, StudentFullDetails, ViewStudentsAcc } from './pages/admin/Students';
import StudentDashboard from './pages/student/Dashboard';
import StudentEnquiryComplaint from './pages/student/EnquiryComplaint';
import StudentLogActivity from './pages/student/LogActivity';
import StudentProfile from './pages/student/Profile';
import StudentRoomDetails from './pages/student/RoomDetails';
import StudentTemporaryLeave from './pages/student/TemporaryLeave';
import type { Role } from './types';
import './overrides.css';

/** Signed-in area for one role. Anyone else is sent to that role's login page. */
function Guard({ role }: { role: Role }) {
  const { user, loading } = useAuth();
  if (loading) return <Preloader />;
  if (!user) return <Navigate to={role === 'admin' ? '/admin' : '/'} replace />;
  if (user.role !== role) return <Navigate to={`/${user.role}/dashboard`} replace />;
  return <Layout />;
}

/** "/" is the student login (index.php) and "/admin" the admin login (admin/index.php), as before. */
function LoginRoute({ role }: { role: Role }) {
  const { user, loading } = useAuth();
  if (loading) return <Preloader />;
  if (user?.role === role) return <Navigate to={`/${role}/dashboard`} replace />;
  return role === 'admin' ? <AdminLogin /> : <StudentLogin />;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LoginRoute role="student" />} />
          <Route path="/admin" element={<LoginRoute role="admin" />} />
          <Route path="/student" element={<Guard role="student" />}>
            <Route path="dashboard" element={<StudentDashboard />} />
            <Route path="temporaryleave" element={<StudentTemporaryLeave />} />
            <Route path="room-details" element={<StudentRoomDetails />} />
            <Route path="log-activity" element={<StudentLogActivity />} />
            <Route path="enquiryandcomplaint" element={<StudentEnquiryComplaint />} />
            <Route path="profile" element={<StudentProfile />} />
            <Route path="acc-setting" element={<AccSetting />} />
            <Route path="*" element={<Navigate to="/student/dashboard" replace />} />
          </Route>
          <Route path="/admin" element={<Guard role="admin" />}>
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="register-student" element={<RegisterStudent />} />
            <Route path="view-students-acc" element={<ViewStudentsAcc />} />
            <Route path="bookings" element={<Bookings />} />
            <Route path="manage-students" element={<ManageStudents />} />
            <Route path="students-profile/:id" element={<StudentFullDetails />} />
            <Route path="manage-rooms" element={<ManageRooms />} />
            <Route path="add-rooms" element={<RoomForm />} />
            <Route path="edit-room/:id" element={<RoomForm key="edit" />} />
            <Route path="manage-courses" element={<ManageCourses />} />
            <Route path="add-courses" element={<CourseForm />} />
            <Route path="edit-courses/:id" element={<CourseForm key="edit" />} />
            <Route path="view_leave_applications" element={<LeaveApplications />} />
            <Route path="view_enquicompl" element={<EnquiriesComplaints />} />
            <Route path="profile" element={<AdminProfile />} />
            <Route path="acc-setting" element={<AccSetting admin />} />
            <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  </StrictMode>,
);
