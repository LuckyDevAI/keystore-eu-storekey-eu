import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/useAuth";
import { LanguageProvider } from "@/hooks/useLanguage";
import ProtectedRoute from "@/components/ProtectedRoute";
import Layout from "@/components/Layout";
import { ShoppingProvider } from "@/hooks/useShopping";
import ShoppingPanel from "@/components/ShoppingPanel";
import ConsentGate from "@/components/ConsentGate";
import Index from "./pages/Index";
import StorePage from "./pages/StorePage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import VendorDashboard from "./pages/VendorDashboard";
import AdminDashboard from "./pages/AdminDashboard";
import MyLicensesPage from "./pages/MyLicensesPage";
import AccountPage from "./pages/AccountPage";
import VendorLicensesPage from "./pages/VendorLicensesPage";
import CheckoutSuccessPage from "./pages/CheckoutSuccessPage";
import ClaimKeyPage from "./pages/ClaimKeyPage";
import AboutPage from "./pages/AboutPage";
import SecurePaymentsPage from "./pages/SecurePaymentsPage";
import PrivacyPage from "./pages/PrivacyPage";
import TermsPage from "./pages/TermsPage";
import CookiesPage from "./pages/CookiesPage";
import SupportPage from "./pages/SupportPage";
import DocsPage from "./pages/DocsPage";
import NotFound from "./pages/NotFound";
import SupportChatPage from "./pages/SupportChatPage";
import InfoPage from "./pages/InfoPage";
import AgentsPage from "./pages/AgentsPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";
import BlogPage from "./pages/BlogPage";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <AuthProvider>
        <LanguageProvider>
          <BrowserRouter>
            <ShoppingProvider>
            <ShoppingPanel />
            <ConsentGate />
            <Layout>
              <Routes>
                <Route path="/" element={<Index />} />
                <Route path="/store" element={<StorePage />} />
                <Route path="/blog" element={<BlogPage />} />
                <Route path="/pagamenti-sicuri" element={<SecurePaymentsPage />} />
                <Route path="/chi-siamo" element={<AboutPage />} />
                <Route path="/privacy" element={<PrivacyPage />} />
                <Route path="/termini" element={<TermsPage />} />
                <Route path="/cookie" element={<CookiesPage />} />
                <Route path="/supporto" element={<SupportPage />} />
                <Route path="/assistente" element={<SupportChatPage />} />
                <Route path="/agenti" element={<ProtectedRoute><AgentsPage /></ProtectedRoute>} />
                <Route path="/agenti/:threadId" element={<ProtectedRoute><AgentsPage /></ProtectedRoute>} />
                <Route path="/info" element={<InfoPage />} />
                <Route path="/documentazione" element={<DocsPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/password-dimenticata" element={<ForgotPasswordPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/dashboard" element={<ProtectedRoute roles={["vendor", "admin", "manager"]}><VendorDashboard /></ProtectedRoute>} />
                <Route path="/dashboard/licenses" element={<ProtectedRoute roles={["vendor", "admin", "manager"]}><VendorLicensesPage /></ProtectedRoute>} />
                <Route path="/my-licenses" element={<ProtectedRoute><MyLicensesPage /></ProtectedRoute>} />
                <Route path="/account" element={<ProtectedRoute><AccountPage /></ProtectedRoute>} />
                <Route path="/checkout/success" element={<ProtectedRoute><CheckoutSuccessPage /></ProtectedRoute>} />
                <Route path="/ritira" element={<ProtectedRoute><ClaimKeyPage /></ProtectedRoute>} />
                <Route path="/admin" element={<ProtectedRoute><AdminDashboard /></ProtectedRoute>} />
                <Route path="/admi-dashboard" element={<ProtectedRoute><AdminDashboard /></ProtectedRoute>} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Layout>
            </ShoppingProvider>
          </BrowserRouter>
        </LanguageProvider>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
