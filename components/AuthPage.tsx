
import React, { useState, useEffect } from 'react';
import { Heart, Loader2, ArrowRight, Lock, Mail, User, AlertCircle, Info } from 'lucide-react';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  updateProfile, 
  sendPasswordResetEmail, 
  signInWithPopup,
  AuthProvider
} from 'firebase/auth';
import { 
  auth, 
  isConfigured, 
  googleProvider, 
  facebookProvider, 
  twitterProvider, 
  appleProvider 
} from '../services/firebase';

interface AuthPageProps {
  onLogin: (user: any) => void;
}

const SCROLLING_WORDS = [
  "Ibom AI  •  Soso  •  Abadie  •  Dakkada  •  Uyai  •  Emem  •  Idara",
  "Akwa Ibom  •  Land of Promise  •  Orange  •  Green  •  White",
  "Afang  •  Edikang Ikong  •  Ekpang Nkukwo  •  Atama  •  Cuisine",
  "Ibibio  •  Annang  •  Oron  •  Eket  •  Ibeno  •  Ikot Abasi  •  Ukanafun",
  "Nest of Champions  •  Raffia City  •  Oron Nation  •  Eket Coastal",
  "Innovation  •  Technology  •  Future  •  Smart State  •  Ibom AI"
];

const BACKGROUND_IMAGES = [
  "https://images.unsplash.com/photo-1534234828563-0259b3520df9?q=80&w=2000&auto=format&fit=crop", 
  "https://images.unsplash.com/photo-1556609894-32e69b596954?q=80&w=2000&auto=format&fit=crop", 
  "https://images.unsplash.com/photo-1487466365202-1afdb86c764e?q=80&w=2000&auto=format&fit=crop", 
  "https://images.unsplash.com/photo-1545558014-8692077e9b5c?q=80&w=2000&auto=format&fit=crop"  
];

// Brand Icons
const GoogleIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" xmlns="http://www.w3.org/2000/svg">
    <g transform="matrix(1, 0, 0, 1, 27.009001, -39.238998)">
      <path fill="#4285F4" d="M -3.264 51.509 C -3.264 50.719 -3.334 49.969 -3.454 49.239 L -14.754 49.239 L -14.754 53.749 L -8.284 53.749 C -8.574 55.229 -9.424 56.479 -10.684 57.329 L -10.684 60.329 L -6.824 60.329 C -4.564 58.239 -3.264 55.159 -3.264 51.509 Z" />
      <path fill="#34A853" d="M -14.754 63.239 C -11.514 63.239 -8.804 62.159 -6.824 60.329 L -10.684 57.329 C -11.764 58.049 -13.134 58.489 -14.754 58.489 C -17.884 58.489 -20.534 56.379 -21.484 53.529 L -25.464 53.529 L -25.464 56.619 C -23.494 60.539 -19.444 63.239 -14.754 63.239 Z" />
      <path fill="#FBBC05" d="M -21.484 53.529 C -21.734 52.809 -21.864 52.039 -21.864 51.239 C -21.864 50.439 -21.724 49.669 -21.484 48.949 L -21.484 45.859 L -25.464 45.859 C -26.284 47.479 -26.754 49.299 -26.754 51.239 C -26.754 53.179 -26.284 54.999 -25.464 56.619 L -21.484 53.529 Z" />
      <path fill="#EA4335" d="M -14.754 43.989 C -12.984 43.989 -11.404 44.599 -10.154 45.799 L -6.734 42.379 C -8.804 40.449 -11.514 39.239 -14.754 39.239 C -19.444 39.239 -23.494 41.939 -25.464 45.859 L -21.484 48.949 C -20.534 46.099 -17.884 43.989 -14.754 43.989 Z" />
    </g>
  </svg>
);

const FacebookIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" xmlns="http://www.w3.org/2000/svg" fill="currentColor">
    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
  </svg>
);

const AppleIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" xmlns="http://www.w3.org/2000/svg" fill="currentColor">
    <path d="M17.05 20.28c-.98.95-2.05.88-3.08.4-.92-.42-2.1-.44-3.22.05-1.15.52-2.33.43-3.08-.34C6.2 18.82 4.07 14.54 5.95 10.9c.92-1.78 2.62-2.9 4.36-2.94 1.13-.02 2.19.72 2.91.73.69 0 2-.94 3.49-.82 2.3.2 3.5 1.57 3.96 2.37-3.46 1.73-2.9 6.2 1.05 7.82-.68 1.4-1.57 2.76-2.67 3.86l.01-.01zM15.42 5.16c-.25-2.07 1.62-3.8 3.56-4.16.27 2.22-1.92 4.1-3.56 4.16z"/>
  </svg>
);

const XIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" xmlns="http://www.w3.org/2000/svg" fill="currentColor">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
  </svg>
);

