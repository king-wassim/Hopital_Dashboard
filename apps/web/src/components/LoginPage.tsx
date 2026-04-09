import React, { useState } from 'react';
import { motion } from 'motion/react';
import { User, Lock, Eye, EyeOff, ShieldCheck, HelpCircle, Info, Activity } from 'lucide-react';

interface LoginPageProps {
  onLogin: (payload: { email: string; hospitalId: string; password: string }) => Promise<void>;
}

export default function LoginPage({ onLogin }: LoginPageProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [hospitalId, setHospitalId] = useState('HOSP_A');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setIsSubmitting(true);

    try {
      await onLogin({
        email: email.trim().toLowerCase(),
        hospitalId: hospitalId.trim().toUpperCase(),
        password,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Authentification échouée';
      setLoginError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] flex flex-col font-sans">
      <header className="p-6 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <Activity className="text-blue-600 w-6 h-6" />
          <span className="text-xl font-bold text-[#1e40af]">Chouayakh Clinical</span>
        </div>
        <div className="flex gap-4 text-gray-500">
          <HelpCircle className="w-5 h-5 cursor-pointer hover:text-gray-700 transition-colors" />
          <Info className="w-5 h-5 cursor-pointer hover:text-gray-700 transition-colors" />
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white w-full max-w-[540px] rounded-[32px] shadow-[0_20px_50px_rgba(0,0,0,0.05)] border border-gray-100 p-12 text-center"
        >
          <div className="w-16 h-16 bg-[#1e40af] rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-blue-100">
            <div className="relative">
              <User className="text-white w-8 h-8" />
              <div className="absolute -top-1 -right-1 w-3 h-3 bg-white rounded-full flex items-center justify-center">
                <div className="w-1.5 h-1.5 bg-[#1e40af] rounded-full" />
              </div>
            </div>
          </div>

          <h1 className="text-3xl font-bold text-[#1e40af] mb-8">Chouayakh Clinical</h1>

          <div className="space-y-2 mb-10">
            <h2 className="text-xl font-bold text-gray-900">Authentification Sécurisée</h2>
            <p className="text-gray-500 text-sm leading-relaxed max-w-[320px] mx-auto">
              Veuillez entrer vos identifiants de praticien pour accéder au portail.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6 text-left">
            <div>
              <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-2 ml-1">
                HOPITAL
              </label>
              <select
                value={hospitalId}
                onChange={(e) => setHospitalId(e.target.value)}
                className="w-full bg-[#e2e8f0] border-none rounded-xl py-4 px-4 text-sm font-medium outline-none focus:ring-2 focus:ring-blue-100 transition-all"
                required
              >
                <option value="HOSP_A">HOSP_A</option>
                <option value="HOSP_B">HOSP_B</option>
                <option value="HOSP_C">HOSP_C</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-2 ml-1">
                ID PRATICIEN OU EMAIL
              </label>
              <div className="relative group">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-blue-600 transition-colors">
                  <User className="w-5 h-5" />
                </div>
                <input 
                  type="text"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. dr.martin@ether.med"
                  className="w-full bg-[#e2e8f0] border-none rounded-xl py-4 pl-12 pr-4 text-sm font-medium placeholder:text-gray-400 outline-none focus:ring-2 focus:ring-blue-100 transition-all"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-2 ml-1">
                MOT DE PASSE
              </label>
              <div className="relative group">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-blue-600 transition-colors">
                  <Lock className="w-5 h-5" />
                </div>
                <input 
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full bg-[#e2e8f0] border-none rounded-xl py-4 pl-12 pr-12 text-sm font-medium placeholder:text-gray-400 outline-none focus:ring-2 focus:ring-blue-100 transition-all"
                  required
                />
                <button 
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <label className="flex items-center gap-3 cursor-pointer group">
                <div className="relative flex items-center justify-center">
                  <input type="checkbox" className="peer sr-only" />
                  <div className="w-5 h-5 border-2 border-gray-200 rounded-md peer-checked:bg-blue-600 peer-checked:border-blue-600 transition-all" />
                  <svg className="absolute w-3 h-3 text-white opacity-0 peer-checked:opacity-100 transition-opacity" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="4">
                    <path d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <span className="text-sm font-medium text-gray-600 group-hover:text-gray-900 transition-colors">Se souvenir de moi</span>
              </label>
              <button type="button" className="text-sm font-bold text-blue-600 hover:text-blue-700 transition-colors">
                Mot de passe oublié ?
              </button>
            </div>

            <button 
              type="submit"
              disabled={isSubmitting}
              className="w-full py-4 bg-[#0066ff] text-white rounded-xl font-bold text-base shadow-lg shadow-blue-100 hover:bg-blue-700 active:scale-[0.98] transition-all duration-200 mt-4 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isSubmitting ? 'Connexion...' : 'Se Connecter'}
            </button>

            {loginError ? (
              <p className="text-sm text-red-600 font-medium">{loginError}</p>
            ) : null}
          </form>

          <div className="mt-10 inline-flex items-center gap-2 px-6 py-3 bg-[#f0fdf4] text-[#166534] rounded-full border border-[#dcfce7]">
            <ShieldCheck className="w-4 h-4" />
            <span className="text-xs font-bold">Environnement de Données Sécurisé (HDS)</span>
          </div>
        </motion.div>
      </main>

      <footer className="p-8 flex flex-col md:flex-row justify-between items-center gap-4 text-[11px] font-medium text-gray-400 border-t border-gray-100">
        <p>© 2026 Chouayakh Clinical. Secure Medical Environment.</p>
        <div className="flex gap-6">
          <button className="hover:text-gray-600 transition-colors">Privacy Policy</button>
          <button className="hover:text-gray-600 transition-colors">Terms of Service</button>
          <button className="hover:text-gray-600 transition-colors">Security Standards</button>
        </div>
      </footer>
    </div>
  );
}