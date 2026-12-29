// Build the local value pattern once for each blade. Keep the brightest
// plane on the side turned toward the light, and carry it around the bend.
import { clamp, mix, pi } from '../core/math.js';
import { gradient } from './canvas.js';
import { lead, loadedBrush } from './marks.js';

function palette(g, base, dark, white) {
  const { pt, color, form: { phase, pleats, reach } } = g;
  const [x,y] = pt(.54,-.7), [X,Y] = pt(.54,.7);
  const face = X + Y > x + y ? -1 : 1;
  const crest = face * (.28 + .19 * Math.cos(phase));
  // Preserve the temperature of the chosen pigment, especially on
  // cream, blue and yellow flowers where a pink shadow looks muddy.
  const [red,green,blue] = [1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
  const cool = blue > red;
  const neutral = Math.max(red,green,blue)-Math.min(red,green,blue) < 35;
  const shadow = neutral ? '#464659' : cool ? '#191254' : green>blue+58 ? '#893c11' : '#4b082d';
  const low = g.shaft ? dark : mix(color,shadow,.61);
  const warm = mix(color, cool ? '#fa66d2' : '#ffb744', neutral ? .09 : .22);
  const high = mix(white, cool ? '#c2edff' : '#fffbe2', .26);
  const root = reach || g.rose ? base : mix(color, low, .59);
  const length = clamp(reach || .24, .18, .55);
  const plane = (t,u) => {
    const roll = u - crest - .19 * Math.sin(phase + t * 3);
    const valley = Math.sin(phase + (4 + pleats) * u * 1.6 + t * 2);
    return .56 * Math.exp(-roll*roll*6) + .14 * valley +
      .15 * face * u - .43 * u*u - .39 * Math.exp(-t*t*12);
  };
  const sample = (t,u,bias) => {
    const v = plane(t,u) + bias;
    const body = mix(color, warm, clamp(.38 + .57 * Math.sin(phase + 4*u + t*3)));
    const hue = v > 0 ? mix(body, high, clamp(v)) : mix(body, low, clamp(-v));
    return mix(hue, root, clamp(1-t/length) ** 1.3);
  };
  return { face, high, low, root, length, sample };
}

// The first strokes lay down a thin, warm ground. Press a loaded filbert
// onto the outer lip and pull it back through the wet color. Turn the brush
// sideways for short strokes around the rim and pick up the throat last.
function oils(c,g,p,draft) {
  const { pt, len, w, r, color } = g;
  const breadth = w*len;
  const count = clamp(Math.round(breadth/21), 4, 10);
  function pull(path,width,ink,shade,bright,alpha=1) {
    loadedBrush(c,path,width,ink,shade,bright,r,draft,alpha);
  }
  for (let i=0; i<count; i++) {
    const u = p.face*(2*(i+.25+.5*r())/count-1);
    const breadthAtU = (1.46+.87*r())/count;
    const start = 1-.095*r(), end = .05+.33*r();
    const curl = (r()-.5)*.52, skew = (r()-.5)*.18;
    const path = (t,s) => pt(start+(end-start)*t+skew*s,
      u*(1-.36*t)+curl*Math.sin(pi*t)+breadthAtU*s);
    const middle = p.sample(.57,u,.23*r()-.16);
    const load = gradient(c,path(0,0),path(1,0),[
      [0,p.sample(.91,u,.24*r())],[.46,middle],[1,p.sample(end,u,-.24)],
    ]);
    pull(path,breadthAtU*breadth,load,mix(middle,p.low,.71),mix(middle,p.high,.53));
  }
  // Broken, shorter strokes span the first seams. Vary the direction,
  // length and skew independently so the brush does not comb the flower.
  for (let i=0; i<(draft ? 3 : count+5); i++) {
    const u = r()*1.82-.91, t = .32+.55*r();
    const width = .09+.22*r(), turn = (r()-.5)*.75;
    const span = (.17+.29*r())*(r()<.56 ? 1 : -1);
    const lean = (r()-.5)*.13;
    const tint = p.sample(t,u,.49*r()-.27);
    pull((a,s) => pt(t+(a-.5)*span+lean*s, u+turn*(a-.5)+s*width),
      width*breadth,tint,mix(tint,p.low,.63),mix(tint,p.high,.58),.68+.32*r());
  }
  for (let i=0; i<(draft ? 2 : 5); i++) {
    const u = (i-2)*.39, span = p.length*(.92+.94*r());
    const width = .18+.18*r();
    const ink = gradient(c,pt(.05,u),pt(span,u),[
      [0,p.root],[.47,mix(p.root,color,.29)],[1,p.sample(span,u,0)],
    ]);
    pull((t,s) => pt(.01+span*t,u*(.63+.37*t)+width*s),width*breadth,
      ink,mix(p.root,p.low,.42),mix(p.root,color,.78),.9);
  }
  if (draft) return;
  // A turn of the wrist leaves a few transverse, opaque knife-like dabs.
  for (let i=0; i<4; i++) {
    const u = i ? p.face*(.38+.47*r()) : -.54*p.face;
    const t = .73+.225*r(), span = .26+.63*r(), width = .026+.073*r();
    const tint = p.sample(t,u,i ? .05+.31*r() : -.17);
    pull((a,s) => pt(t+width*s-.09*a*a+.052*Math.sin(pi*a),u+(a-.5)*span),
      width*len,tint,mix(tint,color,.71),mix(tint,p.high,.79));
  }
}

// Work in small groups, repeatedly lifting and resetting the pencil. A
// group shares its direction, pigment and pressure, but not its endpoints.
// Opposing passes feather into one another. Reserve the light on the roll.
function pencils(c,g,p,draft) {
  const { pt, r, len, w, color } = g;
  const breadth = len*w;
  const groups = clamp(Math.ceil(breadth*.75), 10, draft ? 17 : 146);
  const steps = draft ? 8 : 15;
  for (let i=0; i<groups; i++) {
    const pass = i%4;
    const u = (i*.618034%1)*1.92-.96;
    const base = pass===0, rim = pass===1;
    const t = base ? .03 : rim ? .99 : .13+r()*.64;
    const run = base ? .26+.37*r() : rim ? -.19-.42*r() : .17+.33*r();
    const bow = (r()-.5)*.14;
    const slant = (r()-.5)*(pass===3 ? .44 : .16);
    const tone = p.sample(clamp(t+.42*run),u,r()*.28-.21);
    const ink = base ? mix(tone,p.root,.56) : rim ? mix(tone,color,.26) : tone;
    const size = .46+.82*r();
    const force = .24+.28*r()+.18*u*u;
    const spacing = clamp((.83+.93*r())/breadth,.008,.085);
    const n = draft ? 3 : 5+Math.floor(4*r());
    for (let k=0; k<n; k++) {
      const side = u + spacing*(k-n/2+r()*.57);
      const from = clamp(t+.12*(r()-.5));
      const to = clamp(from+run*(.6+.63*r()));
      const drift = slant+.036*(r()-.5);
      const points = [];
      for (let j=0; j<=steps; j++) {
        const a = j/steps;
        points.push(pt(from+(to-from)*a,side+drift*a+bow*Math.sin(a*pi)));
      }
      const tint = k%4===1 ? mix(ink,p.low,.34) : k%4===3 ? mix(ink,p.high,.34) : ink;
      lead(c,points,tint,size*(.8+.32*r()),force*(.74+.55*r()),r);
    }
  }
  if (draft || g.shaft) return;
  // Work back into the hinge with a freshly sharpened point.
  for (let i=0; i<groups/2; i++) {
    const side = 1.9*r()-.95, bow = .13*(r()-.5);
    const start = .025+.14*r(), end = .19+.43*r();
    const pts = Array.from({length:16},(_,j) =>
      pt(start+(end-start)*j/15,side+bow*Math.sin(j*pi/15)));
    lead(c,pts,mix(p.low,p.root,.45),.34+.39*r(),.31+.42*r(),r);
  }
}

export function petalMarks(c,g,base,dark,white,mode,draft) {
  const colors = palette(g,base,dark,white);
  if (mode === 3) oils(c,g,colors,draft);
  else pencils(c,g,colors,draft);
}
