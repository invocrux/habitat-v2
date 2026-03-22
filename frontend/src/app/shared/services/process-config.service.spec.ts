import { TestBed } from '@angular/core/testing';
import { FormControl } from '@angular/forms';

import { Process } from '../../features/proyectos/utils/proyecto.interface';
import { ProcessConfigService } from './process-config.service';

describe('ProcessConfigService', () => {
  let service: ProcessConfigService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ProcessConfigService);
  });

  it('should create', () => {
    expect(service).toBeTruthy();
  });

  it('should return only enabled process options', () => {
    const options = [
      { value: Process.INICIO, label: 'Inicio', disabled: false },
      { value: Process.ETAPA, label: 'Etapa', disabled: true },
      { value: Process.FIN, label: 'Fin', disabled: false },
    ];

    expect(service.getEnabledProcessTypeOptions(options)).toEqual([
      { value: Process.INICIO, label: 'Inicio' },
      { value: Process.FIN, label: 'Fin' },
    ]);
  });

  it('should return helper message when inicio or fin is disabled', () => {
    expect(
      service.getDisabledOptionMessage([{ value: Process.FIN, label: 'Fin' }]),
    ).toBe('Ya existe un inicio definido');

    expect(
      service.getDisabledOptionMessage([{ value: Process.INICIO, label: 'Inicio' }]),
    ).toBe('Ya existe un fin definido');
  });

  it('should clear process controls values without emitting events', () => {
    const definesProcessControl = new FormControl(true, { nonNullable: true });
    const processTypeControl = new FormControl('INICIO', { nonNullable: true });
    const stageNumberControl = new FormControl('3', { nonNullable: true });

    service.clearProcessControls({
      definesProcessControl,
      processTypeControl,
      stageNumberControl,
    });

    expect(definesProcessControl.value).toBeTrue();
    expect(processTypeControl.value).toBe('');
    expect(stageNumberControl.value).toBe('');
  });

  it('should parse and convert process/stage values correctly', () => {
    expect(service.parseStageNumber('7')).toBe(7);
    expect(service.parseStageNumber('')).toBeNull();
    expect(service.processTypeToString(Process.ETAPA)).toBe('ETAPA');
    expect(service.processTypeToString(null)).toBe('');
    expect(service.stringToProcessType('FIN')).toBe(Process.FIN);
    expect(service.stringToProcessType('')).toBeNull();
  });

  it('should indicate visibility for process type and stage number', () => {
    expect(service.shouldShowProcessType(true)).toBeTrue();
    expect(service.shouldShowProcessType(false)).toBeFalse();
    expect(service.shouldShowStageNumber(Process.ETAPA)).toBeTrue();
    expect(service.shouldShowStageNumber(Process.FIN)).toBeFalse();
  });
});
