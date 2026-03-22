import { TestBed } from '@angular/core/testing';

import { TableReorderService } from './table-reorder.service';

describe('TableReorderService', () => {
  let service: TableReorderService;

  const headers = [
    { key: 'nombre', label: 'Nombre' },
    { key: 'edad', label: 'Edad' },
  ] as any;

  const rows = [
    { id: '1', nombre: 'Luis', edad: 30 },
    { id: '2', nombre: 'Ana', edad: 25 },
  ] as any;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(TableReorderService);
    service.initialize(headers, rows);
  });

  it('should create', () => {
    expect(service).toBeTruthy();
  });

  it('should reorder headers by indices', () => {
    service.reorderHeaders(0, 1);

    expect(service.headers().map((h) => h.key)).toEqual(['edad', 'nombre']);
  });

  it('should sort rows ascending then descending on same column', () => {
    service.sortByColumn('edad');
    expect(service.rows().map((r) => r['id'])).toEqual(['2', '1']);

    service.sortByColumn('edad');
    expect(service.rows().map((r) => r['id'])).toEqual(['1', '2']);
  });

  it('should reset header order and sorting state', () => {
    service.reorderHeaders(0, 1);
    service.sortByColumn('edad');

    service.reset();

    expect(service.headers().map((h) => h.key)).toEqual(['nombre', 'edad']);
    expect(service.getSortState()).toEqual({ column: null, direction: 'asc' });
  });
});
