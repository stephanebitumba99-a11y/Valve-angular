import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PublicationAdm } from './publication-adm';

describe('PublicationAdm', () => {
  let component: PublicationAdm;
  let fixture: ComponentFixture<PublicationAdm>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PublicationAdm],
    }).compileComponents();

    fixture = TestBed.createComponent(PublicationAdm);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
