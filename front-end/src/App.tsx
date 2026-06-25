import { Routes, Route } from "react-router-dom";

/* Pages */
import LandingPage from "./pages/LandingPage";
import Login from "./pages/Login";
import Register from "./pages/Register";

import DashboardCustomer from "./pages/DashboardCustomer";
import DashboardOrganizers from "./pages/DashboardOrganizers";

import EventListOrganizer from "./pages/EventListOrganizer";
import EditEvent from "./pages/EditEvent";

import TransactionPage from "./pages/TransactionPage";

import TransactionDetailCustomer from "./pages/TransactionDetailCustomer";

import TransactionListOrganizer from "./pages/TransactionListOrganizer";

import TransactionDetailOrganizer from "./pages/TransactionDetailOrganizer";

import EventListCustomer from "./pages/EventListCustomer";

import OrganizerReviews from "./pages/OrganizerReviews";
import ReviewModal from "./components/reviews/ReviewModal";

import OrganizerAnalytics from "./pages/OrganizerAnalytics";

import Unauthorized from "./pages/Unauthorized";

import AttendeeListOrganizer from "./pages/AttendeeListOrganizer";

import TransactionListCustomer from "./pages/TransactionListCustomer";

import MyEventCustomer from "./pages/MyEventCustomer";

import ForgotPassword from "./pages/ForgotPassword";

import ResetPassword from "./pages/ResetPassword";

import Profile from "./pages/Profile";
import CreateEvent from "./pages/CreateEvents";
import EventDetail from "./pages/EventDetail";
import ManageVouchers from "./pages/ManageVoucher";

/* Components */
import ProtectedRoute from "./components/ProtectedRoute";
import OrganizerProfile from "./pages/OrganizerProfile";


export default function App() {
  return (
    <Routes>
      {/* ================= PUBLIC ROUTES ================= */}
      <Route path="/" element={<LandingPage />} />

      <Route path="/login" element={<Login />} />

      <Route path="/register" element={<Register />} />

      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password/:token" element={<ResetPassword />} />

      {/* EventDetail dibiarkan PUBLIC agar bisa dibrowse tanpa login,
          tapi tombol "Book Ticket" di dalamnya akan redirect ke /login
          kalau belum ada token — logic ini ada di EventDetail.tsx */}
      <Route path="/event/:id" element={<EventDetail />} />

      {/* ================= CUSTOMER ROUTES ================= */}

      <Route
        path="/dashboard-customer"
        element={
          <ProtectedRoute allowedRoles={["CUSTOMER"]}>
            <DashboardCustomer />
          </ProtectedRoute>
        }
      />

      <Route
        path="/customer/transactions"
        element={
          <ProtectedRoute allowedRoles={["CUSTOMER"]}>
            <TransactionListCustomer />
          </ProtectedRoute>
        }
      />

      <Route
        path="/my-events-customer"
        element={
          <ProtectedRoute allowedRoles={["CUSTOMER"]}>
            <MyEventCustomer />
          </ProtectedRoute>
        }
      />

      <Route
        path="/events"
        element={
          <ProtectedRoute allowedRoles={["CUSTOMER"]}>
            <EventListCustomer />
          </ProtectedRoute>
        }
      />

      {/* ✅ Transaction page — ProtectedRoute di sini yang menangani
          redirect ke /login kalau customer belum login */}
      <Route
        path="/transaction/:id"
        element={
          <ProtectedRoute allowedRoles={["CUSTOMER"]}>
            <TransactionPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/customer/transaction-detail/:id"
        element={
          <ProtectedRoute allowedRoles={["CUSTOMER"]}>
            <TransactionDetailCustomer />
          </ProtectedRoute>
        }
      />

      <Route
        path="/customer/profile"
        element={
          <ProtectedRoute allowedRoles={["CUSTOMER"]}>
            <Profile />
          </ProtectedRoute>
        }
      />

      

      {/* ================= ORGANIZER ROUTES ================= */}

      <Route
        path="/dashboard-organizer"
        element={
          <ProtectedRoute allowedRoles={["ORGANIZER"]}>
            <DashboardOrganizers />
          </ProtectedRoute>
        }
      />

      <Route
        path="/organizer/profile"
        element={
          <ProtectedRoute allowedRoles={["ORGANIZER"]}>
            <OrganizerProfile />
          </ProtectedRoute>
        }
      />

      <Route
        path="/create-event"
        element={
          <ProtectedRoute allowedRoles={["ORGANIZER"]}>
            <CreateEvent />
          </ProtectedRoute>
        }
      />

      <Route
        path="/my-events"
        element={
          <ProtectedRoute allowedRoles={["ORGANIZER"]}>
            <EventListOrganizer />
          </ProtectedRoute>
        }
      />

      <Route
        path="/edit-event/:id"
        element={
          <ProtectedRoute allowedRoles={["ORGANIZER"]}>
            <EditEvent />
          </ProtectedRoute>
        }
      />

      <Route
        path="/organizer/transactions"
        element={
          <ProtectedRoute allowedRoles={["ORGANIZER"]}>
            <TransactionListOrganizer />
          </ProtectedRoute>
        }
      />

      <Route
        path="/organizer/transactions/:id"
        element={
          <ProtectedRoute allowedRoles={["ORGANIZER"]}>
            <TransactionDetailOrganizer />
          </ProtectedRoute>
        }
      />

      <Route
        path="/organizer/analytics"
        element={
          <ProtectedRoute allowedRoles={["ORGANIZER"]}>
            <OrganizerAnalytics />
          </ProtectedRoute>
        }
      />

      <Route
        path="/organizer/attendees"
        element={
          <ProtectedRoute allowedRoles={["ORGANIZER"]}>
            <AttendeeListOrganizer />
          </ProtectedRoute>
        }
      />

      <Route
        path="/organizer/reviews"
        element={
          <ProtectedRoute allowedRoles={["ORGANIZER"]}>
            <OrganizerReviews />
          </ProtectedRoute>
        }
      />

      <Route
        path="/organizer/vouchers"
        element={
          <ProtectedRoute allowedRoles={["ORGANIZER"]}>
            <ManageVouchers />
          </ProtectedRoute>
        }
      />

      {/* ================= UNAUTHORIZED ================= */}

      <Route path="/unauthorized" element={<Unauthorized />} />
    </Routes>
  );
}