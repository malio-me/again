// Opt-in upper-grade Runic architectures; provisional candidate laws.
const prefix='runic-heritage-';
const specs={
 [prefix+'glyph-comprehension-legendary']:['glyph-comprehension',5,'Celestial Script Seed','Celestial Script Lattice',1,3,'simple','composite','root-study'],
 [prefix+'glyph-comprehension-heavenly']:['glyph-comprehension',6,'Heavenly Script Ring','Heavenly Modifier Archive',2,5,'modified','compound','modifier-study'],
 [prefix+'glyph-comprehension-divine']:['glyph-comprehension',7,'Divine Glyph Seed','Divine Glyph Sanctuary',3,10,'composite','expanded','single-insight'],
 [prefix+'material-resonance-legendary']:['material-resonance',5,'Celestial Substrate Ring','Celestial Restoration Lattice',1,6,'simple','repaired','repair-strength'],
 [prefix+'material-resonance-heavenly']:['material-resonance',6,'Heavenly Substrate Seed','Heavenly Material Loom',4,6,'compound','repaired','repair-efficiency'],
 [prefix+'inscription-control-legendary']:['inscription-control',5,'Sovereign Stylus Seed','Sovereign Inscription Circuit',2,5,'modified','compound','practice'],
 [prefix+'energy-circulation-legendary']:['energy-circulation',5,'Celestial Core Junction','Celestial Flow Circuit',4,8,'compound','linked','direct-efficiency']
};
export function lesserArchitecture(k,t){const d=specs[k];if(!d||t.family!==d[0]||t.strength!==d[1]||Object.hasOwn(t,'gift'))return undefined;return {stages:[{name:d[2],minimum:d[4],proof:d[6],cost:8},{name:d[3],minimum:d[5],proof:d[7],cost:14}]};}
export function hasLesser(s,a,l,effect){const m=s.runic?.[a];if(!m||s.runicLaws?.[m.law]!==l)return false;return Object.entries(specs).some(([k,d])=>d[8]===effect&&!!l.identity?.traits[k]?.architecture&&m.architecture?.[k]?.length===2&&s.actors[a]?.living?.development?.constitutions?.some(c=>c.id===k&&c.nativeLaw==='runic-v1'&&c.expression==='expressed'));}
export function lesserManualGain(s,a,l,g){if(hasLesser(s,a,l,'single-insight'))return g.study;if(g.kind==='root'&&hasLesser(s,a,l,'root-study'))return 2;if(g.kind==='modifier'&&hasLesser(s,a,l,'modifier-study'))return 3;return 0;}
export function lesserRepair(s,a,l){return {cost:hasLesser(s,a,l,'repair-efficiency')?1:2,restore:hasLesser(s,a,l,'repair-strength')?7:5};}
export function lesserPractice(s,a,l,p){return hasLesser(s,a,l,'practice')&&p.glyphs.some(k=>l.glyphs[k].kind==='modifier')?1:0;}
export function lesserDirectCost(s,a,l,p,cost){return !p.core&&p.glyphs.filter(k=>l.glyphs[k].kind==='root').length===1&&hasLesser(s,a,l,'direct-efficiency')?Math.max(1,cost-1):cost;}
