import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { auth } from '../firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { UserProfile } from '../types';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { LogOut, User, Menu, X, Instagram } from 'lucide-react';
import OfferSection from './OfferSection';

export default function Layout({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<UserProfile | null>(null);
  const [isMenuOpen, setIsMenuOpen] = React.useState(false);
  const navigate = useNavigate();

  React.useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
        if (userDoc.exists()) {
          setUser(userDoc.data() as UserProfile);
        } else {
          setUser({
            uid: firebaseUser.uid,
            email: firebaseUser.email || '',
            displayName: firebaseUser.displayName || '',
            role: 'editor', // Default role
          });
        }
      } else {
        setUser(null);
      }
    });
    return () => unsubscribe();
  }, []);

  const handleLogout = async () => {
    await signOut(auth);
    navigate('/');
  };

  return (
    <div className="min-h-screen flex flex-col bg-brand-secondary">
      <header className="bg-white border-b border-brand-primary/10 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-20 items-center">
            <Link to="/" className="flex flex-col">
              <span className="font-serif text-2xl text-brand-primary tracking-tight">Karinne Bruno</span>
              <span className="text-[10px] uppercase tracking-[0.2em] text-brand-ink/60 -mt-1">Psicóloga Clínica</span>
            </Link>

            {/* Desktop Nav */}
            <nav className="hidden md:flex items-center space-x-8">
              <Link to="/" className="text-sm font-medium text-brand-ink/80 hover:text-brand-primary transition-colors">Blog</Link>
              <a href="https://psicologakarinnebruno.com.br/" className="text-sm font-medium text-brand-ink/80 hover:text-brand-primary transition-colors">Site Oficial</a>
              {user?.role === 'admin' && (
                <Link to="/admin" className="text-sm font-medium text-brand-primary hover:text-brand-accent transition-colors">Painel Admin</Link>
              )}
              {user ? (
                <button onClick={handleLogout} className="flex items-center space-x-2 text-sm text-brand-ink/60 hover:text-red-600 transition-colors">
                  <LogOut size={16} />
                  <span>Sair</span>
                </button>
              ) : (
                <Link to="/admin/login" className="text-sm font-medium text-brand-ink/60 hover:text-brand-primary transition-colors">Login</Link>
              )}
            </nav>

            {/* Mobile menu button */}
            <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="md:hidden p-2 text-brand-ink/60">
              {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>

        {/* Mobile Nav */}
        {isMenuOpen && (
          <div className="md:hidden bg-white border-b border-brand-primary/10 px-4 pt-2 pb-6 space-y-4">
            <Link to="/" className="block text-lg font-serif text-brand-ink" onClick={() => setIsMenuOpen(false)}>Blog</Link>
            <a href="https://psicologakarinnebruno.com.br/" className="block text-lg font-serif text-brand-ink">Site Oficial</a>
            {user?.role === 'admin' && (
              <Link to="/admin" className="block text-lg font-serif text-brand-primary" onClick={() => setIsMenuOpen(false)}>Painel Admin</Link>
            )}
            {user ? (
              <button onClick={handleLogout} className="flex items-center space-x-2 text-lg font-serif text-red-600">
                <LogOut size={20} />
                <span>Sair</span>
              </button>
            ) : (
              <Link to="/admin/login" className="block text-lg font-serif text-brand-ink" onClick={() => setIsMenuOpen(false)}>Login</Link>
            )}
          </div>
        )}
      </header>

      <main className="flex-grow">
        {children}
      </main>

      <OfferSection />

      <footer className="bg-white border-t border-brand-primary/10 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col items-center space-y-6">
          <div className="flex flex-col items-center">
            <span className="font-serif text-xl text-brand-primary">Karinne Bruno</span>
            <span className="text-[9px] uppercase tracking-[0.2em] text-brand-ink/40">Terapia de Casal e Individual</span>
          </div>
          <div className="flex space-x-6 text-brand-ink/60">
            <a href="https://www.instagram.com/psi.karinnebruno/" className="hover:text-brand-primary transition-colors">
              <Instagram size={20} />
            </a>
          </div>
          <p className="text-xs text-brand-ink/40">© {new Date().getFullYear()} Karinne Bruno. Todos os direitos reservados.</p>
        </div>
      </footer>
    </div>
  );
}
