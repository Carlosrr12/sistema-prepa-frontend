import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EstructuraPagos } from './estructura-pagos';

describe('EstructuraPagos', () => {
  let component: EstructuraPagos;
  let fixture: ComponentFixture<EstructuraPagos>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EstructuraPagos]
    })
    .compileComponents();

    fixture = TestBed.createComponent(EstructuraPagos);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
