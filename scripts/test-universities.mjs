import { WILAYAS, UNIVERSITIES_DZ, UFC_CENTERS, FACULTY_LABEL } from '../src/universities.js';
import { UNIVERSITIES } from '../src/catalog.js';
const assert=(c,m)=>{if(!c)throw new Error(m)};
assert(WILAYAS.length===58,'58 wilayas');
assert(UNIVERSITIES_DZ.length===63,'58 universities + 5 centres = 63');
assert(UNIVERSITIES_DZ.filter(u=>u.type==='جامعة').length===58,'58 universities');
assert(UNIVERSITIES_DZ.filter(u=>u.type==='مركز جامعي').length===5,'5 centres');
assert(new Set(UNIVERSITIES_DZ.map(u=>u.name)).size===63,'unique names');
assert(new Set(UNIVERSITIES_DZ.map(u=>u.wilayaCode)).size===48,'48 wilayas with institution');
for(const u of UNIVERSITIES_DZ){
  assert(u.wilaya && u.wilayaCode>=1 && u.wilayaCode<=58,'wilaya '+u.name);
  assert(/^https:\/\//.test(u.url),'https url '+u.name);
  assert(FACULTY_LABEL[u.faculty],'faculty status '+u.name);
}
assert(UNIVERSITIES.length===64,'selector: general + 63');
assert(UFC_CENTERS.length===58,'UFC all 58 wilayas');
assert(new Set(UFC_CENTERS.map(u=>u.wilayaCode)).size===58,'UFC wilaya coverage');
assert(UFC_CENTERS.every(u=>u.ufc&&u.name.includes('التكوين المتواصل')&&/^https:\/\//.test(u.url)),'UFC entries');
console.log('universities OK: 58 wilayas, 63 institutions (58 جامعة + 5 مراكز), 48 ولاية فيها مقر, faculty verified/present:',
  UNIVERSITIES_DZ.filter(u=>['verified','present'].includes(u.faculty)).length);
