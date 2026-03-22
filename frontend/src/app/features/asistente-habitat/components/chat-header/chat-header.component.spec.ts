import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ChatHeaderComponent } from './chat-header.component';

describe('ChatHeaderComponent', () => {
  let component: ChatHeaderComponent;
  let fixture: ComponentFixture<ChatHeaderComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ChatHeaderComponent],
    })
      .overrideComponent(ChatHeaderComponent, {
        set: { template: '' },
      })
      .compileComponents();

    fixture = TestBed.createComponent(ChatHeaderComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should emit all header actions', () => {
    spyOn(component.newChat, 'emit');
    spyOn(component.historyRequested, 'emit');
    spyOn(component.settingsRequested, 'emit');
    spyOn(component.closed, 'emit');

    component.onNewChat();
    component.onHistory();
    component.onSettings();
    component.onClose();

    expect(component.newChat.emit).toHaveBeenCalled();
    expect(component.historyRequested.emit).toHaveBeenCalled();
    expect(component.settingsRequested.emit).toHaveBeenCalled();
    expect(component.closed.emit).toHaveBeenCalled();
  });
});
