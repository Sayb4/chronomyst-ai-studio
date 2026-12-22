export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

export async function fetchProjects(): Promise<any[]> {
  const res = await fetch('/api/projects');
  if (!res.ok) throw new ApiError('Failed to fetch projects', res.status);
  return res.json();
}
