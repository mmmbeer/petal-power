import { stocks } from '../media/paper-stock.js';
import { Media } from '../media/finish.js';
import { paperGrain } from '../render/craft/paper-grain.js';
import { pressed } from './dom.js';

// Use the same dye on each swatch to make the difference in grain visible.
function swatch(paperType) {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden','true');
  const w = canvas.width = 54, h = canvas.height = 32;
  const c = canvas.getContext('2d');
  c.fillStyle = '#e85761';
  c.fillRect(0,0,w,h);
  paperGrain(c,{paperType},[[0,0],[w,0],[w,h],[0,h]],[0,0],[8,-3],.5);
  const pixels = c.getImageData(-1,-1,w+2,h+2).data;
  const data = Media.finish({mode:11,options:{paperType},pixels,w:w+2,h:h+2,x:0,y:0});
  c.putImageData(new ImageData(data,w,h),0,0);
  return canvas;
}

export function paperPicker(input,name,commit) {
  input.type = 'hidden';
  const group = document.createElement('div');
  group.className = 'paperPicker';
  group.setAttribute('role','group');
  group.setAttribute('aria-label',name);
  group.append(name,input);
  const buttons = Object.entries(stocks).map(([type,stock])=>{
    const button = document.createElement('button');
    button.type = 'button';
    button.value = type;
    button.append(swatch(type),stock.name);
    button.onclick = () => commit(type);
    group.append(button);
    return button;
  });
  input.oninput = () => buttons.forEach(b=>pressed(b,b.value===input.value));
  return group;
}
