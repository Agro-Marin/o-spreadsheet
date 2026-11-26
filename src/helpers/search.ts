
export function fuzzyMatch(pattern: string, str: string) {
  pattern = pattern.toLocaleLowerCase();
  str = str.toLocaleLowerCase();

  let totalScore = 0;
  let currentScore = 0;
  const len = str.length;
  let patternIndex = 0;

  for (let i = 0; i < len; i++) {
    if (str[i] === pattern[patternIndex]) {
      patternIndex++;
      currentScore += 100 + currentScore - i / 200;
    } else {
      currentScore = 0;
    }
    totalScore = totalScore + currentScore;
  }

  return patternIndex === pattern.length ? totalScore : 0;
}

export function fuzzyLookup<T>(pattern: string, list: T[], fn: (t: T) => string): T[] {
  const results: { score: number; elem: T }[] = [];
  list.forEach((data) => {
    const score = fuzzyMatch(pattern, fn(data));
    if (score > 0) {
      results.push({ score, elem: data });
    }
  });

  results.sort((a, b) => b.score - a.score);

  return results.map((r) => r.elem);
}
