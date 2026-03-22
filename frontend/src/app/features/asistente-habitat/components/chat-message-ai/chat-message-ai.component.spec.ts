import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ChatMessageAiComponent } from './chat-message-ai.component';

describe('ChatMessageAiComponent', () => {
  let component: ChatMessageAiComponent;
  let fixture: ComponentFixture<ChatMessageAiComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ChatMessageAiComponent],
    })
      .overrideComponent(ChatMessageAiComponent, {
        set: { template: '' },
      })
      .compileComponents();

    fixture = TestBed.createComponent(ChatMessageAiComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('message', 'respuesta');
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should normalize empty and non-empty messages', () => {
    expect(component.normalizedMessage()).toBe('respuesta');

    fixture.componentRef.setInput('message', '');
    fixture.detectChanges();
    expect(component.normalizedMessage()).toBe('');
  });
});
