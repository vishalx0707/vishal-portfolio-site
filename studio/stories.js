import {projects,projectContext,icon} from '/work.js?v=375';
import {images,clip} from './projects.js?v=383';
import {grit} from './grit.js';

const photo=(name,caption)=>`<figure class="project-media"><img loading="lazy" decoding="async" src="/assets/cases/${name}" alt="${caption}"><figcaption>${caption}</figcaption></figure>`;
const pair=(a,b,extra='')=>`<div class="plates ${extra}">${a}${b}</div>`;
const essay=(title,text)=>`<div class="essay"><h2>${title}</h2><p>${text}</p></div>`;
const details={
  grit:{
    category:'Creative tool · Browser',
    stack:'Next.js · React · TypeScript · Canvas · ONNX Runtime Web',
    implementation:'The editor keeps the image and its layers in the browser. Canvas handles the image effects. Subject isolation uses a separate model, so I only run it when someone asks for a cutout. Changing the type or the dither pattern can reuse the same mask.',
    body:photo('studio-iris.webp','The studio with a halftone effect applied to an iris.')+
      essay('Type behind a subject','I wanted a headline to disappear behind a face or a flower while I could still edit the words. The mask gives me a foreground layer. I can put the text between that and the original photograph.')+
      photo('studio-upgraded.webp','The original framing stays visible while I tune the print effect.')+
      pair(photo('blue-hour.webp','Blue Hour · two-tone print'),photo('night-script.webp','Night Script · type on navy'))+
      `<div class="essay"><h2>Try the effects</h2><p>Drag the divider to compare the original with each treatment.</p></div>
      <div class="playground" data-demo="grit" role="group" aria-label="Compare image effects"></div>`
  },
  helm:{
    category:'Developer tool · Desktop and mobile',
    stack:'Electron · React Native · Expo · Node.js · WebSocket',
    implementation:'The Electron app runs the agent in a folder I’ve approved on my laptop. I built the phone interface with React Native and Expo. A Node.js relay forwards messages over WebSockets so I can follow the output on my phone.',
    body:photo('desktop0.png','Pairing on desktop with a QR code or a six-digit code.')+
      essay('From my phone','Once I pair the devices, I pick a project, choose an installed agent and send a task. I kept the conversation and console output together so I could check a run without switching apps.')+
      `<div class="plates phones">${['Scan a device','Choose a project','Write a task'].map((label,i)=>'<img loading="lazy" src="/assets/cases/mobile'+(i+1)+'.png" alt="'+label+'">').join('')}</div>
       <div class="prototype-links"><a href="mobile.html">Mobile prototype ↗</a><a href="desktop.html">Desktop prototype ↗</a></div>`+
      essay('When the laptop goes to sleep','If my laptop went to sleep during class, the phone lost its connection. I brought the keep-awake switch from Brutal Awake into Helm and put its status next to the active run.')+
      photo('desktop3.png','The desktop prototype showing connection status, awake mode and the current task.')
  },
  termcute:{
    category:'Command line · Windows',
    stack:'Node.js · JavaScript · Windows Terminal · JSON',
    implementation:'The CLI draws the menu in the terminal and writes the chosen settings to Windows Terminal’s JSON file. On the first change it saves a byte-for-byte backup. A single key restores the original file.',
    body:pair(photo('shot_1_intro-960.webp','The animated start screen.'),photo('shot_3_crt-960.webp','Previewing a warm terminal palette.'))+
      essay('Using an image as a theme','I wanted the wallpaper to show through without losing the prompt. The custom image screen lets me adjust opacity and placement. I can also generate a 16-color scheme from one accent.')+
      pair(photo('before_termcute-960.webp','Windows Terminal before applying the theme.'),photo('shot_5_custom_image-960.webp','Choosing a background and adjusting opacity.'))+
      photo('after_termcute-960.webp','Windows Terminal with my anime wallpaper and custom colors.')
  },
  tastecode:{
    category:'Developer tool · CLI plugin',
    stack:'TypeScript · Node.js · Markdown · JSON',
    implementation:'A small TypeScript CLI reads a project’s tastecode.md file and passes those preferences along with the task to a local coding agent. Provider adapters handle the differences between command lines.',
    body:photo('cli-help.png','Commands from the local TasteCode CLI.')+
      essay('Which corrections should stick?','A one-off correction can make a bad rule for an entire project. I added a feedback step that records why I rejected a change. I can review repeated corrections and promote the useful ones into the Markdown file.')+
      photo('cli-providers.png','The provider list shows which commands are available locally.')
  },
  'brutal-awake':{
    category:'Utility · Windows',
    stack:'Rust · Win32 · GDI · Windows power management',
    implementation:'I started with a browser interface, tried Tauri and then moved to one native window. Rust calls Windows APIs directly. GDI draws the status and switch, and a single UI thread handles the window without a polling loop.',
    body:pair(photo('native-off.png','Off · Windows follows its usual sleep settings.'),photo('native-on.png','On · the app keeps the display and laptop awake.'),'native')+
      essay('What happens when I close it?','Minimizing leaves the request active. Switching it off or closing the app releases the request. I reused that behavior in Helm so I could leave my computer running a task while I was away.')
  }
};

export function story(container,slug){
  const index=projects.findIndex(p=>p[1]===slug);
  const [title,,href,description]=projects[index];
  const [why,purpose,,result]=projectContext[slug];
  const [nextName,next]=projects[(index+1)%projects.length];
  const {category,stack,implementation,body}=details[slug];
  const film=clip(slug);
  container.innerHTML=`
    <div class="story-head inset">
      <a href="${index<4?"/":"/projects/"}#work-${slug}" class="story-back">← Projects</a>
      <p class="story-meta">${category}</p>
      <h1>${title}</h1><p>${description}</p>
      <a class="visit" href="${href}" target="_blank" rel="noopener">${href.includes('github.com')?'View on GitHub':'Open '+title} ${icon('arrow-up-right')}</a>
    </div>
    <figure class="project-media" style="view-transition-name:project-${slug}">${film?
      `<video loop muted playsinline disablepictureinpicture disableremoteplayback preload="none" poster="${images[slug]}" aria-label="${title} ${slug==='termcute'?'Windows Terminal theme demo':'launch film'}" src="${film}"></video>`:
      `<img src="${images[slug]}" alt="${title} product overview">`}
    </figure>
    ${essay('Why I built it',why+' '+purpose)}
    <div class="essay"><h2>How I built it</h2><p class="tools">${stack}</p><p>${implementation}</p></div>
    ${body}
    ${essay('Where it stands',result)}
    <div class="story-end inset"><a href="/projects/">All projects</a><a href="/projects/${next}/">Next · ${nextName} →</a></div>`;
  if(slug==='grit')grit(container.querySelector('.playground'));
}
