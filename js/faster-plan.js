// Works out how long a batch of pieces takes under three ways of working. Pure functions: minutes in, a timeline out.
export const STAGES = ['crochet', 'stuff', 'sew', 'pack'];

function merge(segments) { // joins neighbours with the same person and stage, so the timeline has one block and not six
  return segments.reduce((out, s) => { const last = out.at(-1); if (last && last.who === s.who && last.stage === s.stage && last.to === s.from) last.to = s.to; else if (s.to > s.from) out.push({ ...s }); return out; }, []);
}
/** minutes: { crochet, stuff, sew, pack, swap }, where swap is lost each time the kind of work changes. */
export function oneByOne(minutes, count) {
  let t = 0; const segments = [], done = [];
  for (let i = 0; i < count; i++) {
    for (const stage of STAGES) { segments.push({ who: 0, stage: 'swap', from: t, to: (t += minutes.swap) }, { who: 0, stage, from: t, to: (t += minutes[stage]) }); }
    done.push(t);
  }
  return { segments: merge(segments), done, total: t };
}
export function inBatches(minutes, count) {
  let t = 0; const segments = [], done = [];
  for (const stage of STAGES) {
    segments.push({ who: 0, stage: 'swap', from: t, to: (t += minutes.swap) });
    for (let i = 0; i < count; i++) { segments.push({ who: 0, stage, from: t, to: (t += minutes[stage]) }); if (stage === 'pack') done.push(t); }
  }
  return { segments: merge(segments), done, total: t };
}
/** She only crochets. The helper finishes each piece as it comes off the hook. */
export function withHelper(minutes, count) {
  const hers = [{ who: 0, stage: 'swap', from: 0, to: minutes.swap }], theirs = [], done = []; let t = minutes.swap, free = 0;
  for (let i = 0; i < count; i++) {
    hers.push({ who: 0, stage: 'crochet', from: t, to: (t += minutes.crochet) });
    free = Math.max(free, t);
    for (const stage of STAGES.slice(1)) theirs.push({ who: 1, stage: 'swap', from: free, to: (free += minutes.swap) }, { who: 1, stage, from: free, to: (free += minutes[stage]) });
    done.push(free);
  }
  return { segments: [...merge(hers), ...merge(theirs)], done, total: free };
}
/** The stage that takes longest, and its share of the hands-on time. */
export function slowest(minutes) {
  const sum = STAGES.reduce((n, s) => n + minutes[s], 0), stage = STAGES.reduce((a, b) => (minutes[b] > minutes[a] ? b : a));
  return { stage, share: sum ? minutes[stage] / sum : 0 };
}
export const asTime = (min) => { const m = Math.round(min), h = Math.floor(m / 60); return [h && `${h} h`, (m % 60 || !h) && `${m % 60} min`].filter(Boolean).join(' '); };
