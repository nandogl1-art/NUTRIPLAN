import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Apple, Leaf, Lock, Mail, User, ShieldCheck, Eye, EyeOff } from 'lucide-react';
import { signInWithPopup, GoogleAuthProvider, createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { auth, db } from '@/lib/firebase';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { toast } from 'sonner';

export function LandingPage({ initialView = 'auth' }: { initialView?: 'auth' | 'onboarding' }) {
  const [view, setView] = useState<'login' | 'register'>(initialView === 'onboarding' ? 'register' : 'login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [crn, setCrn] = useState('');
  const [role, setRole] = useState<'nutritionist' | 'patient'>('patient');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleGoogleAuth = async () => {
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const user = result.user;
      
      const userRef = doc(db, 'users', user.uid);
      
      // Try to get existing profile safely
      let profileExists = false;
      try {
        const userSnap = await getDoc(userRef);
        profileExists = userSnap.exists();
      } catch (e) {
        console.warn("Could not check if profile exists, assuming new user", e);
      }
      
      if (!profileExists) {
        // Only require CRN if registering as new nutritionist
        if (role === 'nutritionist' && !crn) {
          toast.error('Por favor, preencha o número do CRN antes de continuar com Google.');
          // Don't sign out, just stop here so they can fill CRN and try again
          setLoading(false);
          return;
        }

        const userData: any = {
          uid: user.uid,
          name: user.displayName || 'Sem nome',
          email: user.email,
          role: role,
          createdAt: new Date().toISOString(),
          height: 0,
          currentWeight: 0,
          targetWeight: 0,
          birthDate: '',
        };
        
        if (role === 'nutritionist') {
          userData.crn = crn;
        }

        try {
          await setDoc(userRef, userData);
          toast.success('Conta criada com sucesso!');
        } catch (writeError) {
          console.error("Error creating user profile:", writeError);
          toast.error('Logado com Google, mas erro ao criar perfil. Verifique permissões.');
        }
      } else {
        toast.success('Bem-vindo de volta!');
      }
    } catch (error: any) {
      console.error("Google Auth Error:", error);
      if (error.code !== 'auth/popup-closed-by-user') {
        toast.error('Erro ao entrar com Google: ' + (error.message || 'Desconhecido'));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (view === 'register') {
        const result = await createUserWithEmailAndPassword(auth, email, password);
        const userData: any = {
          uid: result.user.uid,
          name,
          email,
          role,
          createdAt: new Date().toISOString(),
          height: 0,
          currentWeight: 0,
          targetWeight: 0,
          birthDate: '',
        };
        if (role === 'nutritionist') {
          userData.crn = crn;
        }
        await setDoc(doc(db, 'users', result.user.uid), userData);
        toast.success('Conta criada com sucesso!');
      } else {
        await signInWithEmailAndPassword(auth, email, password);
        toast.success('Bem-vindo de volta!');
      }
    } catch (error: any) {
      toast.error(error.message || 'Erro na autenticação');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-background p-4 relative overflow-hidden">
      {/* Background patterns */}
      <div className="absolute top-0 left-0 w-full h-full opacity-5 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-primary blur-[100px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-green-900 blur-[100px]" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md z-10"
      >
        <div className="flex flex-col items-center mb-8 gap-2">
          <div className="h-12 w-12 rounded-2xl bg-primary flex items-center justify-center shadow-lg shadow-primary/20">
            <Leaf className="text-primary-foreground h-7 w-7" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight">NutriPlan <span className="text-primary text-xl uppercase tracking-widest font-black">Pro</span></h1>
          <p className="text-muted-foreground text-center text-sm">
            Gestão profissional de nutrição e dietas.
          </p>
        </div>

        <Card className="glass-card shadow-2xl transition-all duration-500">
          <CardHeader>
            <Tabs value={view} onValueChange={(val: any) => setView(val)} className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="login">Entrar</TabsTrigger>
                <TabsTrigger value="register">Criar Conta</TabsTrigger>
              </TabsList>
            </Tabs>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAuth} className="space-y-4">
              <AnimatePresence mode="wait">
                {view === 'register' && (
                  <motion.div
                    key="name-field"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="space-y-2"
                  >
                    <Label htmlFor="name">Nome Completo</Label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="name"
                        placeholder="João Silva"
                        className="pl-10"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <AnimatePresence mode="wait">
                {view === 'register' && role === 'nutritionist' && (
                  <motion.div
                    key="crn-field"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="space-y-2"
                  >
                    <Label htmlFor="crn">Número do CRN</Label>
                    <div className="relative">
                      <ShieldCheck className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="crn"
                        placeholder="CRN-1/12345"
                        className="pl-10"
                        value={crn}
                        onChange={(e) => setCrn(e.target.value)}
                        required={role === 'nutritionist'}
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="space-y-2">
                <Label htmlFor="email">E-mail</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="exemplo@email.com"
                    className="pl-10"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Senha</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    className="pl-10 pr-10"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {view === 'register' && (
                <div className="space-y-3 pt-2">
                  <Label>Eu sou um:</Label>
                  <div className="grid grid-cols-2 gap-4">
                    <Button
                      type="button"
                      variant={role === 'nutritionist' ? 'default' : 'outline'}
                      className="flex-col h-20 gap-1 border-2 transition-all"
                      onClick={() => setRole('nutritionist')}
                    >
                      <ShieldCheck className="h-5 w-5" />
                      <span className="text-xs">Nutricionista</span>
                    </Button>
                    <Button
                      type="button"
                      variant={role === 'patient' ? 'default' : 'outline'}
                      className="flex-col h-20 gap-1 border-2 transition-all"
                      onClick={() => setRole('patient')}
                    >
                      <User className="h-5 w-5" />
                      <span className="text-xs">Paciente</span>
                    </Button>
                  </div>
                </div>
              )}

              <Button type="submit" className="w-full mt-6 gradient-green hover:opacity-90" disabled={loading}>
                {loading ? 'Processando...' : view === 'login' ? 'Entrar' : 'Começar Agora'}
              </Button>
            </form>

            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-background px-2 text-muted-foreground">Ou continue com</span>
              </div>
            </div>

            <Button variant="outline" type="button" className="w-full" onClick={handleGoogleAuth} disabled={loading}>
              <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24">
                <path
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  fill="#4285F4"
                />
                <path
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  fill="#34A853"
                />
                <path
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  fill="#FBBC05"
                />
                <path
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  fill="#EA4335"
                />
              </svg>
              Google
            </Button>
          </CardContent>
          <CardFooter className="flex flex-col gap-2">
            <p className="text-xs text-center text-muted-foreground px-8">
              Ao continuar, você concorda com nossos Termos de Serviço e Política de Privacidade.
            </p>
          </CardFooter>
        </Card>
      </motion.div>
    </div>
  );
}
