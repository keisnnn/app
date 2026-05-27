import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Shipment, ShipmentStatus } from '@/lib/types';
import { useAuth } from './useAuth';
import { toast } from 'sonner';

// helper: normalize numeric fields returned from Postgres (numeric often comes back as string)
function normalizeShipment(raw: any): Shipment {
  const round = (val: any) =>
    val !== null && val !== undefined
      ? Math.round((Number(val) + Number.EPSILON) * 1000) / 1000
      : 0;

  return {
    ...raw,
    total_quantity: round(raw?.total_quantity),
    current_quantity: round(raw?.current_quantity),
  } as Shipment;
}

export function useShipments(status?: ShipmentStatus) {
  return useQuery({
    queryKey: ['shipments', status],
    queryFn: async () => {
      let query = supabase
        .from('shipments')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (status) {
        query = query.eq('status', status);
      }

      const { data, error } = await query;
      if (error) throw error;
      // normalize numeric fields (in case Postgres numeric is returned as string)
      return (data || []).map(normalizeShipment) as Shipment[];
    },
  });
}

export function useShipment(id: string | undefined) {
  return useQuery({
    queryKey: ['shipment', id],
    queryFn: async () => {
      if (!id) return null;

      // 1) Zásilka
      const { data: shipmentRaw, error } = await supabase
        .from('shipments')
        .select('*')
        .eq('id', id)
        .maybeSingle();

      if (error) {
        console.error('useShipment: error fetching shipment:', error);
        throw error;
      }
      if (!shipmentRaw) {
        console.debug('useShipment: shipment not found for id=', id);
        return null;
      }

      const shipment = normalizeShipment(shipmentRaw);

      // 2) Načteme všechny logy pro tuto zásilku (chronologicky)
      let logs: any[] = [];
      try {
        const { data: logsRaw, error: logsError } = await supabase
          .from('shipment_logs')
          .select('id, performed_by, performed_at, action, new_status, old_status, old_data, new_data')
          .eq('shipment_id', id)
          .order('performed_at', { ascending: true });

        if (logsError) {
          console.warn('useShipment: error fetching shipment_logs (falling back to empty logs):', logsError);
          logs = [];
        } else {
          logs = (logsRaw || []).map((l: any) => ({
            id: l.id,
            performed_by: l.performed_by,
            performed_at: l.performed_at,
            action: l.action,
            new_status: l.new_status,
            old_status: l.old_status,
            old_data: l.old_data ?? null,
            new_data: l.new_data ?? null,
          }));
        }
        console.debug('useShipment: logsRaw:', logs);
      } catch (err) {
        console.error('useShipment: unexpected error when fetching logs (falling back to empty logs):', err);
        logs = [];
      }

      // 3) Unique seznam userIds z performed_by
      const userIds = Array.from(new Set(logs.map(l => l.performed_by).filter(Boolean)));
      console.debug('useShipment: userIds from logs:', userIds);

      // 4) Načteme profily (id, full_name) pro tyto userIds (match podle profiles.id)
      const profileMap: Record<string, { full_name: string | null }> = {};
      if (userIds.length > 0) {
        try {
          const { data: profilesData, error: profilesError } = await supabase
            .from('profiles')
            .select('id, full_name')
            .in('id', userIds);

          if (profilesError) {
            console.warn('useShipment: error fetching profiles for log users:', profilesError);
          } else {
            (profilesData || []).forEach((p: any) => {
              profileMap[p.id] = { full_name: p.full_name ?? null };
            });
          }
          console.debug('useShipment: profilesData:', profilesData);
        } catch (err) {
          console.error('useShipment: unexpected error fetching profiles:', err);
        }
      }

      // 5) Načteme role z user_roles pro tyto userIds a vybereme nejnovější roli pro každého uživatele
      const roleMap: Record<string, string | null> = {};
      if (userIds.length > 0) {
        try {
          const { data: rolesData, error: rolesError } = await supabase
            .from('user_roles')
            .select('user_id, role, created_at')
            .in('user_id', userIds)
            .order('created_at', { ascending: true });

          if (rolesError) {
            console.warn('useShipment: error fetching user_roles for log users:', rolesError);
          } else {
            // keep last (latest) role per user_id (since ordered ascending, last wins)
            (rolesData || []).forEach((r: any) => {
              roleMap[r.user_id] = r.role;
            });
          }
          console.debug('useShipment: rolesData:', rolesData);
        } catch (err) {
          console.error('useShipment: unexpected error fetching user_roles:', err);
        }
      }

      console.debug('useShipment: profileMap:', profileMap, 'roleMap:', roleMap);

      // 6) Napojíme full_name a role do jednotlivých logů
      const enhancedLogs = logs.map(l => {
        const full_name = profileMap[l.performed_by]?.full_name ?? null;
        const role = roleMap[l.performed_by] ?? null;
        return {
          ...l,
          full_name,
          role,
        };
      });

      console.debug('useShipment: enhancedLogs final:', enhancedLogs);

      return {
        ...shipment,
        logs: enhancedLogs,
      };
    },
    enabled: !!id,
  });
}

