export type AccessLanguage = 'es' | 'pt-BR';
export function accessLanguage(header: string): AccessLanguage {
  const options = header.toLowerCase().split(',').map((item) => {
    const [tag = '', ...params] = item.trim().split(';');
    const q = params.find((part) => part.trim().startsWith('q='));
    return { tag: tag.split('-')[0], weight: q ? Number(q.trim().slice(2)) : 1 };
  }).filter(({ tag, weight }) => (tag === 'es' || tag === 'pt') && weight > 0 && weight <= 1);
  return options.sort((a, b) => b.weight - a.weight)[0]?.tag === 'pt' ? 'pt-BR' : 'es';
}
