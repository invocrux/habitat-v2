import { Injectable, signal } from '@angular/core';
import { createClient, RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';
import { environment } from '@env/environment';

export interface RealtimePayload {
  table: string;
  eventType: 'INSERT' | 'UPDATE' | 'DELETE';
  new: Record<string, unknown>;
  old: Record<string, unknown>;
}

@Injectable({ providedIn: 'root' })
export class SupabaseRealtimeService {
  private supabase: SupabaseClient;
  private channel: RealtimeChannel | null = null;

  /** Signal que emite cuando hay cambios en beneficiarios */
  readonly beneficiariosChanged = signal<RealtimePayload | null>(null);

  constructor() {
    this.supabase = createClient(
      environment.SUPABASE_URL,
      environment.SUPABASE_ANON_KEY,
      {
        auth: {
          persistSession: false,    // No guardar sesión (no usamos auth de Supabase)
          autoRefreshToken: false,  // No refrescar token
          detectSessionInUrl: false // No detectar sesión en URL
        }
      }
    );
  }

  /**
   * Suscribe a cambios en la tabla valor_campo_beneficiario.
   * Llama esto cuando el usuario entra a la vista de beneficiarios.
   */
  suscribirACambiosBeneficiarios(proyectoId?: string): void {
    // Si ya hay una suscripción activa, no crear otra
    if (this.channel) {
      console.log('📡 Ya existe una suscripción activa');
      return;
    }

    console.log('📡 Suscribiendo a cambios en valor_campo_beneficiario...');

    this.channel = this.supabase
      .channel('beneficiarios-changes')
      .on(
        'postgres_changes',
        {
          event: '*', // INSERT, UPDATE, DELETE
          schema: 'public',
          table: 'valor_campo_beneficiario',
        },
        (payload) => {
          console.log('📥 Cambio detectado:', payload);
          this.beneficiariosChanged.set({
            table: 'valor_campo_beneficiario',
            eventType: payload.eventType as 'INSERT' | 'UPDATE' | 'DELETE',
            new: payload.new as Record<string, unknown>,
            old: payload.old as Record<string, unknown>,
          });
        }
      )
      .subscribe((status) => {
        console.log('📡 Estado de suscripción:', status);
      });
  }

  /**
   * Cancela la suscripción actual.
   * Llama esto cuando el usuario sale de la vista de beneficiarios.
   */
  desuscribir(): void {
    if (this.channel) {
      console.log('📡 Cancelando suscripción...');
      this.supabase.removeChannel(this.channel);
      this.channel = null;
      this.beneficiariosChanged.set(null);
    }
  }
}
