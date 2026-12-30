import { CREDITS } from '../content/credits';
import type { Entry } from '../content/filmography';
import { shareFilm } from './share';
import { setLineBreaks } from './typography';
import { videoButton } from './video-window';

export function mountEndTitles(onReplay: () => void) {
  const credits = document.getElementById('credits')!;
  credits.innerHTML = setLineBreaks(creditsHtml());
  const replay = credits.querySelector<HTMLElement>('[data-replay]')!;
  const share = credits.querySelector<HTMLElement>('[data-share]')!;
  replay.addEventListener('click', onReplay);
  share.addEventListener('click', () => void shareFilm(share));
}

const creditsHtml = () => {
  const { name, filmography, beyondTheScreen, dedication, notes, corrections, sources } = CREDITS;
  return `
    <div class="roll">
      <h2>${name}</h2>
      ${filmography
        .map(
          ({ heading, rows }) => `
            <section class="filmography">
              <h3>${heading}</h3>
              <ul>${rows.map(entry).join('')}</ul>
            </section>`,
        )
        .join('')}
      <section class="beyond">
        <h3>${beyondTheScreen.heading}</h3>
        <ul>${beyondTheScreen.rows.map(([year, text]) => `<li><i>${year}</i><b>${text}</b></li>`).join('')}</ul>
      </section>
      <section class="dedication">
        <p class="words">${dedication.words}</p>
        <p>${dedication.thanks.map((part) => `<span class="nowrap">${part}</span>`).join(' ')}</p>
        <p class="from"><i>${dedication.greeting}</i> ${link(dedication.from)}</p>
        <p class="next">${dedication.next}</p>
      </section>
      <section class="colophon">
        ${notes.map((note) => `<p>${note}</p>`).join('')}
        <p>${corrections.text} ${link(corrections.link)}</p>
        <p>${sources.text} ${sources.links.map(link).join(', ')}.</p>
        <p class="actions">
          <button type="button" data-replay>Boshidan koʻrish</button>
          <button type="button" data-share>Doʻstga yuborish</button>
        </p>
      </section>
    </div>`;
};

const entry = ({ year, title, details, video, videoShows }: Entry) => {
  const label = videoShows ? `${title} <small>${videoShows}</small>` : title;
  return `<li>${video ? videoButton(video, label) : `<b>${title}</b>`}<i>${year}, ${details}</i></li>`;
};

const link = ([name, url]: [string, string]) =>
  `<a href="${url}" target="_blank" rel="noopener">${name}</a>`;
