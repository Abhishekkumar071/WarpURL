import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/layout/ProtectedRoute";
import AuthPage from "./pages/Auth/AuthPage";
import DashboardPage from "./pages/Dashboard/DashboardPage";

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster
          position="top-right"
          gutter={8}
          toastOptions={{
            duration: 3600,
            style: {
              background: "#FFFFFF",
              border: "1px solid #EAE5DC",
              borderRadius: "12px",
              padding: "11px 15px",
              fontSize: "13.5px",
              fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
              color: "#1C1917",
              boxShadow: "0 10px 28px rgba(28,25,23,0.08), 0 2px 6px rgba(28,25,23,0.04)",
            },
            success: { iconTheme: { primary: "#2D6A4F", secondary: "#FFFFFF" } },
            error: { iconTheme: { primary: "#B91C1C", secondary: "#FFFFFF" } },
          }}
        />
        <Routes>
          <Route path="/auth" element={<AuthPage />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
