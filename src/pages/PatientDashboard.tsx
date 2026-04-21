import React, { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, doc, updateDoc, setDoc, orderBy, limit, addDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';
import { Meal, MealLog, ProgressEntry, Diet } from '@/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  CheckCircle2, Circle, Clock, Utensils, TrendingUp, 
  Calendar, Scale, ChevronRight, User as UserIcon, 
  Bell, History, Activity, Ruler, Target, Camera
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Progress } from '@/components/ui/progress';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, 
  Tooltip, ResponsiveContainer, AreaChart, Area 
} from 'recharts';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function PatientDashboard() {
  const { user, profile } = useAuth();
  const [activeTab, setActiveTab] = useState('today');
  const [meals, setMeals] = useState<Meal[]>([]);
  const [diets, setDiets] = useState<Diet[]>([]);
  const [logs, setLogs] = useState<Record<string, MealLog>>({});
  const [progress, setProgress] = useState<ProgressEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isWeightOpen, setIsWeightOpen] = useState(false);
  
  // Form states
  const [newWeight, setNewWeight] = useState('');
  const [editHeight, setEditHeight] = useState(profile?.height?.toString() || '');
  const [editCurrentWeight, setEditCurrentWeight] = useState(profile?.currentWeight?.toString() || '');
  const [editTargetWeight, setEditTargetWeight] = useState(profile?.targetWeight?.toString() || '');
  const [editBirthDate, setEditBirthDate] = useState(profile?.birthDate || '');
  const [editPhotoURL, setEditPhotoURL] = useState(profile?.photoURL || '');

  // Update edit states when profile loads
  useEffect(() => {
    if (profile) {
      setEditHeight(profile.height?.toString() || '');
      setEditCurrentWeight(profile.currentWeight?.toString() || '');
      setEditTargetWeight(profile.targetWeight?.toString() || '');
      setEditBirthDate(profile.birthDate || '');
      setEditPhotoURL(profile.photoURL || '');
    }
  }, [profile]);

  const today = format(new Date(), 'yyyy-MM-dd');

  useEffect(() => {
    if (!user) return;

    // Fetch all diets for patient
    const dietsQuery = query(
      collection(db, 'diets'),
      where('patientId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribeDiets = onSnapshot(dietsQuery, (snapshot) => {
      const dData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Diet));
      setDiets(dData);
      
      const activeDiet = dData.find(d => d.active);
      if (activeDiet) {
        const mealsQuery = query(
          collection(db, 'meals'), 
          where('dietId', '==', activeDiet.id),
          where('patientId', '==', user.uid)
        );
        
        onSnapshot(mealsQuery, (mealSnapshot) => {
          const mData = mealSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Meal));
          mData.sort((a, b) => a.time.localeCompare(b.time));
          setMeals(mData);
        });
      }

      // Fetch today's logs
      const logsQuery = query(
        collection(db, 'mealLogs'),
        where('patientId', '==', user.uid),
        where('date', '==', today)
      );

      onSnapshot(logsQuery, (logSnapshot) => {
        const lData: Record<string, MealLog> = {};
        logSnapshot.docs.forEach(doc => {
          const log = doc.data() as MealLog;
          lData[log.mealId] = { ...log, id: doc.id };
        });
        setLogs(lData);
      });

      // Fetch progress history
      const progressQuery = query(
        collection(db, 'progress'),
        where('patientId', '==', user.uid),
        orderBy('date', 'asc'),
        limit(20)
      );

      onSnapshot(progressQuery, (progressSnapshot) => {
        const pData = progressSnapshot.docs.map(doc => ({ 
          id: doc.id, 
          ...doc.data(),
          // Format date for chart
          formattedDate: format(new Date(doc.data().date), 'dd/MM')
        } as any));
        setProgress(pData);
        setLoading(false);
      });
    });

    return () => unsubscribeDiets();
  }, [user, today]);

  const toggleMeal = async (mealId: string) => {
    try {
      const existingLog = logs[mealId];
      if (existingLog) {
        await updateDoc(doc(db, 'mealLogs', existingLog.id), {
          completed: !existingLog.completed,
          completedAt: !existingLog.completed ? new Date().toISOString() : null
        });
      } else {
        const newLogRef = doc(collection(db, 'mealLogs'));
        await setDoc(newLogRef, {
          patientId: user?.uid,
          mealId: mealId,
          date: today,
          completed: true,
          completedAt: new Date().toISOString()
        });
      }
      toast.success('Status da refeição atualizado!');
    } catch (error) {
      toast.error('Erro ao atualizar refeição');
    }
  };

  const handleUpdateProfile = async () => {
    if (!user) return;
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        height: Number(editHeight),
        currentWeight: Number(editCurrentWeight),
        targetWeight: Number(editTargetWeight),
        birthDate: editBirthDate,
        photoURL: editPhotoURL
      });
      toast.success('Perfil atualizado com sucesso!');
      setIsProfileOpen(false);
    } catch (error) {
      toast.error('Erro ao atualizar perfil');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        toast.error('A imagem deve ter menos de 5MB');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setEditPhotoURL(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAddProgress = async () => {
    if (!user || !newWeight) return;
    try {
      await addDoc(collection(db, 'progress'), {
        patientId: user.uid,
        nutritionistId: profile?.nutritionistId || 'system',
        weight: Number(newWeight),
        date: new Date().toISOString(),
        notes: 'Atualização manual pelo paciente'
      });
      
      // Update current weight in profile too
      await updateDoc(doc(db, 'users', user.uid), {
        currentWeight: Number(newWeight)
      });

      toast.success('Peso registrado com sucesso!');
      setNewWeight('');
      setIsWeightOpen(false);
    } catch (error) {
      toast.error('Erro ao registrar peso');
    }
  };

  const completedCount = Object.values(logs).filter((l: MealLog) => l.completed).length;
  const progressPercent = meals.length > 0 ? (completedCount / meals.length) * 100 : 0;

  if (loading) {
    return (
      <div className="flex h-[80vh] items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-muted-foreground animate-pulse">Carregando seus dados...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-24">
      <header className="flex items-center justify-between">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold tracking-tight">Olá, {user?.displayName?.split(' ')[0]}!</h2>
          <p className="text-sm text-muted-foreground">Foco na sua saúde hoje.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" className="rounded-full h-10 w-10 border border-primary/10 shadow-inner overflow-hidden" onClick={() => setIsProfileOpen(true)}>
            {profile?.photoURL ? (
              <img src={profile.photoURL} alt={profile.name} className="h-full w-full object-cover" referrerPolicy="no-referrer" />
            ) : (
              <UserIcon className="h-5 w-5 text-primary" />
            )}
          </Button>
        </div>
      </header>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-4 h-12 glass-card border-primary/20 bg-primary/5 p-1 rounded-xl">
          <TabsTrigger value="today" className="gap-2 rounded-lg data-[state=active]:bg-primary data-[state=active]:text-white transition-all shadow-sm group">
            <Activity className="h-4 w-4 text-primary group-data-[state=active]:text-inherit" /> Hoje
          </TabsTrigger>
          <TabsTrigger value="diets" className="gap-2 rounded-lg data-[state=active]:bg-primary data-[state=active]:text-white transition-all shadow-sm group">
            <History className="h-4 w-4 text-primary group-data-[state=active]:text-inherit" /> Dietas
          </TabsTrigger>
          <TabsTrigger value="stats" className="gap-2 rounded-lg data-[state=active]:bg-primary data-[state=active]:text-white transition-all shadow-sm group">
            <TrendingUp className="h-4 w-4 text-primary group-data-[state=active]:text-inherit" /> Stats
          </TabsTrigger>
          <TabsTrigger value="profile" className="gap-2 rounded-lg data-[state=active]:bg-primary data-[state=active]:text-white transition-all shadow-sm group">
            <UserIcon className="h-4 w-4 text-primary group-data-[state=active]:text-inherit" /> Bio
          </TabsTrigger>
        </TabsList>

        <TabsContent value="today" className="space-y-6 mt-4">
          <Card className="relative overflow-hidden border-none shadow-2xl bg-neutral-900 text-white">
            <div className="absolute inset-0 bg-linear-to-br from-primary/30 to-transparent pointer-events-none" />
            <CardHeader className="relative z-10">
              <CardTitle className="text-xl flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-primary" /> Seu Progresso
              </CardTitle>
              <CardDescription className="text-white/70 font-medium">
                Você já concluiu {completedCount} de {meals.length} refeições
              </CardDescription>
            </CardHeader>
            <CardContent className="relative z-10">
              <div className="p-1 bg-primary/20 rounded-full mb-4 border border-primary/30">
                <Progress value={progressPercent} className="h-3 bg-transparent" indicatorClassName="bg-primary shadow-[0_0_15px_rgba(34,197,94,0.6)]" />
              </div>
              <div className="flex justify-between text-[10px] font-black tracking-widest uppercase text-white/90">
                <span className="flex items-center gap-1 bg-white/10 px-2 py-0.5 rounded-full border border-white/10">
                  <Clock className="h-3 w-3" /> {format(new Date(), 'HH:mm')}
                </span>
                <span className="bg-primary/20 text-primary border border-primary/30 px-3 py-0.5 rounded-full font-bold">{Math.round(progressPercent)}%</span>
              </div>
            </CardContent>
          </Card>

          <div className="space-y-4">
            <div className="flex items-center justify-between px-1">
              <h3 className="font-semibold flex items-center gap-2">
                <Utensils className="h-4 w-4 text-primary" /> Refeições de Hoje
              </h3>
              <Badge variant="outline" className="border-primary/20 text-primary">
                {format(new Date(), "dd 'de' MMM", { locale: ptBR })}
              </Badge>
            </div>

            {meals.length === 0 ? (
              <Card className="p-12 text-center border-dashed bg-muted/30">
                <div className="flex flex-col items-center gap-2 opacity-40">
                  <History className="h-12 w-12" />
                  <p>Nenhuma dieta ativa no momento.</p>
                </div>
              </Card>
            ) : (
              <div className="grid gap-3">
                {meals.map((meal, idx) => {
                  const isCompleted = logs[meal.id]?.completed;
                  return (
                    <motion.div
                      key={meal.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.05 }}
                    >
                      <Card className={cn(
                        "group relative transition-all border-l-4 overflow-hidden shadow-sm hover:shadow-md",
                        isCompleted ? "border-primary bg-primary/5 opacity-80" : "border-muted bg-card hover:bg-muted/50"
                      )}>
                        <CardHeader className="p-4 flex flex-row items-center gap-4">
                          <Button
                            size="icon"
                            variant={isCompleted ? 'default' : 'outline'}
                            className={`rounded-2xl h-12 w-12 shrink-0 transition-all shadow-md group-hover:scale-105 ${isCompleted ? 'gradient-green shadow-primary/20' : 'bg-background'}`}
                            onClick={() => toggleMeal(meal.id)}
                          >
                            {isCompleted ? <CheckCircle2 className="h-6 w-6" /> : <Circle className="h-6 w-6" />}
                          </Button>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-xs font-bold text-primary flex items-center gap-1">
                                <Clock className="h-3 w-3" /> {meal.time}
                              </span>
                              {isCompleted && (
                                <span className="text-[10px] text-muted-foreground">
                                  Concluída às {format(new Date(logs[meal.id].completedAt!), 'HH:min')}
                                </span>
                              )}
                            </div>
                            <h4 className={`font-bold transition-all truncate ${isCompleted ? 'text-muted-foreground line-through' : 'text-lg'}`}>
                              {meal.name}
                            </h4>
                            <p className="text-xs text-muted-foreground mt-1 truncate">
                              {meal.foods?.map(f => `${f.quantity} ${f.unit} ${f.name}`).join(', ')}
                            </p>
                          </div>
                        </CardHeader>
                        {meal.observations && (
                          <div className="px-4 pb-3">
                            <div className="bg-muted/50 rounded-lg p-2 text-xs text-muted-foreground border border-border/50">
                              <p><span className="font-bold text-primary/70">Instruções:</span> {meal.observations}</p>
                            </div>
                          </div>
                        )}
                      </Card>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="diets" className="mt-4 space-y-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">Histórico de Dietas</h3>
            <Badge variant="secondary">{diets.length} Histórico</Badge>
          </div>
          <div className="grid gap-3">
            {diets.map((diet) => (
              <Card key={diet.id} className={`glass-card hover:border-primary/30 transition-colors ${diet.active ? 'ring-1 ring-primary/30' : ''}`}>
                <CardHeader className="p-4 flex-row items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${diet.active ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}>
                      <History className="h-5 w-5" />
                    </div>
                    <div>
                      <CardTitle className="text-base">{diet.name}</CardTitle>
                      <CardDescription className="text-xs">
                        Início em {format(new Date(diet.createdAt), 'dd MMMM yyyy', { locale: ptBR })}
                      </CardDescription>
                    </div>
                  </div>
                  {diet.active && <Badge className="gradient-green">Ativa</Badge>}
                </CardHeader>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="stats" className="mt-4 space-y-6">
          <Card className="glass-card overflow-hidden">
            <CardHeader className="pb-0">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg">Curva de Peso</CardTitle>
                  <CardDescription>Acompanhe sua evolução capilar e corporal</CardDescription>
                </div>
                <Button size="sm" variant="outline" className="gap-1 h-8" onClick={() => setIsWeightOpen(true)}>
                  <TrendingUp className="h-4 w-4" /> Registrar
                </Button>
              </div>
            </CardHeader>
            <CardContent className="h-[250px] mt-4 px-2">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={progress}>
                  <defs>
                    <linearGradient id="colorWeight" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#22c55e" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#88888820" />
                  <XAxis 
                    dataKey="formattedDate" 
                    stroke="#888" 
                    fontSize={12} 
                    tickLine={false} 
                    axisLine={false} 
                  />
                  <YAxis 
                    stroke="#888" 
                    fontSize={12} 
                    tickLine={false} 
                    axisLine={false} 
                    domain={['dataMin - 2', 'dataMax + 2']}
                  />
                  <Tooltip 
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                    itemStyle={{ color: '#22c55e', fontWeight: 'bold' }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="weight" 
                    stroke="#22c55e" 
                    fillOpacity={1} 
                    fill="url(#colorWeight)" 
                    strokeWidth={3}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <div className="grid grid-cols-2 gap-4">
            <Card className="glass-card pt-6 pb-4 px-4 relative overflow-hidden">
              <div className="absolute -right-4 -bottom-4 opacity-5">
                <Scale className="h-20 w-20" />
              </div>
              <p className="text-xs font-medium text-muted-foreground">Peso Médio</p>
              <h4 className="text-2xl font-bold mt-1 text-primary">
                {progress.length > 0 ? (progress.reduce((acc, curr) => acc + curr.weight, 0) / progress.length).toFixed(1) : '0'} <small className="text-xs">kg</small>
              </h4>
            </Card>
            <Card className="glass-card pt-6 pb-4 px-4 relative overflow-hidden">
               <div className="absolute -right-4 -bottom-4 opacity-5">
                <Target className="h-20 w-20" />
              </div>
              <p className="text-xs font-medium text-muted-foreground">Meta Atual</p>
              <h4 className="text-2xl font-bold mt-1">
                {profile?.targetWeight || '0'} <small className="text-xs">kg</small>
              </h4>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="profile" className="mt-4 space-y-6">
          <div className="flex flex-col items-center gap-2 mb-6">
            <div className="h-24 w-24 rounded-full border-4 border-primary/20 overflow-hidden bg-muted flex items-center justify-center p-0">
              {profile?.photoURL ? (
                <img src={profile.photoURL} alt={profile.name} className="h-full w-full object-cover" referrerPolicy="no-referrer" />
              ) : (
                <div className="h-full w-full flex items-center justify-center text-3xl font-bold text-primary">
                  {user?.displayName?.[0]}
                </div>
              )}
            </div>
            <h3 className="text-xl font-bold">{user?.displayName}</h3>
            <p className="text-sm text-muted-foreground">{user?.email}</p>
          </div>

          <div className="grid gap-4">
            <h4 className="font-semibold flex items-center gap-2 px-1">
              <Activity className="h-4 w-4 text-primary" /> Meus Dados Biométricos
            </h4>
            <div className="grid grid-cols-2 gap-4">
              <div className="glass-card p-4 space-y-1">
                <Label className="text-muted-foreground text-xs">Altura</Label>
                <div className="flex items-center gap-2">
                  <Ruler className="h-4 w-4 text-primary" />
                  <span className="font-bold">{profile?.height || '--'} cm</span>
                </div>
              </div>
              <div className="glass-card p-4 space-y-1">
                <Label className="text-muted-foreground text-xs">Peso Atual</Label>
                <div className="flex items-center gap-2">
                  <Scale className="h-4 w-4 text-primary" />
                  <span className="font-bold">{profile?.currentWeight || '--'} kg</span>
                </div>
              </div>
              <div className="glass-card p-4 space-y-1">
                <Label className="text-muted-foreground text-xs">Meta de Peso</Label>
                <div className="flex items-center gap-2">
                  <Target className="h-4 w-4 text-primary" />
                  <span className="font-bold">{profile?.targetWeight || '--'} kg</span>
                </div>
              </div>
              <div className="glass-card p-4 space-y-1">
                <Label className="text-muted-foreground text-xs">Aniversário</Label>
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-primary" />
                  <span className="font-bold text-xs">{profile?.birthDate ? format(new Date(profile.birthDate), 'dd/MM/yyyy') : '--'}</span>
                </div>
              </div>
            </div>
            <Button variant="outline" className="w-full mt-2 gap-2" onClick={() => setIsProfileOpen(true)}>
              Editar Informações
            </Button>
          </div>
        </TabsContent>
      </Tabs>

      {/* Dialogs */}
      <Dialog open={isProfileOpen} onOpenChange={setIsProfileOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar Perfil</DialogTitle>
            <DialogDescription>Atualize suas informações biométricas para o acompanhamento.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="flex flex-col items-center gap-4 mb-4">
              <div className="relative group cursor-pointer" onClick={() => document.getElementById('photo-upload')?.click()}>
                <div className="h-24 w-24 rounded-full border-4 border-primary/20 overflow-hidden bg-muted flex items-center justify-center">
                  {editPhotoURL ? (
                    <img src={editPhotoURL} alt="Preview" className="h-full w-full object-cover" referrerPolicy="no-referrer" />
                  ) : (
                    <UserIcon className="h-12 w-12 text-muted-foreground" />
                  )}
                </div>
                <div className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <Camera className="h-6 w-6 text-white" />
                </div>
              </div>
              <input 
                id="photo-upload" 
                type="file" 
                accept="image/*" 
                className="hidden" 
                onChange={handleFileChange}
              />
              <p className="text-[10px] text-muted-foreground">Clique para alterar a foto (máx 5MB)</p>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="height">Altura (cm)</Label>
              <Input id="height" type="number" value={editHeight} onChange={e => setEditHeight(e.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="currentWeight">Peso Atual (kg)</Label>
              <Input id="currentWeight" type="number" step="0.1" value={editCurrentWeight} onChange={e => setEditCurrentWeight(e.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="targetWeight">Peso Meta (kg)</Label>
              <Input id="targetWeight" type="number" step="0.1" value={editTargetWeight} onChange={e => setEditTargetWeight(e.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="birth">Data de Nascimento</Label>
              <Input id="birth" type="date" value={editBirthDate} onChange={e => setEditBirthDate(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button onClick={handleUpdateProfile} className="gradient-green w-full">Salvar Alterações</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isWeightOpen} onOpenChange={setIsWeightOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Registrar Novo Peso</DialogTitle>
            <DialogDescription>Como está sua pesagem hoje?</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="newWeight">Peso Atual (kg)</Label>
              <Input value={newWeight} onChange={e => setNewWeight(e.target.value)} type="number" step="0.1" autoFocus placeholder="Ex: 72.5" />
            </div>
          </div>
          <DialogFooter>
            <Button onClick={handleAddProgress} className="gradient-green w-full">Confirmar Registro</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
