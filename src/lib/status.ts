export function isHealthy(status: any): boolean {
  return status?.ffmpeg && status?.kokoro;
}
