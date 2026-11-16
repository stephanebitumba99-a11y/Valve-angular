import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AccueilEtudiant } from './accueil-etudiant';

describe('AccueilEtudiant', () => {
  let component: AccueilEtudiant;
  let fixture: ComponentFixture<AccueilEtudiant>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AccueilEtudiant],
    }).compileComponents();

    fixture = TestBed.createComponent(AccueilEtudiant);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
