import { Injectable } from '@angular/core';
import { FormControl } from '@angular/forms';
import { Process, ProcessType, ProcessTypeOption } from '../../features/proyectos/utils/proyecto.interface';
import { SelectOption } from '../components/form-select/form-select.component';

export interface ProcessConfigState {
  definesProcess: boolean;
  processType: ProcessType;
  stageNumber: number | null;
}

export interface ProcessConfigControls {
  definesProcessControl: FormControl<boolean>;
  processTypeControl: FormControl<string>;
  stageNumberControl: FormControl<string>;
}

@Injectable({
  providedIn: 'root',
})
export class ProcessConfigService {
  
  /**
   * Filters process type options to only include enabled ones
   */
  getEnabledProcessTypeOptions(options: ProcessTypeOption[]): SelectOption[] {
    return options
      .filter((opt) => !opt.disabled)
      .map((opt) => ({ value: opt.value, label: opt.label }));
  }

  /**
   * Checks if INICIO option is available (not disabled)
   */
  hasInicioOption(enabledOptions: SelectOption[]): boolean {
    return enabledOptions.some((o) => o.value === Process.INICIO);
  }

  /**
   * Checks if FIN option is available (not disabled)
   */
  hasFinOption(enabledOptions: SelectOption[]): boolean {
    return enabledOptions.some((o) => o.value === Process.FIN);
  }

  /**
   * Converts available stage numbers to select options
   */
  getStageNumberOptions(availableStageNumbers: number[]): SelectOption[] {
    return availableStageNumbers.map((n) => ({
      value: n.toString(),
      label: n.toString(),
    }));
  }

  /**
   * Determines if process type select should be shown
   */
  shouldShowProcessType(definesProcess: boolean): boolean {
    return definesProcess;
  }

  /**
   * Determines if stage number select should be shown
   */
  shouldShowStageNumber(processType: ProcessType): boolean {
    return processType === Process.ETAPA;
  }

  /**
   * Gets the helper message when some process type options are disabled
   */
  getDisabledOptionMessage(enabledOptions: SelectOption[]): string | null {
    if (enabledOptions.length >= 3) return null;
    
    if (!this.hasInicioOption(enabledOptions)) {
      return 'Ya existe un inicio definido';
    }
    if (!this.hasFinOption(enabledOptions)) {
      return 'Ya existe un fin definido';
    }
    return null;
  }

  /**
   * Resets process-related controls when definesProcess is unchecked
   */
  clearProcessControls(controls: ProcessConfigControls): void {
    controls.processTypeControl.setValue('', { emitEvent: false });
    controls.stageNumberControl.setValue('', { emitEvent: false });
  }

  /**
   * Clears stage number when process type changes away from ETAPA
   */
  clearStageNumberIfNeeded(processType: ProcessType, stageNumberControl: FormControl<string>): void {
    if (processType !== Process.ETAPA) {
      stageNumberControl.setValue('', { emitEvent: false });
    }
  }

  /**
   * Parses stage number string to number or null
   */
  parseStageNumber(value: string): number | null {
    return value ? parseInt(value, 10) : null;
  }

  /**
   * Converts ProcessType to string for form control
   */
  processTypeToString(processType: ProcessType): string {
    return processType ?? '';
  }

  /**
   * Converts string to ProcessType
   */
  stringToProcessType(value: string): ProcessType {
    return (value || null) as ProcessType;
  }
}
