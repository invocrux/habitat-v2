import { TestBed } from '@angular/core/testing';

import { SupabaseRealtimeService } from './supabase-realtime.service';

describe('SupabaseRealtimeService', () => {
  let service: SupabaseRealtimeService;

  let payloadHandler: ((payload: any) => void) | null = null;
  const subscribeMock = jasmine.createSpy('subscribe').and.returnValue({});
  const onMock = jasmine.createSpy('on').and.callFake((_, __, cb) => {
    payloadHandler = cb;
    return { subscribe: subscribeMock };
  });
  const channelMock = jasmine.createSpy('channel').and.returnValue({ on: onMock });
  const removeChannelMock = jasmine.createSpy('removeChannel');

  const supabaseClientMock = {
    channel: channelMock,
    removeChannel: removeChannelMock,
  };

  beforeEach(() => {
    payloadHandler = null;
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
    expect(onMock).toHaveBeenCalledTimes(1);
    expect(subscribeMock).toHaveBeenCalledTimes(1);
  });

  it('should update signal when postgres changes payload is received', () => {
    service.suscribirACambiosBeneficiarios();

    payloadHandler?.({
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

  it('should unsubscribe and reset signal state', () => {
    service.suscribirACambiosBeneficiarios();
    payloadHandler?.({ eventType: 'INSERT', new: { id: 'v1' }, old: {} });

    service.desuscribir();

    expect(removeChannelMock).toHaveBeenCalledTimes(1);
    expect(service.beneficiariosChanged()).toBeNull();
  });

  it('should do nothing on unsubscribe when there is no active channel', () => {
    service.desuscribir();

    expect(removeChannelMock).not.toHaveBeenCalled();
    expect(service.beneficiariosChanged()).toBeNull();
  });
});
