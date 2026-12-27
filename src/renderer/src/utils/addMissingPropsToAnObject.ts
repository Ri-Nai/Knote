const addMissingPropsToAnObject = <T>(
  template: T,
  obj: Partial<T>,
  onMissing?: (missingKey: string) => void
): T => {
  const result: T = { ...(obj as T) };

  for (const key in template) {
    const value = obj[key];
    const expected = template[key];
    const invalid = Array.isArray(expected)
      ? !Array.isArray(value)
      : expected !== null && typeof expected === 'object' &&
        (value === null || typeof value !== 'object' || Array.isArray(value));
    if (!Object.hasOwn(obj, key) || invalid) {
      if (onMissing) onMissing(key);

      if (Array.isArray(template[key])) {
        (result[key] as unknown[]) = (template[key] as unknown[]).slice();
      } else if (typeof template[key] === 'object' && template[key] !== null) {
        result[key] = addMissingPropsToAnObject(template[key], {}, onMissing);
      } else {
        result[key] = template[key];
      }
    } else if (
      typeof template[key] === 'object' &&
      template[key] !== null &&
      !Array.isArray(template[key])
    ) {
      result[key] = addMissingPropsToAnObject(template[key], obj[key] || {}, onMissing);
    }
  }

  return result;
};

export default addMissingPropsToAnObject;
