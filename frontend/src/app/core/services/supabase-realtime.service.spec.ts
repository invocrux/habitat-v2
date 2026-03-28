import { TestBed } from '@angular/core/testing';

import { SupabaseRealtimeService } from './supabase-realtime.service';

describe('SupabaseRealtimeService', () => {
  let service: SupabaseRealtimeService;

  let payloadHandlers: Record<string, ((payload: any) => void) | null>;
  const subscribeMock = jasmine.createSpy('subscribe').and.returnValue({});
  const onMock = jasmine.createSpy('on').and.callFake((_: string, config: any, cb: (payload: any) => void) => {
    payloadHandlers[config.table] = cb;
    return { on: onMock, subscribe: subscribeMock };
  });
  const channelMock = jasmine.createSpy('channel').and.returnValue({ on: onMock });
  const removeChannelMock = jasmine.createSpy('removeChannel');

  const supabaseClientMock = {
    channel: channelMock,
    removeChannel: removeChannelMock,
  };

  beforeEach(() => {
    payloadHandlers = {
      valor_campo_beneficiario: null,
      campo_personalizado: null,
    };
    subscribeMock.calls.reset();
    onMock.calls.reset();
    channelMock.calls.reset();
    removeChannelMock.calls.reset();

    TestBed.configureTestingModule({});
    service = TestBed.inject(SupabaseRealtimeService);
    (service as any).supabase = supabaseClientMock;
  });

  it('should create', () => {
    expect(service).toBeTruthy();
  });

  it('should create one realtime subscription channel only once', () => {
    service.suscribirACambiosBeneficiarios();
    service.suscribirACambiosBeneficiarios();

    expect(channelMock).toHaveBeenCalledTimes(1);
    expect(onMock).toHaveBeenCalledTimes(2);
    expect(subscribeMock).toHaveBeenCalledTimes(1);
  });

  it('should update signal when valor_campo_beneficiario payload is received', () => {
    service.suscribirACambiosBeneficiarios();

    payloadHandlers['valor_campo_beneficiario']?.({
      eventType: 'UPDATE',
      new: { id: 'v1', valor: 'nuevo' },
      old: { id: 'v1', valor: 'anterior' },
    });

    expect(service.beneficiariosChanged()).toEqual({
      table: 'valor_campo_beneficiario',
      eventType: 'UPDATE',
      new: { id: 'v1', valor: 'nuevo' },
      old: { id: 'v1', valor: 'anterior' },
    });
  });

  it('should update signal when campo_personalizado payload is received', () => {
    service.suscribirACambiosBeneficiarios('project-1');

    payloadHandlers['campo_personalizado']?.({
      eventType: 'INSERT',
      new: { id: 'c1', nombre: 'Nueva columna' },
      old: {},
    });

    expect(service.beneficiariosChanged()).toEqual({
      table: 'campo_personalizado',
      eventType: 'INSERT',
      new: { id: 'c1', nombre: 'Nueva columna' },
      old: {},
    });
  });

  it('should subscribe campo_personalizado without server filter', () => {
    service.suscribirACambiosBeneficiarios('project-1');

    expect(onMock).toHaveBeenCalledWith(
      'postgres_changes',
      jasmine.objectContaining({
        table: 'campo_personalizado',
      }),
      jasmine.any(Function),
    );
  });

  it('should ignore campo_personalizado event from another project', () => {
    service.suscribirACambiosBeneficiarios('project-1');

    payloadHandlers['campo_personalizado']?.({
      eventType: 'UPDATE',
      new: { id: 'c1', proyecto_id: 'other-project' },
      old: {},
    });

    expect(service.beneficiariosChanged()).toBeNull();
  });

  it('should unsubscribe and reset signal state', () => {
    service.suscribirACambiosBeneficiarios();
    payloadHandlers['valor_campo_beneficiario']?.({ eventType: 'INSERT', new: { id: 'v1' }, old: {} });

    service.desuscribir();

    expect(removeChannelMock).toHaveBeenCalledTimes(1);
    expect(service.beneficiariosChanged()).toBeNull();
  });

  it('should do nothing on unsubscribe when there is no active channel', () => {
    service.desuscribir();

    expect(removeChannelMock).not.toHaveBeenCalled();
    expect(service.beneficiariosChanged()).toBeNull();
  });

  it('should allow manually marking pending changes', () => {
    service.marcarCambioPendiente('ai_tools', 'UPDATE');

    expect(service.beneficiariosChanged()).toEqual({
      table: 'ai_tools',
      eventType: 'UPDATE',
      new: {},
      old: {},
    });
  });
});
