import React, { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { Button, buttonVariants } from '@/components/ui/button';
import { WatermelonIcon } from '@/components/Logo';
import { cn } from '@/lib/utils';
import { 
  LogOut, 
  Moon, 
  Sun, 
  User as UserIcon,
  Bell
} from 'lucide-react';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuGroup,
  DropdownMenuItem, 
  DropdownMenuLabel, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

export function AppShell({ children }: { children: React.ReactNode }) {
  const { profile, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [notifications] = useState<any[]>([]); // Future: fetch from Firestore if needed
  const hasNotifications = notifications.length > 0;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="sticky top-0 z-40 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 shadow-sm relative after:absolute after:bottom-0 after:left-0 after:h-[1px] after:w-full after:bg-primary/20 dark:after:bg-primary/40">
        <div className="container flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-3 group cursor-pointer">
            <WatermelonIcon className="h-10 w-10 shadow-2xl transition-transform group-hover:scale-105" />
            <div className="flex items-baseline font-black text-xl tracking-tighter hidden sm:flex">
              <span className="text-foreground">nutr</span>
              <span className="relative inline-block text-foreground">
                i
                <div className="absolute -top-1.5 left-0.5 h-2 w-1.5 bg-primary rounded-[100%_0%_100%_0%] rotate-[15deg]"></div>
              </span>
              <span className="text-primary italic">plan</span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={toggleTheme}>
              {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </Button>
            
            <DropdownMenu>
              <DropdownMenuTrigger className={cn(buttonVariants({ variant: "ghost", size: "icon" }), "relative group rounded-full")}>
                <Bell className="h-5 w-5 transition-transform group-hover:rotate-12" />
                {hasNotifications && (
                  <span className="absolute top-2.5 right-2.5 h-2 w-2 bg-accent rounded-full ring-2 ring-background animate-pulse" />
                )}
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80 p-0 overflow-hidden shadow-2xl border-primary/10">
                <div className="p-4 bg-primary/5 border-b border-primary/10">
                  <h4 className="font-bold text-sm text-primary">Notificações</h4>
                </div>
                <div className="p-10 text-center bg-background">
                  <div className="bg-primary/10 h-16 w-16 rounded-full flex items-center justify-center mx-auto mb-4 border-4 border-background shadow-inner">
                    <Bell className="h-8 w-8 text-primary opacity-50" />
                  </div>
                  <p className="text-sm font-bold text-foreground">Tudo em dia!</p>
                  <p className="text-xs text-muted-foreground mt-2 leading-relaxed">
                    Você não tem novas notificações no momento. <br /> Continue focado no seu plano!
                  </p>
                </div>
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger className="relative flex h-10 w-10 items-center justify-center rounded-full outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-primary/20">
                <Avatar className="h-10 w-10 border border-border/50">
                  <AvatarImage src={profile?.photoURL || ''} />
                  <AvatarFallback className="bg-primary/10 text-primary uppercase font-medium">
                    {profile?.name.substring(0, 2)}
                  </AvatarFallback>
                </Avatar>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56" align="end">
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium leading-none">{profile?.name}</p>
                      <p className="text-xs leading-none text-muted-foreground uppercase">
                        {profile?.role === 'nutritionist' ? 'Nutricionista' : 'Paciente'}
                      </p>
                    </div>
                  </DropdownMenuLabel>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem>
                  <UserIcon className="mr-2 h-4 w-4" />
                  <span>Perfil</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => signOut()}>
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Sair</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <main className="flex-1 container mx-auto px-4 py-8 max-w-6xl">
        {children}
      </main>

      <footer className="border-t py-6 bg-muted/30">
        <div className="container mx-auto px-4 flex flex-col sm:flex-row justify-between items-center gap-4">
          <p className="text-xs text-muted-foreground">
            © 2026 NutriPlan Pro. Todos os direitos reservados.
          </p>
          <div className="flex gap-4 text-xs text-muted-foreground">
            <a href="#" className="hover:text-primary transition-colors">Privacidade</a>
            <a href="#" className="hover:text-primary transition-colors">Termos</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
