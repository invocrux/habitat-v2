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

  /** Signal que emite cuando hay cambios en tablas observadas del proyecto */
  readonly beneficiariosChanged = signal<RealtimePayload | null>(null);

  /**
   * Fallback manual para activar el indicador visual cuando
   * una acción de escritura viene confirmada por el backend/IA
   * pero Realtime no entrega evento por políticas/publicación.
   */
  marcarCambioPendiente(table: string = 'manual', eventType: RealtimePayload['eventType'] = 'UPDATE'): void {
    this.beneficiariosChanged.set({
      table,
      eventType,
      new: {},
      old: {},
    });
  }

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
   * Suscribe a cambios en tablas que afectan la vista de beneficiarios.
   * - valor_campo_beneficiario (cambios de celdas)
   * - campo_personalizado (agregar/eliminar/reordenar columnas)
   */
  suscribirACambiosBeneficiarios(proyectoId?: string): void {
    // Si ya hay una suscripción activa, no crear otra
    if (this.channel) {
      console.log('📡 Ya existe una suscripción activa');
      return;
    }

    console.log('📡 Suscribiendo a cambios en beneficiarios y columnas...');

    let realtimeChannel = this.supabase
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
      );

    realtimeChannel = realtimeChannel.on(
      'postgres_changes',
      {
        event: '*', // INSERT, UPDATE, DELETE
        schema: 'public',
        table: 'campo_personalizado',
      },
      (payload) => {
        const payloadProyectoId =
          (payload.new as Record<string, unknown> | undefined)?.['proyecto_id'] ??
          (payload.old as Record<string, unknown> | undefined)?.['proyecto_id'];

        // Filtrar en cliente cuando sea posible. Si no viene proyecto_id en payload
        // (p. ej. algunos DELETE según configuración de réplica), notificar igual.
        if (
          proyectoId &&
          payloadProyectoId &&
          String(payloadProyectoId) !== proyectoId
        ) {
          return;
        }

        console.log('📥 Cambio detectado:', payload);
        this.beneficiariosChanged.set({
          table: 'campo_personalizado',
          eventType: payload.eventType as 'INSERT' | 'UPDATE' | 'DELETE',
          new: payload.new as Record<string, unknown>,
          old: payload.old as Record<string, unknown>,
        });
      },
    );

    this.channel = realtimeChannel.subscribe((status) => {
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