export function useCreateShipment() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (data: {
      product_name: string;
      total_quantity: number;
      current_quantity?: number;
      unit?: string;
      notes?: string;
    }) => {
      const payload = {
        p_product_name: data.product_name,
        p_total_quantity: data.total_quantity,
        p_current_quantity: data.current_quantity ?? data.total_quantity,
        p_unit: data.unit ?? 'kg',
        p_notes: data.notes ?? null,
        p_created_by: user?.id ?? null,
        p_status: 'warehouse',
      };

      const { data: rpcData, error } = await supabase.rpc('create_shipment', payload);
      if (error) throw error;

      // rpc returns table row(s). Supabase may wrap it; handle accordingly:
      const created = Array.isArray(rpcData) ? rpcData[0] : rpcData;
      return normalizeShipment(created);
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['shipments'] });
      queryClient.invalidateQueries({ queryKey: ['shipment', (data as any)?.id] });
      toast.success('Zásilka byla vytvořena');
    },
    onError: (error: Error) => {
      toast.error(`Chyba: ${error.message}`);
    },
  });
}

export function useUpdateShipment() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ id, ...data }: Partial<Shipment> & { id: string }) => {
      const { data: oldShipmentRaw } = await supabase
        .from('shipments')
        .select('*')
        .eq('id', id)
        .single();

      const oldShipment = oldShipmentRaw ? normalizeShipment(oldShipmentRaw) : null;

      const { data: shipmentRaw, error } = await supabase
        .from('shipments')
        .update(data)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;

      const shipment = normalizeShipment(shipmentRaw);

      await supabase.from('shipment_logs').insert({
        shipment_id: id,
        action: 'UPDATE',
        old_status: oldShipment?.status ?? null,
        new_status: shipment.status,
        old_data: oldShipment,
        new_data: shipment,
        performed_by: user?.id,
      });

      return shipment as Shipment;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['shipments'] });
      queryClient.invalidateQueries({ queryKey: ['shipment', data.id] });
      toast.success('Zásilka byla aktualizována');
    },
    onError: (error: Error) => {
      toast.error(`Chyba: ${error.message}`);
    },
  });
}

export function useMoveShipment() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ id, newStatus, amount }: { id: string; newStatus: ShipmentStatus; amount?: number }) => {
      const { data: oldShipmentRaw, error: oldError } = await supabase
        .from('shipments')
        .select('*')
        .eq('id', id)
        .single();

      if (oldError) throw oldError;
      if (!oldShipmentRaw) throw new Error('Zásilka nenalezena');

      const oldShipment = normalizeShipment(oldShipmentRaw);
      const available = Number(oldShipment.current_quantity);
      const moveAmount = typeof amount === 'number' ? amount : available;

      if (moveAmount <= 0) throw new Error('Množství k přesunu musí být větší než 0');
      if (moveAmount > available) throw new Error('Nelze přesunout více, než je aktuálně na skladě');

      const timestampField = `${newStatus}_at`;
      const now = new Date().toISOString();

      // Full move => update original status
      if (Math.abs(moveAmount - available) < 1e-9) {
        const updateData: Record<string, unknown> = {
          status: newStatus,
          [timestampField]: now,
        };

        const { data: shipmentRaw, error } = await supabase
          .from('shipments')
          .update(updateData)
          .eq('id', id)
          .select()
          .single();

        if (error) throw error;
        const shipment = normalizeShipment(shipmentRaw);

        await supabase.from('shipment_logs').insert({
          shipment_id: id,
          action: 'MOVE',
          old_status: oldShipment.status,
          new_status: newStatus,
          old_data: oldShipment,
          new_data: shipment,
          performed_by: user?.id,
        });

        return shipment as Shipment;
      }

      // Partial move -> use RPC create_shipment (atomic, handles unique number)
      const rpcPayload = {
        p_product_name: oldShipment.product_name,
        p_total_quantity: moveAmount,
        p_current_quantity: moveAmount,
        p_unit: oldShipment.unit,
        p_notes: oldShipment.notes,
        p_created_by: user?.id ?? null,
        p_status: newStatus,
      };

      const { data: rpcData, error: rpcError } = await supabase.rpc('create_shipment', rpcPayload);
      if (rpcError) throw rpcError;

      const newShipmentRaw = Array.isArray(rpcData) ? rpcData[0] : rpcData;
      const newShipment = normalizeShipment(newShipmentRaw);

      // Decrement original
      const newCurrent = Number(oldShipment.current_quantity) - moveAmount;
      const { data: updatedOriginalRaw, error: updateError } = await supabase
        .from('shipments')
        .update({ current_quantity: newCurrent })
        .eq('id', id)
        .select()
        .single();

      if (updateError) throw updateError;
      const updatedOriginal = normalizeShipment(updatedOriginalRaw);

      // Log the decrement (creation already logged by RPC)
      await supabase.from('shipment_logs').insert({
        shipment_id: id,
        action: 'MOVE_PART_FROM',
        old_status: oldShipment.status,
        new_status: oldShipment.status,
        old_data: oldShipment,
        new_data: updatedOriginal,
        performed_by: user?.id,
      });

      return newShipment as Shipment;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['shipments'] });
      queryClient.invalidateQueries({ queryKey: ['shipment'] });
      toast.success('Zásilka byla přesunuta');
    },
    onError: (error: Error) => {
      toast.error(`Chyba: ${error.message}`);
    },
  });
}

export function useDeleteShipment() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (id: string) => {
      const { data: oldShipment } = await supabase
        .from('shipments')
        .select('*')
        .eq('id', id)
        .single();

      await supabase.from('shipment_logs').insert({
        shipment_id: id,
        action: 'DELETE',
        old_status: oldShipment?.status,
        old_data: oldShipment,
        performed_by: user?.id,
      });

      const { error } = await supabase
        .from('shipments')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shipments'] });
      toast.success('Zásilka byla smazána');
    },
    onError: (error: Error) => {
      toast.error(`Chyba: ${error.message}`);
    },
  });
}