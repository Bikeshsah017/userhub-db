export function mapUser(row) {
  if (!row) return null;
  const { id, name, email, age, created_at, updated_at } = row;
  return { id, name, email, age, createdAt: created_at.toISOString(), updatedAt: updated_at.toISOString() };
}