export const AuthPage: React.FC<AuthPageProps> = ({ onLogin }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [bgIndex, setBgIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setBgIndex((prev) => (prev + 1) % BACKGROUND_IMAGES.length);
    }, 5000); 
    return () => clearInterval(interval);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccessMsg(null);

    if (!isConfigured) {
        setError("Missing API Configuration. Please set VITE_FIREBASE_* environment variables.");
        setLoading(false);
        return;
    }

    if (!auth) {
        setError("Authentication service not initialized.");
        setLoading(false);
        return;
    }

    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(userCredential.user, {
          displayName: displayName || email.split('@')[0]
        });
      }
    } catch (err: any) {
      console.error(err);
      let msg = "An error occurred.";
      if (err.code === 'auth/invalid-email') msg = "Invalid email address.";
      if (err.code === 'auth/user-disabled') msg = "User account disabled.";
      if (err.code === 'auth/user-not-found') msg = "No account found with this email.";
      if (err.code === 'auth/wrong-password') msg = "Incorrect password.";
      if (err.code === 'auth/email-already-in-use') msg = "Email already in use.";
      if (err.code === 'auth/weak-password') msg = "Password should be at least 6 characters.";
      if (err.code === 'auth/invalid-credential') msg = "Invalid credentials provided.";
      setError(msg);
      setLoading(false);
    }
  };

  const handleSocialLogin = async (provider: AuthProvider | null, name: string) => {
    if (!isConfigured) {
        setError("Missing API Configuration. Please set VITE_FIREBASE_* environment variables.");
        return;
    }

    if (!auth || !provider) {
        setError(`${name} sign-in is not configured.`);
        return;
    }

    setLoading(true);
    setError(null);

    try {
        await signInWithPopup(auth, provider);
    } catch (err: any) {
        console.error("Social login error:", err);
        let msg = `Failed to sign in with ${name}.`;
        if (err.code === 'auth/account-exists-with-different-credential') {
             msg = "An account already exists with the same email address but different sign-in credentials.";
        } else if (err.code === 'auth/popup-closed-by-user') {
             msg = "Sign-in cancelled.";
        }
        setError(msg);
        setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!auth) return;
    if (!email) {
      setError("Please enter your email address above to reset your password.");
      return;
    }
    
    setLoading(true);
    try {
      await sendPasswordResetEmail(auth, email);
      setSuccessMsg("Password reset email sent! Check your inbox.");
      setError(null);
    } catch (err: any) {
      setError("Failed to send reset email. Verify the email is correct.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-dark-bg flex flex-col justify-center items-center p-4 relative overflow-hidden">
      
      {/* Dynamic Background Images Layer */}
      <div className="absolute inset-0 z-0 overflow-hidden">
         {BACKGROUND_IMAGES.map((img, index) => (
            <img 
              key={index}
              src={img}
              alt="Background"
              className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-[2000ms] ease-in-out ${index === bgIndex ? 'opacity-30 scale-105' : 'opacity-0 scale-100'}`}
            />
         ))}
         <div className="absolute inset-0 bg-black/70 backdrop-blur-[1px]"></div>
      </div>

      {/* Marquee Background Animation */}
      <div className="absolute inset-0 z-0 flex flex-col justify-between overflow-hidden opacity-20 pointer-events-none select-none py-4">
        {SCROLLING_WORDS.map((rowText, i) => (
          <div key={i} className="relative flex whitespace-nowrap overflow-hidden">
             <div className={`text-7xl md:text-9xl font-black uppercase tracking-widest text-white/10 ${i % 2 === 0 ? 'animate-marquee' : 'animate-marquee-reverse'}`}>
               {rowText} &nbsp; • &nbsp; {rowText} &nbsp; • &nbsp; 
             </div>
          </div>
        ))}
      </div>

      {/* Auth Card */}
      <div className="w-full max-w-md bg-black/40 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/10 z-10 overflow-hidden animate-fade-in-up ring-1 ring-white/5">
        
        <div className="p-8 pb-6 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-dark-surface/50 to-black/50 border border-white/10 mb-6 shadow-lg shadow-orange-900/10 hover:shadow-orange-900/20 transition-all duration-300 transform hover:-translate-y-1 backdrop-blur-sm">
            <Heart className="fill-akwa-orange text-akwa-orange animate-pulse-slow drop-shadow-sm" size={32} />
          </div>
          
          <h1 className="text-3xl font-bold text-white tracking-tight mb-2 drop-shadow-sm">
            {isLogin ? 'Welcome Back' : 'Join Ibom AI'}
          </h1>
          <p className="text-gray-300 text-sm font-medium">
            {isLogin 
              ? 'Your culturally intelligent companion awaits.' 
              : 'Create an account to start your journey.'}
          </p>
        </div>

        {/* Feedback Messages */}
        {error && (
          <div className="mx-8 mb-4 p-3 bg-red-900/40 backdrop-blur-md border border-red-800/50 rounded-lg flex items-start gap-2 text-red-200 text-xs shadow-sm">
            <AlertCircle size={16} className="mt-0.5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}
        
        {successMsg && (
          <div className="mx-8 mb-4 p-3 bg-green-900/40 backdrop-blur-md border border-green-800/50 rounded-lg flex items-start gap-2 text-green-200 text-xs shadow-sm">
            <Heart size={16} className="mt-0.5 flex-shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Social Login Buttons */}
        <div className="px-8 pb-4 grid grid-cols-4 gap-3">
            <button 
                onClick={() => handleSocialLogin(googleProvider, 'Google')}
                className="flex items-center justify-center p-3 bg-white hover:bg-gray-200 rounded-xl transition-colors shadow-lg shadow-black/20"
                title="Continue with Google"
            >
                <GoogleIcon />
            </button>
            <button 
                onClick={() => handleSocialLogin(facebookProvider, 'Facebook')}
                className="flex items-center justify-center p-3 bg-[#1877F2] hover:bg-[#166fe5] rounded-xl transition-colors shadow-lg shadow-black/20 text-white"
                title="Continue with Facebook"
            >
                <FacebookIcon />
            </button>
            <button 
                onClick={() => handleSocialLogin(appleProvider, 'Apple')}
                className="flex items-center justify-center p-3 bg-white text-black hover:bg-gray-200 rounded-xl transition-colors shadow-lg shadow-black/20"
                title="Continue with Apple"
            >
                <AppleIcon />
            </button>
            <button 
                onClick={() => handleSocialLogin(twitterProvider, 'X')}
                className="flex items-center justify-center p-3 bg-black text-white hover:bg-gray-900 border border-white/20 rounded-xl transition-colors shadow-lg shadow-black/20"
                title="Continue with X"
            >
                <XIcon />
            </button>
        </div>

        <div className="px-8 flex items-center gap-3 text-gray-400 text-xs mb-4">
            <div className="h-px bg-white/10 flex-1"></div>
            <span>OR</span>
            <div className="h-px bg-white/10 flex-1"></div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="px-8 pb-8 space-y-5">
          {!isLogin && (
            <div className="space-y-1.5 animate-slide-in" style={{ animationDelay: '0.1s' }}>
              <label className="text-xs font-semibold text-gray-300 ml-1">Full Name</label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400 group-focus-within:text-akwa-orange transition-colors">
                  <User size={18} />
                </div>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full pl-11 pr-4 py-3 rounded-xl bg-black/40 border border-white/10 focus:border-akwa-orange focus:bg-black/60 focus:ring-4 focus:ring-akwa-orange/10 outline-none transition-all text-sm text-white placeholder-gray-500"
                  placeholder="Ubong Bassey"
                />
              </div>
            </div>
          )}

          <div className="space-y-1.5 animate-slide-in" style={{ animationDelay: '0.2s' }}>
            <label className="text-xs font-semibold text-gray-300 ml-1">Email Address</label>
            <div className="relative group">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400 group-focus-within:text-akwa-orange transition-colors">
                <Mail size={18} />
              </div>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-11 pr-4 py-3 rounded-xl bg-black/40 border border-white/10 focus:border-akwa-orange focus:bg-black/60 focus:ring-4 focus:ring-akwa-orange/10 outline-none transition-all text-sm text-white placeholder-gray-500"
                placeholder="you@example.com"
              />
            </div>
          </div>

          <div className="space-y-1.5 animate-slide-in" style={{ animationDelay: '0.3s' }}>
            <div className="flex justify-between items-center ml-1">
              <label className="text-xs font-semibold text-gray-300">Password</label>
              {isLogin && (
                <button 
                  type="button" 
                  onClick={handleForgotPassword}
                  className="text-[10px] text-akwa-orange hover:text-orange-500 font-semibold hover:underline transition-colors"
                >
                  Forgot Password?
                </button>
              )}
            </div>
            <div className="relative group">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400 group-focus-within:text-akwa-orange transition-colors">
                <Lock size={18} />
              </div>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-11 pr-4 py-3 rounded-xl bg-black/40 border border-white/10 focus:border-akwa-orange focus:bg-black/60 focus:ring-4 focus:ring-akwa-orange/10 outline-none transition-all text-sm text-white placeholder-gray-500"
                placeholder="••••••••"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-akwa-orange to-orange-700 hover:to-orange-600 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-orange-900/30 hover:shadow-orange-900/50 transition-all transform active:scale-[0.98] flex items-center justify-center gap-2 mt-4 animate-slide-in border border-white/10"
            style={{ animationDelay: '0.4s' }}
          >
            {loading ? <Loader2 size={20} className="animate-spin" /> : (
              <>
                {isLogin ? 'Sign In' : 'Create Account'}
                <ArrowRight size={18} />
              </>
            )}
          </button>
        </form>

        {/* Footer */}
        <div className="bg-black/30 px-8 py-5 border-t border-white/10 text-center backdrop-blur-md">
          <p className="text-xs text-gray-400">
            {isLogin ? "Don't have an account? " : "Already have an account? "}
            <button
              onClick={() => {
                setIsLogin(!isLogin);
                setError(null);
                setSuccessMsg(null);
                setEmail('');
                setPassword('');
              }}
              className="text-akwa-orange font-bold hover:underline transition-all"
            >
              {isLogin ? "Sign up" : "Log in"}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};
