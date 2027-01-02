import { useEffect } from 'react';
import { BrowserRouter, MemoryRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { LangProvider } from './i18n/Lang';
import { ROLES } from './data/roles';
import { StoreProvider, useStore } from './store/Store';
import Header from './components/Header';
import Footer from './components/Footer';
import Home from './pages/Home';
import Tenders from './pages/Tenders';
import TenderDetail from './pages/TenderDetail';
import Companies from './pages/Companies';
import Pricing from './pages/Pricing';
import About from './pages/About';
import Login from './pages/Login';
import DemoLogin from './pages/DemoLogin';
import Account from './pages/Account';
import Register from './pages/Register';
import Buyer from './pages/Buyer';
import PostTender from './pages/PostTender';
import Supplier from './pages/Supplier';
import PressProfile from './pages/PressProfile';
import Admin from './pages/Admin';

// একটা ফাইলের প্রিভিউতে URL বদলানো যায় না, তাই সেখানে মেমরি রাউটার।
const Router = import.meta.env.MODE === 'preview-file' ? MemoryRouter : BrowserRouter;
// GitHub Pages-এ সাইট থাকে /Press/ এর নিচে, তাই শুরুর পথটা বিল্ড থেকে আসে।
const basename = import.meta.env.MODE === 'preview-file' ? undefined : import.meta.env.BASE_URL;

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);
  return null;
}

// ডেমোতে ড্যাশবোর্ডের লিংকে সরাসরি এলে সেই ভূমিকা নিজে থেকেই বসে যায়।
function DemoAs({ role, children }) {
  const { setRole } = useStore();
  useEffect(() => {
    setRole(role);
  }, [role, setRole]);
  return children;
}
// আসল সাইটে লগইন লাগে। অন্য ভূমিকার কেউ এলে তাকে নিজের ড্যাশবোর্ডে পাঠায়।
function LoggedInAs({ role, children }) {
  const { role: mine } = useStore();
  const { pathname } = useLocation();
  if (!mine) return <Navigate to={`/login?next=${encodeURIComponent(pathname)}`} replace />;
  if (role && mine !== role) return <Navigate to={ROLES[mine].home} replace />;
  return children;
}
const As = __DEMO__ ? DemoAs : LoggedInAs;

export default function App() {
  return (
    <LangProvider>
    <StoreProvider>
      <Router basename={basename}>
        <ScrollTop />
        <Toaster
          position="bottom-center"
          toastOptions={{ style: { background: 'var(--color-ink)', color: 'var(--color-paper)', border: '4px solid var(--color-white)', borderRadius: 'var(--radius-pill)', fontWeight: 700 } }}
        />
        <div className="flex min-h-screen flex-col">
          <Header />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/tenders" element={<Tenders />} />
              <Route path="/tenders/:id" element={<TenderDetail />} />
              <Route path="/companies" element={<Companies />} />
              <Route path="/pricing" element={<Pricing />} />
              <Route path="/about" element={<About />} />
              <Route path="/login" element={__DEMO__ ? <DemoLogin /> : <Login />} />
              {!__DEMO__ && <Route path="/account" element={<As><Account /></As>} />}
              <Route path="/register" element={<Register />} />
              <Route path="/buyer" element={<As role="buyer"><Buyer /></As>} />
              <Route path="/buyer/post-tender" element={<As role="buyer"><PostTender /></As>} />
              <Route path="/supplier" element={<As role="press"><Supplier /></As>} />
              <Route path="/presses/:id" element={__DEMO__ ? <PressProfile /> : <As><PressProfile /></As>} />
              <Route path="/admin/add-tender" element={<As role="admin"><PostTender outside /></As>} />
              <Route path="/admin" element={<As role="admin"><Admin /></As>} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
          <Footer />
        </div>
      </Router>
    </StoreProvider>
    </LangProvider>
  );
}
