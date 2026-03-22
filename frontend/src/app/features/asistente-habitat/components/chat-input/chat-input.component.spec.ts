import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ChatInputComponent } from './chat-input.component';

describe('ChatInputComponent', () => {
  let component: ChatInputComponent;
  let fixture: ComponentFixture<ChatInputComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ChatInputComponent],
    })
      .overrideComponent(ChatInputComponent, {
        set: { template: '' },
      })
      .compileComponents();

    fixture = TestBed.createComponent(ChatInputComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should compute hasText from trimmed message', () => {
    component.message.set('   ');
    expect(component.hasText()).toBeFalse();

    component.message.set('hola');
    expect(component.hasText()).toBeTrue();
  });

  it('should emit trimmed message on send and clear state', () => {
    spyOn(component.messageSent, 'emit');
    component.message.set('  mensaje  ');

    component.onSend();

    expect(component.messageSent.emit).toHaveBeenCalledWith('mensaje');
    expect(component.message()).toBe('');
  });

  it('should not emit when message is empty', () => {
    spyOn(component.messageSent, 'emit');
    component.message.set('  ');

    component.onSend();

    expect(component.messageSent.emit).not.toHaveBeenCalled();
  });

  it('should send on Enter without shift', () => {
    const preventDefault = jasmine.createSpy('preventDefault');
    spyOn(component, 'onSend');

    component.onKeydown({ key: 'Enter', shiftKey: false, preventDefault } as any);

    expect(preventDefault).toHaveBeenCalled();
    expect(component.onSend).toHaveBeenCalled();
  });
});
