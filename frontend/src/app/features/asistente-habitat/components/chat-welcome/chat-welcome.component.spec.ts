import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ChatWelcomeComponent } from './chat-welcome.component';

describe('ChatWelcomeComponent', () => {
  let component: ChatWelcomeComponent;
  let fixture: ComponentFixture<ChatWelcomeComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ChatWelcomeComponent],
    })
      .overrideComponent(ChatWelcomeComponent, {
        set: { template: '' },
      })
      .compileComponents();

    fixture = TestBed.createComponent(ChatWelcomeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should expose default welcome ideas', () => {
    expect(component.ideas.length).toBe(3);
    expect(component.ideas[0].text).toContain('Listar proyectos');
  });

  it('should emit selected idea text', () => {
    spyOn(component.ideaClicked, 'emit');

    component.onIdeaClick('Buscar un beneficiario');

    expect(component.ideaClicked.emit).toHaveBeenCalledWith('Buscar un beneficiario');
  });
});
