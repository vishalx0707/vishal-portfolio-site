const icons={
  tools:'M4 4l12 4 4 8-4 4-8-4L4 4l7 7m1-1a2 2 0 1 0 .01 0M14 20l6-6',
  expand:'M14 4h6v6m-6 0 6-6M4 14v6h6m0-6-6 6',
  shrink:'M20 10h-6V4m6 0-6 6M4 14h6v6m-6 0 6-6',
  download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  undo:'M9 5l-5 5 5 5M4 10h11a5 5 0 0 1 0 10h-3',
  redo:'M15 5l5 5-5 5m5-5H9a5 5 0 0 0 0 10h3',
  clear:'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
  back:'M14 6l-6 6 6 6',
  dark:'M20 15A9 9 0 0 1 9 4a8.8 8.8 0 1 0 11 11Z',
  light:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 1-10 0a5 5 0 1 1 10 0'
};
export const icon=name=>`<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="${icons[name]}"/></svg>`;

// White barrels with a different ferrule and nib for each drawing tool.
export function instrument(i){
  const path=[
    '<path fill="var(--tip)" d="M10.5 21 13.5 1 17 21Z"/><path d="M3 35Q4 26 10 19H17Q23 26 24 35Z"/>',
    '<path fill="var(--tip)" d="M9 22 10 4Q13 1 17 4L18 22Z"/><path d="M3 35Q4 26 9 20H18Q23 26 24 35Z"/>',
    '<path fill="var(--tip)" d="M6 23V12L21 6V23Z"/><path d="M3 35 6 21H21L24 35Z"/>',
    '<rect x="5" y="5" width="17" height="29" rx="5" fill="url(#rubber)"/><rect x="3" y="27" width="21" height="10" fill="url(#foil)"/>'
  ][i];
  const gradient=(id,colors)=>'<linearGradient id="'+id+'">'+colors.map((c,n)=>'<stop offset="'+n/(colors.length-1)+'" stop-color="'+c+'"/>').join('')+'</linearGradient>';
  return `<svg aria-hidden="true" viewBox="0 0 27 85" fill="url(#collar${i})">
    <defs>${gradient('barrel'+i,['#d5d4d0','#f9f8f6','#fff','#f6f5f4','#d5d4d0'])}
    ${gradient('collar'+i,['#101010','#484847','#252525','#141414'])}
    ${i===3?gradient('rubber',['#d9a08f','#ffddce','#f4bcad','#cc9484'])+gradient('foil',['#777','#fff','#888','#ddd','#777']):''}</defs>
    <path d="M3 34H24V85H3Z" fill="url(#barrel${i})"/>${path}
    ${i===3?'':'<path fill="var(--tip)" d="M3 34H24V38H3Z"/>'}
    </svg>`;
}
