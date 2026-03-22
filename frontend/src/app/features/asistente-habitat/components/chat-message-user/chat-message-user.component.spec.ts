import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ChatMessageUserComponent } from './chat-message-user.component';

describe('ChatMessageUserComponent', () => {
  let component: ChatMessageUserComponent;
  let fixture: ComponentFixture<ChatMessageUserComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ChatMessageUserComponent],
    })
      .overrideComponent(ChatMessageUserComponent, {
        set: { template: '' },
      })
      .compileComponents();

    fixture = TestBed.createComponent(ChatMessageUserComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('message', 'hola');
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
