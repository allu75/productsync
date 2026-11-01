export type NormalizedEan =
  | {
      usable: false;
      value: null;
      reason: 'missing' | 'invalid-format' | 'invalid-check-digit';
    }
  | { usable: true; value: string; reason: null };

export function normalizeSku(value: string | null): string | null {
  if (value === null) return null;
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}

function hasValidCheckDigit(value: string): boolean {
  const digits = [...value].map(Number);
  const checkDigit = digits.pop();
  if (checkDigit === undefined) return false;

  const weightedSum = digits.reduce((sum, digit, index) => {
    const positionFromRight = digits.length - index;
    return sum + digit * (positionFromRight % 2 === 1 ? 3 : 1);
  }, 0);

  return (10 - (weightedSum % 10)) % 10 === checkDigit;
}

export function normalizeEan(value: string | null): NormalizedEan {
  if (value === null || value.trim().length === 0) {
    return { usable: false, value: null, reason: 'missing' };
  }

  const trimmed = value.trim();
  if (!/^(?:\d{8}|\d{13})$/.test(trimmed)) {
    return { usable: false, value: null, reason: 'invalid-format' };
  }
  if (!hasValidCheckDigit(trimmed)) {
    return { usable: false, value: null, reason: 'invalid-check-digit' };
  }

  return { usable: true, value: trimmed, reason: null };
}
