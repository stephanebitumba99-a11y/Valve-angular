import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NouveauCommentaire } from './nouveau-commentaire';

describe('NouveauCommentaire', () => {
  let component: NouveauCommentaire;
  let fixture: ComponentFixture<NouveauCommentaire>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NouveauCommentaire],
    }).compileComponents();

    fixture = TestBed.createComponent(NouveauCommentaire);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
