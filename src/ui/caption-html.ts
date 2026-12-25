import type { Caption, Card, Note } from '../content/types';
import { keepNamesWhole, setLineBreaks, splitSentences } from './typography';
import { videoButton } from './video-window';

export function captionHtml(caption: Caption) {
  switch (caption.kind) {
    case 'subtitle':
      return setLineBreaks(`<p>${splitSentences(caption.text)}</p>`);
    case 'card':
      return setLineBreaks(card(caption));
    case 'note':
      return setLineBreaks(note(caption));
  }
}

const card = ({ label, title, text, source, credits = [], videos = [], action }: Card) => {
  const buttons = videos.map(([id, words]) => videoButton(id, words));
  if (action) buttons.push(`<button type="button" data-action>${action}</button>`);
  return `
    <p class="label">${label}</p>
    <h2>${title}</h2>
    <p class="text">${text}</p>
    ${source ? `<p class="source">${source}</p>` : ''}
    ${credits.length ? `<p class="bill">${credits.map(credit).join(' ')}</p>` : ''}
    ${buttons.length ? `<p class="actions">${buttons.join('')}</p>` : ''}`;
};

const credit = ([role, names]: [string, string]) =>
  `<span><i>${role}</i>\u00a0${keepNamesWhole(names)}</span>`;

const note = ({ headline, awards = [], text }: Note) => `
  ${headline ? `<p class="headline"><b>${headline[0]}</b><span>${headline[1]}</span></p>` : ''}
  ${awards.length ? `<ul class="awards">${awards.map(award).join('')}</ul>` : ''}
  ${text ? `<p class="text">${text}</p>` : ''}`;

const award = ([title, details]: [string, string]) =>
  `<li><b>${title}</b><span>${details}</span></li>`;
