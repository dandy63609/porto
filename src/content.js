// Turns src/data/site.json (what the admin page edits) into what the pages use.
// To change words, photos or links, run the admin page instead of editing here.
import data from './data/site.json';

export const photo = data.photo && `./media/${data.photo}`;
export const cutout = data.cutout && `./media/${data.cutout}`; // you without a background, for the home page
export const { links, projects, activities, hobbies = [] } = data;
export const certificates = data.certificates.filter(c => !c.hidden);
export const cv = data.cv && `./media/${data.cv}`;

// Missing translation? Show the other language instead of nothing.
const pick = (value, lang) => value[lang] || value.en || value.id || '';

const build = lang => ({
  ...data.text[lang],
  items: Object.fromEntries(projects.map(p => [p.id, [pick(p.title, lang), pick(p.body, lang), pick(p.kind, lang), p.role ? pick(p.role, lang) : '']])),
  acts: Object.fromEntries(activities.map(a => [a.id, [
    pick(a.title, lang), pick(a.when, lang), pick(a.body, lang),
    a.numbers.map(n => [pick(n.value, lang), pick(n.label, lang)])
  ]])),
  story: data.story.map(s => [s.year, pick(s.title, lang), pick(s.body, lang)]),
  hobbyText: Object.fromEntries(hobbies.map(h => [h.id, [pick(h.title, lang), pick(h.note, lang)]])),
  facts: data.facts.map(f => [pick(f.label, lang), pick(f.value, lang)])
});

export const text = { en: build('en'), id: build('id') };
