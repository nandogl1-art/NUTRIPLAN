import { useState } from 'react';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Plus, Trash2, Save, Utensils } from 'lucide-react';
import { toast } from 'sonner';
import { FoodItem, Meal } from '@/types';

interface DietBuilderProps {
  patientId: string;
  nutritionistId: string;
  onComplete: () => void;
  onCancel: () => void;
}

export function DietBuilder({ patientId, nutritionistId, onComplete, onCancel }: DietBuilderProps) {
  const [dietName, setDietName] = useState('Dieta Personalizada');
  const [meals, setMeals] = useState<Partial<Meal>[]>([
    { name: 'Café da Manhã', time: '08:00', foods: [{ name: '', quantity: '', unit: '' }] }
  ]);
  const [loading, setLoading] = useState(false);

  const addMeal = () => {
    setMeals([...meals, { name: '', time: '12:00', foods: [{ name: '', quantity: '', unit: '' }] }]);
  };

  const removeMeal = (index: number) => {
    setMeals(meals.filter((_, i) => i !== index));
  };

  const addFood = (mealIndex: number) => {
    const newMeals = [...meals];
    newMeals[mealIndex].foods = [...(newMeals[mealIndex].foods || []), { name: '', quantity: '', unit: '' }];
    setMeals(newMeals);
  };

  const removeFood = (mealIndex: number, foodIndex: number) => {
    const newMeals = [...meals];
    newMeals[mealIndex].foods = newMeals[mealIndex].foods?.filter((_, i) => i !== foodIndex);
    setMeals(newMeals);
  };

  const updateMeal = (index: number, field: string, value: string) => {
    const newMeals = [...meals];
    (newMeals[index] as any)[field] = value;
    setMeals(newMeals);
  };

  const updateFood = (mealIndex: number, foodIndex: number, field: string, value: string) => {
    const newMeals = [...meals];
    if (newMeals[mealIndex].foods) {
      (newMeals[mealIndex].foods![foodIndex] as any)[field] = value;
    }
    setMeals(newMeals);
  };

  const saveDiet = async () => {
    setLoading(true);
    try {
      // 1. Create Diet
      const dietRef = await addDoc(collection(db, 'diets'), {
        name: dietName,
        patientId,
        nutritionistId,
        active: true,
        createdAt: new Date().toISOString()
      });

      // 2. Create Meals
      for (const meal of meals) {
        await addDoc(collection(db, 'meals'), {
          ...meal,
          dietId: dietRef.id,
          patientId,
          nutritionistId
        });
      }

      toast.success('Dieta salva com sucesso!');
      onComplete();
    } catch (error) {
      toast.error('Erro ao salvar dieta');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Nova Dieta</CardTitle>
          <div className="space-y-2 mt-4">
            <Label>Nome da Dieta</Label>
            <Input value={dietName} onChange={(e) => setDietName(e.target.value)} placeholder="Ex: Dieta de Definição" />
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {meals.map((meal, mIndex) => (
            <Card key={mIndex} className="bg-muted/30 border-dashed">
              <CardHeader className="flex flex-row items-center justify-between py-3">
                <div className="flex gap-4 flex-1">
                  <div className="flex-1 space-y-1">
                    <Label className="text-xs">Refeição</Label>
                    <Input 
                      value={meal.name} 
                      onChange={(e) => updateMeal(mIndex, 'name', e.target.value)} 
                      placeholder="Nome da refeição"
                      className="h-8"
                    />
                  </div>
                  <div className="w-24 space-y-1">
                    <Label className="text-xs">Horário</Label>
                    <Input 
                      type="time" 
                      value={meal.time} 
                      onChange={(e) => updateMeal(mIndex, 'time', e.target.value)} 
                      className="h-8"
                    />
                  </div>
                </div>
                <Button variant="ghost" size="icon" onClick={() => removeMeal(mIndex)} className="text-destructive mt-4">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </CardHeader>
              <CardContent className="space-y-2">
                <Label className="text-xs">Alimentos</Label>
                {meal.foods?.map((food, fIndex) => (
                  <div key={fIndex} className="flex gap-2 items-center">
                    <Input 
                      placeholder="Alimento" 
                      value={food.name} 
                      onChange={(e) => updateFood(mIndex, fIndex, 'name', e.target.value)}
                      className="flex-1 h-8"
                    />
                    <Input 
                      placeholder="Qtd" 
                      value={food.quantity} 
                      onChange={(e) => updateFood(mIndex, fIndex, 'quantity', e.target.value)}
                      className="w-16 h-8"
                    />
                    <Input 
                      placeholder="Un" 
                      value={food.unit} 
                      onChange={(e) => updateFood(mIndex, fIndex, 'unit', e.target.value)}
                      className="w-16 h-8"
                    />
                    <Button variant="ghost" size="icon" onClick={() => removeFood(mIndex, fIndex)} className="h-8 w-8">
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                ))}
                <Button variant="outline" size="sm" onClick={() => addFood(mIndex)} className="w-full h-8 mt-2">
                  <Plus className="h-3 w-3 mr-1" /> Add Alimento
                </Button>
              </CardContent>
            </Card>
          ))}
          <Button variant="outline" onClick={addMeal} className="w-full border-dashed border-2 h-14">
            <Utensils className="mr-2 h-4 w-4" /> Adicionar Refeição
          </Button>
        </CardContent>
        <CardFooter className="flex justify-between gap-4 border-t pt-6 mt-6">
          <Button variant="outline" onClick={onCancel} className="flex-1">Cancelar</Button>
          <Button onClick={saveDiet} className="flex-1 gradient-green" disabled={loading}>
            <Save className="mr-2 h-4 w-4" /> {loading ? 'Salvando...' : 'Salvar Dieta'}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
