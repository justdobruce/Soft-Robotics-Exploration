import { project, roadmap, lessons, quiz, experiments } from '../projects/01-kinematics/content.js';
import { exercises } from '../projects/01-kinematics/exercises.js';

export const initialProject = project.id;

export const curriculum = roadmap.map(([id,title,description],index) => ({
  id, title, description,
  prerequisite: index === 0 ? null : roadmap[index-1][0],
  content: id === initialProject ? {lessons,quiz,experiments,exercises,passScore:80,href:'#learning'} : null,
}));

export const getProject = (id) => curriculum.find((item) => item.id === id);

export function availability(entry, completion) {
  if (completion.has(entry.id) && entry.content) return 'completed';
  const prerequisiteMet = !entry.prerequisite || completion.has(entry.prerequisite);
  if (!prerequisiteMet) return 'locked';
  return entry.content ? 'available' : 'ready';
}
