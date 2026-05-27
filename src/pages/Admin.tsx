import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Logo } from '@/components/Logo';
import { ThemeToggle } from '@/components/ThemeToggle';
import { LoadingSpinner, PageLoader } from '@/components/ui/LoadingSpinner';
import { AppRole, ROLE_LABELS, Profile } from '@/lib/types';
import { ArrowLeft, Shield, Users, Plus, Trash2, Check } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

interface UserWithRoles extends Profile {
  roles: AppRole[];
}

export default function Admin() {
  const navigate = useNavigate();
  const { hasRole, loading: authLoading, user } = useAuth();
  const [users, setUsers] = useState<UserWithRoles[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState<string | null>(null);
  const [addingRole, setAddingRole] = useState(false);
  const [newRole, setNewRole] = useState<AppRole>('skladnik');

  useEffect(() => {
    if (!authLoading && !hasRole('admin')) {
      navigate('/dashboard');
    }
  }, [authLoading, hasRole, navigate]);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (profilesError) throw profilesError;

      const { data: roles, error: rolesError } = await supabase
        .from('user_roles')
        .select('*');

      if (rolesError) throw rolesError;

      const usersWithRoles = (profiles || []).map((profile: Profile) => ({
        ...profile,
        roles: (roles || [])
          .filter(r => r.user_id === profile.id)
          .map(r => r.role as AppRole),
      }));

      setUsers(usersWithRoles);
    } catch (error) {
      toast.error('Nepodařilo se načíst uživatele');
    } finally {
      setLoading(false);
    }
  };

  const addRole = async (userId: string, role: AppRole) => {
    try {
      const { error } = await supabase
        .from('user_roles')
        .insert({ user_id: userId, role });

      if (error) {
        if (error.message.includes('duplicate')) {
          toast.error('Uživatel již tuto roli má');
        } else {
          throw error;
        }
        return;
      }

      toast.success('Role byla přidána');
      fetchUsers();
      setAddingRole(false);
    } catch (error) {
      toast.error('Nepodařilo se přidat roli');
    }
  };

  const removeRole = async (userId: string, role: AppRole) => {
    if (userId === user?.id && role === 'admin') {
      toast.error('Nemůžete si odebrat roli admin');
      return;
    }

    try {
      const { error } = await supabase
        .from('user_roles')
        .delete()
        .eq('user_id', userId)
        .eq('role', role);

      if (error) throw error;

      toast.success('Role byla odebrána');
      fetchUsers();
    } catch (error) {
      toast.error('Nepodařilo se odebrat roli');
    }
  };

  if (authLoading || loading) {
    return <PageLoader />;
  }

  if (!hasRole('admin')) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-xl border-b border-border">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button onClick={() => navigate('/dashboard')} className="btn-ghost p-2">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <Logo className="h-24 w-auto hidden sm:block" />
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="container mx-auto px-4 py-6 max-w-4xl">
        {/* Header */}
        <div className="flex items-center gap-4 mb-6 animate-fade-in">
          <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center">
            <Shield className="w-7 h-7 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Admin panel</h1>
            <p className="text-muted-foreground">Správa uživatelů a rolí</p>
          </div>
        </div>

        {/* Users List */}
        <div className="glass-card rounded-2xl p-6 animate-fade-in stagger-1" style={{ opacity: 0 }}>
          <div className="flex items-center gap-2 mb-4">
            <Users className="w-5 h-5 text-muted-foreground" />
            <h2 className="font-semibold">Uživatelé ({users.length})</h2>
          </div>

          <div className="space-y-3">
            {users.map((u) => (
              <div
                key={u.id}
                className={cn(
                  'p-4 rounded-xl border transition-all',
                  selectedUser === u.id
                    ? 'border-primary bg-accent'
                    : 'border-border hover:border-primary/30'
                )}
              >
                <div
                  className="flex items-center justify-between cursor-pointer"
                  onClick={() => setSelectedUser(selectedUser === u.id ? null : u.id)}
                >
                  <div>
                    <p className="font-medium">{u.full_name}</p>
                    <p className="text-sm text-muted-foreground">{u.email}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {u.roles.length > 0 ? (
                      u.roles.map((role) => (
                        <span
                          key={role}
                          className="px-2 py-1 rounded-lg bg-primary/10 text-primary text-xs font-medium"
                        >
                          {ROLE_LABELS[role]}
                        </span>
                      ))
                    ) : (
                      <span className="px-2 py-1 rounded-lg bg-muted text-muted-foreground text-xs">
                        Bez role
                      </span>
                    )}
                  </div>
                </div>

                {/* Expanded Role Management */}
                {selectedUser === u.id && (
                  <div className="mt-4 pt-4 border-t border-border animate-fade-in">
                    <p className="text-sm font-medium mb-3">Správa rolí</p>
                    <div className="flex flex-wrap gap-2">
                      {u.roles.map((role) => (
                        <button
                          key={role}
                          onClick={() => removeRole(u.id, role)}
                          className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-destructive/10 text-destructive text-sm hover:bg-destructive/20 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          {ROLE_LABELS[role]}
                        </button>
                      ))}

                      {addingRole && selectedUser === u.id ? (
                        <div className="flex items-center gap-2">
                          <select
                            value={newRole}
                            onChange={(e) => setNewRole(e.target.value as AppRole)}
                            className="input-field py-1.5 pr-8"
                          >
                            {(['admin', 'skladnik', 'vyrobce', 'finalni_skladnik'] as AppRole[])
                              .filter((r) => !u.roles.includes(r))
                              .map((role) => (
                                <option key={role} value={role}>
                                  {ROLE_LABELS[role]}
                                </option>
                              ))}
                          </select>
                          <button
                            onClick={() => addRole(u.id, newRole)}
                            className="p-1.5 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setAddingRole(false)}
                            className="p-1.5 rounded-lg bg-secondary hover:bg-secondary/80"
                          >
                            ✕
                          </button>
                        </div>
                      ) : (
                        u.roles.length < 4 && (
                          <button
                            onClick={() => {
                              setAddingRole(true);
                              const available = (['admin', 'skladnik', 'vyrobce', 'finalni_skladnik'] as AppRole[])
                                .filter((r) => !u.roles.includes(r));
                              if (available.length > 0) {
                                setNewRole(available[0]);
                              }
                            }}
                            className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary/10 text-primary text-sm hover:bg-primary/20 transition-colors"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            Přidat roli
                          </button>
                        )
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
