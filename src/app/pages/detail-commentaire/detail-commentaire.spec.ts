import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DetailCommentaire } from './detail-commentaire';

describe('DetailCommentaire', () => {
  let component: DetailCommentaire;
  let fixture: ComponentFixture<DetailCommentaire>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DetailCommentaire],
    }).compileComponents();

    fixture = TestBed.createComponent(DetailCommentaire);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
