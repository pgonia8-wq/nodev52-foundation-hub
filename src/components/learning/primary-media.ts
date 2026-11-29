import numbersEs from '@/assets/primary/numbers-es.mp4.asset.json';
import numbersPt from '@/assets/primary/numbers-pt.mp4.asset.json';
import storyEs from '@/assets/primary/plant-story-es.mp4.asset.json';
import storyPt from '@/assets/primary/plant-story-pt.mp4.asset.json';
import soundsEs from '@/assets/primary/sounds-es.mp4.asset.json';
import soundsPt from '@/assets/primary/sounds-pt.mp4.asset.json';
export const primaryMedia = { numbers: { es: numbersEs.url, pt: numbersPt.url }, 'plant-story': { es: storyEs.url, pt: storyPt.url }, sounds: { es: soundsEs.url, pt: soundsPt.url } };
export function lessonVideo(id: string, pt: boolean) { return primaryMedia[id as keyof typeof primaryMedia]?.[pt ? 'pt' : 'es'] ?? null; }
