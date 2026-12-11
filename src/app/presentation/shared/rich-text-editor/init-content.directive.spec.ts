// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { InitContentDirective } from './init-content.directive';

@Component({
  template: '<div class="host" [appInitContent]="content()"></div>',
  imports: [InitContentDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class InitContentHostComponent {
  readonly content = signal('');
}

describe('InitContentDirective', () => {
  const render = (html: string) => {
    const fixture = TestBed.createComponent(InitContentHostComponent);
    fixture.componentInstance.content.set(html);
    fixture.detectChanges();
    const host = (fixture.nativeElement as HTMLElement).querySelector('.host') as HTMLElement;
    return { fixture, host };
  };

  it('renders stored rich text without a position that leaves the editor', () => {
    const { host } = render('<div style="position:fixed;inset:0;z-index:9999">mask</div><p style="text-align: center;">note</p>');

    const mask = host.querySelector('div') as HTMLElement;
    expect(mask.style.position).toBe('');
    expect(mask.style.zIndex).toBe('');
    expect((host.querySelector('p') as HTMLElement).style.textAlign).toBe('center');
  });

  it('renders a stored id away, so it cannot shadow the editor in document.getElementById', () => {
    const { host } = render('<div id="note-editable-1">note</div>');

    expect(host.querySelector('[id]')).toBeNull();
    expect(host.textContent).toBe('note');
  });

  it('does not rewrite the editor content when the editor echoes its own markup back', () => {
    const { fixture, host } = render(
      '<p style="text-align: center;">note <a href="https://example.com">link</a></p><ul><li><b>item</b></li></ul>'
    );
    const paragraph = host.querySelector('p');

    host.querySelector('b')?.append(' typed');
    fixture.componentInstance.content.set(host.innerHTML);
    fixture.detectChanges();

    expect(host.querySelector('p')).toBe(paragraph);
    expect(host.querySelector('b')?.textContent).toBe('item typed');
    expect(host.querySelector('a')?.getAttribute('target')).toBe('_blank');
  });
});
