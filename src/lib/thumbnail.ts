export function generateThumbnailUrl(projectId: string): string {
  return `/api/projects/${projectId}/thumbnail`;
}
