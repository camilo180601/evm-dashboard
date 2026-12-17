export enum TargetComparison {
  ABOVE = 'ABOVE',
  AT = 'AT',
  BELOW = 'BELOW',
}

export function compareWithTarget(value: number, target: number): TargetComparison {
  if (value > target) {
    return TargetComparison.ABOVE;
  }
  if (value < target) {
    return TargetComparison.BELOW;
  }
  return TargetComparison.AT;
}

export function isZero(value: number): boolean {
  return compareWithTarget(value, 0) === TargetComparison.AT;
}
