import {icon} from '/work.js?v=375';

export const images = {
  grit: '/assets/cases/grit.jpg',
  helm: '/assets/cases/helm.jpg',
  termcute: '/assets/cases/termcute-glass-v6.webp',
  tastecode: '/assets/tastecode-cover.png',
  'brutal-awake': '/assets/brutal-awake-cover.png'
};
const films = {
  grit: '/assets/previews/grit-showcase-v1.mp4',
  helm: '/assets/previews/helm-showcase-v1.mp4',
  termcute: '/assets/previews/termcute-glass-v6.mp4'
};
export const clip = slug => films[slug];

export function projectCard([title,slug,href,description]) {
  const article=document.createElement('article');
  article.className='showcase';
  article.dataset.project=slug;
  article.id='work-'+slug;
  const story='/projects/'+slug+'/';
  const film=clip(slug);
  const media=film
    ? `<video aria-hidden="true" playsinline muted loop disablepictureinpicture disableremoteplayback preload="none" poster="${images[slug]}" src="${film}"></video>`
    : `<img src="${images[slug]}" alt="" loading="lazy">`;
  article.innerHTML=`<div class="work-media" style="view-transition-name:project-${slug}"><a href="${story}" aria-label="Read the ${title} case study">${media}</a></div>
    <div class="project-note">
      <h3><a href="${href}" target="_blank" rel="noopener">${title} ${icon('arrow-up-right')}</a></h3>
      <a class="read-story" href="${story}">Case study <span aria-hidden="true">→</span></a>
      <p>${description}</p>
    </div>`;
  return article;
}
