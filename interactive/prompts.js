import { componentPrompt, copyPrompt } from "./agent-prompts.js?v=386";

export function attachPrompt(tile, slug) {
  const footer = tile.querySelector(".caption");
  const title = footer.firstElementChild;
  const button = document.createElement("button");
  button.type = "button";
  button.className = "copy-prompt";
  button.setAttribute("aria-label", "Copy prompt for " + (slug === "sculpture" ? "current sculpture" : title.textContent));
  button.innerHTML = '<svg aria-hidden="true" class="icon" viewBox="0 0 24 24"><rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V4a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h1"/></svg><span role="status">Copy prompt</span>';
  button.addEventListener("click", () => {
    const name = title.textContent || "Tidal Loop";
    const prompt = componentPrompt(slug, name);
    copyPrompt(button, prompt).then(()=>{
      if(button.querySelector('[role=status]').textContent==="Copied"){
        button.classList.add('copied');
        setTimeout(()=>button.classList.remove('copied'),1800);
      }
    });
  });
  footer.append(button);
}
