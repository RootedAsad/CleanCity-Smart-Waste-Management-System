import ProtectedRoute from './components/auth/ProtectedRoute.jsx';
import { Routes, Route, Navigate } from 'react-router-dom';
import PublicLayout from './components/layout/PublicLayout.jsx';
import DashboardLayout from './components/dashboard/DashboardLayout.jsx';
import Home from './pages/public/Home.jsx';
import About from './pages/public/About.jsx';
import Services from './pages/public/Services.jsx';
import TrackingPage from './pages/public/TrackingPage.jsx';
import SchedulePage from './pages/public/SchedulePage.jsx';
import ResourcesPage from './pages/public/ResourcesPage.jsx';
import ContactPage from './pages/public/ContactPage.jsx';
import { LoginPage, RegisterPage } from './pages/public/AuthPages.jsx';
import NotFound from './pages/public/NotFound.jsx';
import * as C from './pages/citizen/CitizenPages.jsx';
import * as A from './pages/admin/AdminPages.jsx';
import * as S from './pages/staff/StaffPages.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<Home />} />
        <Route path="about" element={<About />} />
        <Route path="services" element={<Services />} />
        <Route path="tracking" element={<TrackingPage />} />
        <Route path="schedule" element={<SchedulePage />} />
        <Route path="resources" element={<ResourcesPage />} />
        <Route path="contact" element={<ContactPage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['citizen']} />}>
        <Route path="citizen" element={<DashboardLayout role="citizen" />}>
          <Route index element={<C.CitizenOverview />} />
          <Route path="report" element={<C.CitizenReport />} />
          <Route path="requests" element={<C.CitizenRequests />} />
          <Route path="track" element={<C.CitizenTrack />} />
          <Route path="schedule" element={<C.CitizenSchedule />} />
          <Route path="notifications" element={<C.CitizenNotifications />} />
          <Route path="profile" element={<C.CitizenProfile />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
        <Route path="admin" element={<DashboardLayout role="admin" />}>
          <Route index element={<A.AdminOverview />} />
          <Route path="reports" element={<A.AdminReports />} />
          <Route path="users" element={<A.AdminUsers />} />
          <Route path="schedules" element={<A.AdminSchedules />} />
          <Route path="assignment" element={<A.AdminAssignment />} />
          <Route path="teams" element={<A.AdminTeams />} />
          <Route path="analytics" element={<A.AdminAnalytics />} />
          <Route path="insights" element={<A.AdminInsights />} />
          <Route path="settings" element={<A.AdminSettings />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['staff']} />}>
        <Route path="staff" element={<DashboardLayout role="staff" />}>
          <Route index element={<S.StaffAssigned />} />
          <Route path="details" element={<S.StaffDetails />} />
          <Route path="team" element={<S.StaffTeam />} />
          <Route path="history" element={<S.StaffHistory />} />
          <Route path="schedule" element={<S.StaffSchedule />} />
        </Route>
      </Route>

      <Route path="home" element={<Navigate to="/" replace />} />
      <Route element={<PublicLayout />}><Route path="*" element={<NotFound />} /></Route>
    </Routes>
  );
}



