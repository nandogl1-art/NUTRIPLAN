import React, { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, addDoc, doc, getDocs, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/context/AuthContext';
import { UserProfile, Diet } from '@/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Plus, Users, Utensils, TrendingUp, Search, MoreHorizontal, ArrowLeft, User as UserIcon, Camera } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

import { DietBuilder } from '@/components/DietBuilder';

export function NutritionistDashboard() {
  const { user } = useAuth();
  const [patients, setPatients] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [isAddPatientOpen, setIsAddPatientOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [patientEmail, setPatientEmail] = useState('');
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);

  // Profile Edit State
  const [editPhotoURL, setEditPhotoURL] = useState(user?.photoURL || '');

  const handleUpdateProfilePhoto = async () => {
    if (!user) return;
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        photoURL: editPhotoURL
      });
      toast.success('Foto de perfil atualizada!');
      setIsProfileOpen(false);
    } catch (error) {
      toast.error('Erro ao atualizar foto');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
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

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'users'),
      where('role', '==', 'patient'),
      where('nutritionistId', '==', user.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const pData = snapshot.docs.map(doc => doc.data() as UserProfile);
      setPatients(pData);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const handleAddPatient = async () => {
    if (!patientEmail) return;
    try {
      const q = query(collection(db, 'users'), where('email', '==', patientEmail), where('role', '==', 'patient'));
      const snapshot = await getDocs(q);
      
      if (snapshot.empty) {
        toast.error('Paciente não encontrado ou não cadastrado como paciente.');
        return;
      }

      const patientDoc = snapshot.docs[0];
      const patientData = patientDoc.data();
      
      if (patientData.nutritionistId) {
        toast.error('Este paciente já possui um nutricionista vinculado.');
        return;
      }

      await updateDoc(doc(db, 'users', patientDoc.id), {
        nutritionistId: user.uid
      });

      toast.success('Paciente vinculado com sucesso!');
      setIsAddPatientOpen(false);
      setPatientEmail('');
    } catch (error) {
      toast.error('Erro ao adicionar paciente');
    }
  };

  const filteredPatients = patients.filter(p => 
    p.name.toLowerCase().includes(search.toLowerCase()) || 
    p.email.toLowerCase().includes(search.toLowerCase())
  );

  if (selectedPatientId) {
    return (
      <div className="space-y-6">
        <Button variant="ghost" onClick={() => setSelectedPatientId(null)} className="gap-2">
          <ArrowLeft className="h-4 w-4" /> Voltar para Pacientes
        </Button>
        <DietBuilder 
          patientId={selectedPatientId} 
          nutritionistId={user?.uid || ''} 
          onComplete={() => setSelectedPatientId(null)}
          onCancel={() => setSelectedPatientId(null)}
        />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex items-center justify-between w-full md:w-auto">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Painel do Nutricionista</h2>
            <p className="text-muted-foreground">Gerencie seus pacientes e acompanhe o progresso das dietas.</p>
          </div>
          <Button variant="ghost" size="icon" className="rounded-full h-10 w-10 border border-primary/10 md:hidden overflow-hidden" onClick={() => setIsProfileOpen(true)}>
            {user?.photoURL ? (
              <img src={user.photoURL} alt={user.displayName || ''} className="h-full w-full object-cover" referrerPolicy="no-referrer" />
            ) : (
              <UserIcon className="h-5 w-5 text-primary" />
            )}
          </Button>
        </div>
        <div className="flex items-center gap-3 w-full md:w-auto">
          <Button onClick={() => setIsAddPatientOpen(true)} className="gradient-green shadow-lg gap-2 flex-1 md:flex-none">
            <Plus className="h-4 w-4" /> Novo Paciente
          </Button>
          <Button variant="ghost" size="icon" className="rounded-full h-10 w-10 border border-primary/10 hidden md:flex overflow-hidden" onClick={() => setIsProfileOpen(true)}>
            {user?.photoURL ? (
              <img src={user.photoURL} alt={user.displayName || ''} className="h-full w-full object-cover" referrerPolicy="no-referrer" />
            ) : (
              <UserIcon className="h-5 w-5 text-primary" />
            )}
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card className="glass-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total de Pacientes</CardTitle>
            <Users className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{patients.length}</div>
            <p className="text-xs text-muted-foreground">+2 desde o mês passado</p>
          </CardContent>
        </Card>
        <Card className="glass-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Dietas Ativas</CardTitle>
            <Utensils className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">12</div>
            <p className="text-xs text-muted-foreground">85% de conclusão média</p>
          </CardContent>
        </Card>
        <Card className="glass-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Meta Alcançada</CardTitle>
            <TrendingUp className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">65%</div>
            <p className="text-xs text-muted-foreground">Pacientes atingindo peso ideal</p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-none shadow-xl bg-card/60 backdrop-blur-xl">
        <CardHeader>
          <div className="flex items-center justify-between ring-1 ring-border rounded-lg px-3 mb-2 bg-background/50 focus-within:ring-primary border-none shadow-none transition-all">
            <Search className="h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Buscar paciente..." 
              className="border-none focus-visible:ring-0 shadow-none bg-transparent"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <CardTitle>Seus Pacientes</CardTitle>
          <CardDescription>Lista detalhada de pacientes e status atualizado.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {loading ? (
              <p>Carregando pacientes...</p>
            ) : filteredPatients.length === 0 ? (
              <div className="text-center py-10">
                <Users className="h-12 w-12 mx-auto text-muted-foreground opacity-20 mb-4" />
                <p className="text-muted-foreground">Nenhum paciente encontrado.</p>
              </div>
            ) : (
              filteredPatients.map((patient) => (
                <div key={patient.uid} className="flex items-center justify-between p-4 rounded-xl border bg-card hover:bg-accent/10 transition-colors group">
                  <div className="flex items-center gap-4">
                    <Avatar className="h-12 w-12 border-2 border-primary/20">
                      {patient.photoURL ? (
                        <AvatarImage src={patient.photoURL} referrerPolicy="no-referrer" />
                      ) : (
                        <AvatarFallback className="bg-primary/5 text-primary text-lg font-semibold">
                          {patient.name.substring(0, 2).toUpperCase()}
                        </AvatarFallback>
                      )}
                    </Avatar>
                    <div>
                      <h4 className="font-semibold text-lg">{patient.name}</h4>
                      <p className="text-sm text-muted-foreground">{patient.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right hidden sm:block">
                      <div className="flex gap-2">
                        <Badge variant="outline" className="bg-green-500/10 text-green-500 border-green-500/20">Ativo</Badge>
                        <Badge variant="secondary">Hipertrofia</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">Última pesagem: 72kg</p>
                    </div>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={() => setSelectedPatientId(patient.uid)}
                    >
                      <Utensils className="h-5 w-5 text-primary" />
                    </Button>
                    <Button variant="ghost" size="icon" className="rounded-full">
                      <MoreHorizontal className="h-5 w-5" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      <Dialog open={isAddPatientOpen} onOpenChange={setIsAddPatientOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Adicionar Paciente</DialogTitle>
            <DialogDescription>
              Digite o e-mail do paciente para vinculá-lo ao seu acompanhamento.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="email">E-mail do Paciente</Label>
              <Input
                id="email"
                placeholder="paciente@exemplo.com"
                value={patientEmail}
                onChange={(e) => setPatientEmail(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddPatientOpen(false)}>Cancelar</Button>
            <Button onClick={handleAddPatient} className="gradient-green">Vincular</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isProfileOpen} onOpenChange={setIsProfileOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar Perfil</DialogTitle>
            <DialogDescription>Altere sua foto de perfil para personalização.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col items-center gap-4 py-8">
            <div className="relative group cursor-pointer" onClick={() => document.getElementById('nutritionist-photo-upload')?.click()}>
              <div className="h-32 w-32 rounded-full border-4 border-primary/20 overflow-hidden bg-muted flex items-center justify-center">
                {editPhotoURL ? (
                  <img src={editPhotoURL} alt="Preview" className="h-full w-full object-cover" referrerPolicy="no-referrer" />
                ) : (
                  <UserIcon className="h-16 w-16 text-muted-foreground" />
                )}
              </div>
              <div className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <Camera className="h-8 w-8 text-white" />
              </div>
            </div>
            <input 
              id="nutritionist-photo-upload" 
              type="file" 
              accept="image/*" 
              className="hidden" 
              onChange={handleFileChange}
            />
            <p className="text-sm text-muted-foreground">Clique para alterar a foto (máx 5MB)</p>
          </div>
          <DialogFooter>
            <Button onClick={handleUpdateProfilePhoto} className="gradient-green w-full">Salvar Foto de Perfil</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
